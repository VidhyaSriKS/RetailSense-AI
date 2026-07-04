from .db import get_conn

def get_customer_visits_history(customer_id: int):
    """
    Fetches the history of customer visits (bills) and normalizes the representation.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT * FROM bills
        WHERE customer_id = %s
        ORDER BY bill_time DESC
    """, (customer_id,))
    bills = cursor.fetchall()

    result = []
    for b in bills:
        bill_time = b.get("bill_time") or b.get("created_at")
        points = b.get("points_earned") or 50
        amount = b.get("bill_amount") or b.get("amount") or b.get("total") or "N/A"
        result.append({
            "date": str(bill_time) if bill_time else None,
            "points_earned": points,
            "description": f"Store Visit — Bill #{b.get('bill_id') or b.get('id')} | Amount: ₹{amount}"
        })
    return result

def get_all_bills():
    """
    Retrieves all bills ordered by bill time.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM bills ORDER BY bill_time DESC")
    return cursor.fetchall()

def get_daily_sales_reports():
    """
    Gets day-by-day sales/revenue aggregates.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT DATE(bill_time) as day, SUM(bill_amount) as revenue, COUNT(bill_id) as sales_count
        FROM bills
        GROUP BY DATE(bill_time)
        ORDER BY day ASC
    """)
    return cursor.fetchall()
