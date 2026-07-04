from .db import get_conn

def get_customers(search_query: str = ""):
    """
    Fetches customers and their last visit times, applying a search filter if provided.
    Normalizes the keys to match the expected frontend shape.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    
    if search_query:
        sql = """
            SELECT c.*, MAX(b.bill_time) AS last_visit 
            FROM customers c
            LEFT JOIN bills b ON c.customer_id = b.customer_id
            WHERE c.customer_name LIKE %s OR c.phone LIKE %s
            GROUP BY c.customer_id
            ORDER BY c.customer_id DESC
        """
        search_param = f"%{search_query}%"
        cursor.execute(sql, (search_param, search_param))
    else:
        sql = """
            SELECT c.*, MAX(b.bill_time) AS last_visit 
            FROM customers c
            LEFT JOIN bills b ON c.customer_id = b.customer_id
            GROUP BY c.customer_id
            ORDER BY c.customer_id DESC
        """
        cursor.execute(sql)
        
    customers = cursor.fetchall()
    
    result = []
    for c in customers:
        cid = c.get("customer_id") or c.get("id")
        name = c.get("customer_name") or c.get("name") or "Unknown"
        phone = c.get("phone") or ""
        visits = c.get("visit_count") or c.get("total_visits") or c.get("visits") or 1
        last_visit = c.get("last_visit")
        points = c.get("loyalty_points") or c.get("points") or 0
        status = c.get("status") or "Active"

        result.append({
            "id": cid,
            "name": name,
            "phone": phone,
            "total_visits": visits,
            "last_visit": str(last_visit) if last_visit else None,
            "loyalty_points": points,
            "status": status,
        })
    return result

def create_customer(customer_name: str, phone: str):
    """
    Inserts a new customer record into the customers table.
    """
    conn = get_conn()
    cursor = conn.cursor()
    sql = """
        INSERT INTO customers (customer_name, phone)
        VALUES (%s, %s)
    """
    cursor.execute(sql, (customer_name, phone))
    conn.commit()
    return cursor.lastrowid
