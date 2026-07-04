from .db import get_conn

def save_visit(track_id, gender, age_group):
    print(f"DB SAVE => {track_id}, {gender}, {age_group}")

    conn = get_conn()
    cursor = conn.cursor()

    sql = """
    INSERT INTO customer_visits
    (
        track_id,
        gender,
        age_group
    )
    VALUES (%s,%s,%s)
    """

    cursor.execute(
        sql,
        (
            track_id,
            gender,
            age_group
        )
    )

    conn.commit()
    print("Saved successfully")

def get_dashboard_summary():
    """
    Retrieves summary counts for the dashboard: total footfall, male/female split,
    today's footfall, and yesterday's footfall.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT COUNT(*) AS total FROM customer_visits")
    total_footfall = cursor.fetchone()["total"]

    cursor.execute("SELECT COUNT(*) AS total FROM customer_visits WHERE gender='Male' AND DATE(created_at) = CURDATE()")
    male_count = cursor.fetchone()["total"]

    cursor.execute("SELECT COUNT(*) AS total FROM customer_visits WHERE gender='Female' AND DATE(created_at) = CURDATE()")
    female_count = cursor.fetchone()["total"]

    # Visits today
    cursor.execute("""
        SELECT COUNT(*) AS total FROM customer_visits
        WHERE DATE(created_at) = CURDATE()
    """)
    today_count = cursor.fetchone()["total"]

    # Visits yesterday
    cursor.execute("""
        SELECT COUNT(*) AS total FROM customer_visits
        WHERE DATE(created_at) = CURDATE() - INTERVAL 1 DAY
    """)
    yesterday_count = cursor.fetchone()["total"]

    return {
        "total_footfall": total_footfall,
        "male_count": male_count,
        "female_count": female_count,
        "today_footfall": today_count,
        "yesterday_footfall": yesterday_count
    }

def get_live_footfall_count(minutes_interval=30):
    """
    Gets the count of visitors in the last specified minutes.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT COUNT(*) AS cnt FROM customer_visits
        WHERE created_at >= NOW() - INTERVAL %s MINUTE
    """, (minutes_interval,))
    return cursor.fetchone()["cnt"]

def get_hourly_footfall_today():
    """
    Gets the hourly breakdown of visitors for the current day.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT HOUR(created_at) AS hour, COUNT(*) AS count
        FROM customer_visits
        WHERE DATE(created_at) = CURDATE()
        GROUP BY HOUR(created_at)
        ORDER BY hour
    """)
    return cursor.fetchall()

def get_weekly_footfall(days_interval=6):
    """
    Gets the day-by-day visitor counts for the last specified days.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT DATE(created_at) AS day, COUNT(*) AS visitors
        FROM customer_visits
        WHERE created_at >= CURDATE() - INTERVAL %s DAY
        GROUP BY DATE(created_at)
        ORDER BY day ASC
    """, (days_interval,))
    return cursor.fetchall()

def get_visitor_reports_between_dates(start_date, end_date):
    """
    Gets day-by-day visitor counts between start_date and end_date.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT DATE(created_at) AS day, COUNT(*) AS visitors
        FROM customer_visits
        WHERE DATE(created_at) >= %s AND DATE(created_at) <= %s
        GROUP BY DATE(created_at)
        ORDER BY day ASC
    """, (start_date, end_date))
    return cursor.fetchall()

def get_footfall_count_between_dates(start_date, end_date):
    """
    Gets the total footfall count between start_date and end_date.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT COUNT(*) AS cnt
        FROM customer_visits
        WHERE DATE(created_at) >= %s AND DATE(created_at) <= %s
    """, (start_date, end_date))
    res = cursor.fetchone()
    return res["cnt"] if res else 0

def get_peak_hours():
    """
    Gets hourly counts for today ordered by the most busy hours first.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT HOUR(created_at) AS hour, COUNT(*) AS cnt
        FROM customer_visits
        WHERE DATE(created_at) = CURDATE()
        GROUP BY HOUR(created_at)
        ORDER BY cnt DESC
    """)
    return cursor.fetchall()

def get_demographics_summary():
    """
    Gets overall age group distributions.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT age_group, COUNT(*) AS count
        FROM customer_visits
        GROUP BY age_group
        ORDER BY count DESC
    """)
    return cursor.fetchall()

def get_demographics_hourly_today():
    """
    Gets hourly breakdown of demographics (gender and age groups) for today.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT HOUR(created_at) AS hour,
               SUM(CASE WHEN gender='Male' THEN 1 ELSE 0 END) AS male,
               SUM(CASE WHEN gender='Female' THEN 1 ELSE 0 END) AS female,
               SUM(CASE WHEN age_group='18-25' THEN 1 ELSE 0 END) AS age_18_25,
               SUM(CASE WHEN age_group='26-35' THEN 1 ELSE 0 END) AS age_26_35,
               SUM(CASE WHEN age_group='36-50' THEN 1 ELSE 0 END) AS age_36_50,
               SUM(CASE WHEN age_group='50+' THEN 1 ELSE 0 END) AS age_50_plus
        FROM customer_visits
        WHERE DATE(created_at) = CURDATE()
        GROUP BY HOUR(created_at)
        ORDER BY hour
    """)
    return cursor.fetchall()

def get_daily_visitor_reports():
    """
    Gets history of visitor counts grouped by day, ordered by day descending.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT DATE(created_at) as day, COUNT(*) as visitors
        FROM customer_visits
        GROUP BY DATE(created_at)
        ORDER BY day DESC
    """)
    return cursor.fetchall()

def get_visitor_reports_for_period(days_interval=7):
    """
    Gets visitor counts grouped by day for the last days_interval days.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT DATE(created_at) as day, COUNT(*) as visitors
        FROM customer_visits
        WHERE created_at >= CURDATE() - INTERVAL %s DAY
        GROUP BY DATE(created_at)
        ORDER BY day DESC
    """, (days_interval,))
    return cursor.fetchall()

def get_busiest_hour():
    """
    Retrieves the single busiest hour and its visit count.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT HOUR(created_at) AS hour, COUNT(*) AS cnt
        FROM customer_visits
        GROUP BY HOUR(created_at)
        ORDER BY cnt DESC
        LIMIT 1
    """)
    return cursor.fetchone()

def get_previous_period_footfall(days_interval=7):
    """
    Gets the total footfall count in the prior period (e.g. days_interval * 2 to days_interval ago).
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT COUNT(*) as total FROM customer_visits
        WHERE created_at >= CURDATE() - INTERVAL %s DAY
          AND created_at < CURDATE() - INTERVAL %s DAY
    """, (days_interval * 2, days_interval))
    res = cursor.fetchone()
    return res["total"] if res else 0

def get_slowest_day_name(days_interval=30):
    """
    Finds the slowest day of the week (e.g., Tuesday) over the specified days interval.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT DAYNAME(created_at) AS day_name, COUNT(*) AS cnt
        FROM customer_visits
        WHERE created_at >= CURDATE() - INTERVAL %s DAY
        GROUP BY DAYNAME(created_at)
        ORDER BY cnt ASC
        LIMIT 1
    """, (days_interval,))
    return cursor.fetchone()

def get_footfall_count_in_last_days(days_interval=7):
    """
    Returns the total footfall in the last N days.
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT COUNT(*) AS cnt FROM customer_visits
        WHERE created_at >= CURDATE() - INTERVAL %s DAY
    """, (days_interval,))
    res = cursor.fetchone()
    return res["cnt"] if res else 0

def get_footfall_count_between_days(start_days, end_days):
    """
    Returns total footfall count in a relative day range (from start_days to end_days ago).
    """
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT COUNT(*) AS cnt FROM customer_visits
        WHERE created_at >= CURDATE() - INTERVAL %s DAY
          AND created_at < CURDATE() - INTERVAL %s DAY
    """, (start_days, end_days))
    res = cursor.fetchone()
    return res["cnt"] if res else 0