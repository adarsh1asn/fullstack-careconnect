"""
seed.py - Seeds DB with sample users. Called from app.py on every startup.
"""
import os
import pymysql
from dotenv import load_dotenv
from flask_bcrypt import Bcrypt

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, ".env"))

DB_HOST     = os.environ.get("DB_HOST", "127.0.0.1")
DB_USER     = os.environ.get("DB_USER", "root")
DB_PASSWORD = os.environ.get("DB_PASSWORD", "")
DB_NAME     = os.environ.get("DB_NAME", "careconnect")

SEED_USERS = [
    {"name":"Admin","email":"admin@care.com", "password":"admin123","role":"admin",    "phone":"9999999999","location":"City Center"},
    {"name":"Rahul","email":"rahul@gmail.com","password":"1234",    "role":"elderly",  "phone":"8888888888","location":"Delhi"},
    {"name":"Amit", "email":"amit@gmail.com", "password":"1234",    "role":"volunteer","phone":"7777777777","location":"Mumbai"},
]

def _connect():
    return pymysql.connect(
        host=DB_HOST,user=DB_USER,password=DB_PASSWORD,
        database=DB_NAME,charset="utf8mb4",autocommit=False
    )

def run_seed(app):
    bcrypt = Bcrypt(app)
    conn = cur = None
    try:
        conn = _connect()
        cur  = conn.cursor()
        _fix_schema(cur)
        conn.commit()

        inserted = fixed = 0
        for u in SEED_USERS:
            cur.execute("SELECT id, password FROM users WHERE email = %s", (u["email"],))
            row = cur.fetchone()

            h = bcrypt.generate_password_hash(u["password"]).decode("utf-8")

            if row is None:
                cur.execute(
                    "INSERT INTO users (name,email,password,role,phone,location) "
                    "VALUES (%s,%s,%s,%s,%s,%s)",
                    (u["name"],u["email"],h,u["role"],u["phone"],u["location"])
                )
                uid = cur.lastrowid
                inserted += 1
            else:
                uid, stored = row
                # Update if role changed or password hash is invalid
                bad = False
                try: bad = not bcrypt.check_password_hash(stored, u["password"])
                except Exception: bad = True
                if bad:
                    cur.execute("UPDATE users SET password=%s,name=%s,role=%s WHERE id=%s",
                                (h,u["name"],u["role"],uid))
                    fixed += 1

            # -- Special role-based related tables -------------------
            if u["role"] == "volunteer":
                cur.execute("INSERT IGNORE INTO volunteers (user_id) VALUES (%s)", (uid,))

            if u["role"] == "admin":
                cur.execute("SELECT id FROM admins WHERE email = %s", (u["email"],))
                if cur.fetchone() is None:
                    cur.execute("INSERT INTO admins (name, email, password) VALUES (%s, %s, %s)",
                                (u["name"], u["email"], h))
                    print("[ADMIN] Added admin to 'admins' table: {}".format(u["email"]))
                else:
                    # Sync password if needed (only if it was fixed in users)
                    cur.execute("UPDATE admins SET password=%s, name=%s WHERE email=%s", 
                                (h, u["name"], u["email"]))

        conn.commit()

        if inserted: print("[OK] Seeded {} user(s)".format(inserted))
        if fixed:    print("[FIX] Fixed {} password(s)".format(fixed))
        if not inserted and not fixed: print("[OK] Seed users OK")
        print("   admin@care.com/admin123  rahul@gmail.com/1234  amit@gmail.com/1234")

    except Exception as ex:
        if conn: conn.rollback()
        print("[ERROR] Seed error:", ex)
        import traceback; traceback.print_exc()
    finally:
        if cur:  cur.close()
        if conn: conn.close()

def _fix_schema(cur):
    # Fix ENUMs FIRST - must happen before any INSERT
    for s in [
        # Add 'admin' to role ENUM
        "ALTER TABLE users MODIFY COLUMN role ENUM('elderly','parent','volunteer','admin') NOT NULL DEFAULT 'elderly'",
        # Add 'delivered' to status ENUM
        "ALTER TABLE help_requests MODIFY COLUMN status ENUM('open','in-progress','delivered','completed') DEFAULT 'open'",
        # Add missing columns
        "ALTER TABLE help_requests ADD COLUMN IF NOT EXISTS rating    FLOAT    NULL",
        "ALTER TABLE help_requests ADD COLUMN IF NOT EXISTS carecoins INT      NULL DEFAULT 0",
        "ALTER TABLE help_requests ADD COLUMN IF NOT EXISTS rated_at  DATETIME NULL",
        "ALTER TABLE help_requests ADD COLUMN IF NOT EXISTS latitude  FLOAT    NULL",
        "ALTER TABLE help_requests ADD COLUMN IF NOT EXISTS longitude FLOAT    NULL",
        "ALTER TABLE volunteers    ADD COLUMN IF NOT EXISTS carecoins INT NOT NULL DEFAULT 0",
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read TINYINT(1) NOT NULL DEFAULT 0",
        "ALTER TABLE help_requests ADD COLUMN IF NOT EXISTS delivery_address VARCHAR(300) NULL",
    ]:
        try: cur.execute(s)
        except Exception: pass

if __name__ == "__main__":
    from flask import Flask
    _app = Flask(__name__)
    _app.config["JWT_SECRET_KEY"] = "seed-run"
    run_seed(_app)