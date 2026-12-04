"""
Run this script to insert the admin user with a correct bcrypt hash.
    cd D:\careconnect\backend
    python create_admin.py
"""

import os
import pymysql
from dotenv import load_dotenv
from flask_bcrypt import Bcrypt
from flask import Flask

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, ".env"))

app = Flask(__name__)
bcrypt = Bcrypt(app)

# -- DB config loaded from .env or environment variables -----------------------
DB_HOST     = os.environ.get("DB_HOST", "127.0.0.1")
DB_USER     = os.environ.get("DB_USER", "root")
DB_PASSWORD = os.environ.get("DB_PASSWORD", "")
DB_NAME     = os.environ.get("DB_NAME", "careconnect")

# -- Admin credentials ---------------------------------------------------------
ADMIN_NAME     = "Admin"
ADMIN_EMAIL    = "admin@care.com"
ADMIN_PASSWORD = "admin123"

def create_admin():
    conn   = None
    cursor = None
    try:
        conn   = pymysql.connect(host=DB_HOST, user=DB_USER, password=DB_PASSWORD,
                                  database=DB_NAME, charset="utf8mb4")
        cursor = conn.cursor()

        # Create admins table if it doesn't exist
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS admins (
                id         INT AUTO_INCREMENT PRIMARY KEY,
                name       VARCHAR(100),
                email      VARCHAR(120) UNIQUE,
                password   VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Delete existing admin with same email
        cursor.execute("DELETE FROM admins WHERE email = %s", (ADMIN_EMAIL,))

        # Generate fresh bcrypt hash
        hashed = bcrypt.generate_password_hash(ADMIN_PASSWORD).decode("utf-8")
        print(f"Generated hash: {hashed}")

        # Insert admin
        cursor.execute(
            "INSERT INTO admins (name, email, password) VALUES (%s, %s, %s)",
            (ADMIN_NAME, ADMIN_EMAIL, hashed)
        )
        conn.commit()

        print("[OK] Admin created successfully!")
        print(f"   Email:    {ADMIN_EMAIL}")
        print(f"   Password: {ADMIN_PASSWORD}")
        print(f"   Login at: http://localhost:3000/admin/login")

    except pymysql.Error as err:
        print(f"[ERROR] Error: {err}")
        if conn: conn.rollback()
    finally:
        if cursor: cursor.close()
        if conn:   conn.close()

if __name__ == "__main__":
    create_admin()