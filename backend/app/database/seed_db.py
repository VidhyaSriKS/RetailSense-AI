import sys
import os
import random
import datetime

# Add parents to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from db import get_conn

def seed():
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    
    print("Disabling foreign keys and cleaning tables...")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
    cursor.execute("TRUNCATE TABLE bill_items")
    cursor.execute("TRUNCATE TABLE bills")
    cursor.execute("TRUNCATE TABLE campaign_logs")
    cursor.execute("TRUNCATE TABLE campaigns")
    cursor.execute("TRUNCATE TABLE customer_visits")
    cursor.execute("TRUNCATE TABLE customers")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 1")
    conn.commit()
    print("Tables cleared successfully.")
    
    # 1. Seed Customers
    names = [
        ("Arun Kumar", "+91 98401 23456"),
        ("Priya Subramanian", "+91 98840 56789"),
        ("Karthik Raja", "+91 94440 12345"),
        ("Divya Ramakrishnan", "+91 98410 98765"),
        ("Rajesh Nair", "+91 91760 11223"),
        ("Deepa Balaji", "+91 98845 22334"),
        ("Suresh Krishnan", "+91 94430 33445"),
        ("Anitha Ramesh", "+91 98405 44556"),
        ("Vikram Chandrasekhar", "+91 91765 55667"),
        ("Lakshmi Narasimhan", "+91 98842 66778"),
        ("Sandeep Mohan", "+91 94441 77889"),
        ("Gautham Vasudev", "+91 98412 88990"),
        ("Meera Krishnan", "+91 91761 99001"),
        ("Aditya Venkat", "+91 98841 00112"),
        ("Sandhya Iyer", "+91 94432 11223"),
        ("Vijay Deverakonda", "+91 98403 22334"),
        ("Nandhini Devi", "+91 91763 33445"),
        ("Rohan Gupta", "+91 99887 65432"),
        ("Priya Patel", "+91 87654 32109"),
        ("Rahul Gupta", "+91 99887 11225"),
        ("Aditya Verma", "+91 76543 21098"),
        ("Vikram Singh", "+91 77665 43210"),
        ("Shweta Tiwari", "+91 91234 56789"),
        ("Harish Kumar", "+91 92345 67890"),
        ("Archana Devi", "+91 98415 12345"),
    ]
    
    customer_ids = []
    print("Seeding customers...")
    for name, phone in names:
        sql = """
            INSERT INTO customers (customer_name, phone, loyalty_points, total_spent, visit_count, status)
            VALUES (%s, %s, 0, 0.00, 0, 'Active')
        """
        cursor.execute(sql, (name, phone))
        customer_ids.append(cursor.lastrowid)
    conn.commit()
    print(f"Seeded {len(customer_ids)} customers.")
    
    # 2. Seed 60 Days of Visits and Bills
    # Start: April 30, 2026, End: June 30, 2026
    start_date = datetime.date(2026, 4, 30)
    end_date = datetime.date(2026, 6, 30)
    delta = datetime.timedelta(days=1)
    
    total_visits = 0
    total_bills = 0
    
    # Age group distributions
    age_choices = ["18-25", "26-35", "36-50", "50+"]
    age_weights = [0.30, 0.40, 0.20, 0.10]
    
    # Hour distribution probabilities (peaks at 12-14 and 17-20)
    hours = list(range(9, 22))  # 9 AM to 9 PM (9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21)
    hour_weights = [
        0.03, 0.05, 0.08, # 9, 10, 11
        0.12, 0.14, 0.08, # 12, 13, 14 (Lunch rush)
        0.06, 0.07, 0.11, # 15, 16, 17
        0.14, 0.10, 0.02, 0.00  # 18, 19, 20, 21 (Evening peak/closing)
    ]
    
    # We will track spent and points to update customers
    customer_updates = {cid: {"spent": 0.00, "points": 0, "visits": 0} for cid in customer_ids}
    
    current_date = start_date
    track_id_counter = 1000
    
    while current_date <= end_date:
        weekday = current_date.weekday()
        day_name = current_date.strftime("%A")
        
        # Tuesday is slowest, Weekends are busiest
        if day_name == "Tuesday":
            num_visitors = random.randint(15, 25)
        elif weekday in (4, 5, 6):  # Fri, Sat, Sun
            num_visitors = random.randint(60, 95)
        else:  # Mon, Wed, Thu
            num_visitors = random.randint(30, 45)
            
        print(f"Generating {num_visitors} visits for {current_date} ({day_name})...")
        
        # Generate visits for this day
        for _ in range(num_visitors):
            hour = random.choices(hours, weights=hour_weights, k=1)[0]
            minute = random.randint(0, 59)
            second = random.randint(0, 59)
            
            # Entry timestamp
            entry_time = datetime.datetime(
                current_date.year,
                current_date.month,
                current_date.day,
                hour,
                minute,
                second
            )
            
            # If generating data for today, make sure we do not exceed current time
            if current_date == end_date:
                # Limit to 7:30 PM to make sure it looks like real-time logging up to current time (8 PM)
                if hour > 19 or (hour == 19 and minute > 30):
                    continue
            
            duration = random.randint(120, 2400)  # 2 mins to 40 mins
            exit_time = entry_time + datetime.timedelta(seconds=duration)
            
            gender = random.choices(["Male", "Female"], weights=[0.45, 0.55], k=1)[0]
            age_group = random.choices(age_choices, weights=age_weights, k=1)[0]
            
            track_id = track_id_counter
            track_id_counter += 1
            
            # Save customer visit
            sql = """
                INSERT INTO customer_visits (track_id, gender, age_group, entry_time, exit_time, duration_seconds, created_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """
            cursor.execute(sql, (track_id, gender, age_group, entry_time, exit_time, duration, entry_time))
            total_visits += 1
            
            purchase_rate = 0.35 if weekday in (4, 5, 6) else 0.20
            if random.random() < purchase_rate:
                # Partition customer ids by date to create Active, At Risk, Lapsed groups
                active_limit = datetime.date(2026, 6, 10)
                at_risk_limit = datetime.date(2026, 5, 12)
                
                if current_date >= active_limit:
                    available_cids = customer_ids[0:10]
                elif current_date >= at_risk_limit:
                    available_cids = customer_ids[0:18]
                else:
                    available_cids = customer_ids
                
                cid = random.choice(available_cids) if available_cids else random.choice(customer_ids)
                bill_amount = round(random.uniform(300.0, 5000.0), 2)
                points_earned = int(bill_amount / 20)  # 5% points back
                bill_time = entry_time + datetime.timedelta(minutes=random.randint(5, int(duration/60) if duration > 300 else 10))
                
                # Insert bill
                sql_bill = """
                    INSERT INTO bills (customer_id, bill_amount, points_earned, bill_time)
                    VALUES (%s, %s, %s, %s)
                """
                cursor.execute(sql_bill, (cid, bill_amount, points_earned, bill_time))
                bill_id = cursor.lastrowid
                total_bills += 1
                
                # Update local tracker for customer aggregates
                customer_updates[cid]["spent"] += bill_amount
                customer_updates[cid]["points"] += points_earned
                customer_updates[cid]["visits"] += 1
                
                # Add random items for the bill to make bill_items realistic too
                num_items = random.randint(1, 4)
                item_names = ["Mens Shirt", "Jeans", "T-Shirt", "Chinos", "Kids Dress", "Sari", "Kurta", "Handbag", "Perfume", "Belt", "Socks"]
                for _ in range(num_items):
                    pname = random.choice(item_names)
                    qty = random.randint(1, 2)
                    price = round(bill_amount / num_items / qty, 2)
                    tot_price = round(price * qty, 2)
                    sql_item = """
                        INSERT INTO bill_items (bill_id, product_name, quantity, unit_price, total_price)
                        VALUES (%s, %s, %s, %s, %s)
                    """
                    cursor.execute(sql_item, (bill_id, pname, qty, price, tot_price))
                    
        current_date += delta
        
    # 3. Update customer summary values in database
    print("Updating customer aggregate values...")
    for cid, updates in customer_updates.items():
        # Ensure they have at least 1 visit if they have purchases, else random visits
        visits = max(updates["visits"], random.randint(1, 3))
        sql = """
            UPDATE customers 
            SET loyalty_points = %s, total_spent = %s, visit_count = %s
            WHERE customer_id = %s
        """
        cursor.execute(sql, (updates["points"], updates["spent"], visits, cid))
        
    # 4. Dynamically calculate customer statuses based on last purchase date
    print("Dynamically updating customer status segments (Active, At Risk, Lapsed)...")
    cursor.execute("""
        UPDATE customers c
        SET status = COALESCE(
            (
                SELECT CASE
                    WHEN MAX(b.bill_time) IS NULL THEN 'Lapsed'
                    WHEN MAX(b.bill_time) >= CURDATE() - INTERVAL 15 DAY THEN 'Active'
                    WHEN MAX(b.bill_time) >= CURDATE() - INTERVAL 45 DAY THEN 'At Risk'
                    ELSE 'Lapsed'
                END
                FROM bills b
                WHERE b.customer_id = c.customer_id
            ),
            'Lapsed'
        )
    """)
    conn.commit()
    print(f"SUCCESS: Seeded {total_visits} visits and {total_bills} bills over 30 days!")

if __name__ == "__main__":
    seed()