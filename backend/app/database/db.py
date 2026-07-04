import mysql.connector
import threading

_local = threading.local()

def get_conn():
    if not hasattr(_local, 'conn') or _local.conn is None:
        _local.conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="system",
            database="retailsense",
            autocommit=True
        )
    else:
        try:
            _local.conn.ping(reconnect=True)
        except Exception:
            _local.conn = mysql.connector.connect(
                host="localhost",
                user="root",
                password="system",
                database="retailsense",
                autocommit=True
            )
    return _local.conn

# For backward compatibility
try:
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="system",
        database="retailsense",
        autocommit=True
    )
except Exception:
    conn = None

cursor = conn.cursor(dictionary=True) if conn else None