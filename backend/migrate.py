# backend/migrate.py
# -----------------------------------------------------------------------------
# Safe DB migration - adds missing columns to existing tables.
# -----------------------------------------------------------------------------
from extensions import db
from sqlalchemy import text
import traceback


def run_migrations():
    """
    Add missing columns and tables to the physical database.
    Call this INSIDE an active app_context.
    """
    try:
        with db.engine.connect() as conn:
            # 1. users: linked_elderly_id
            _add_column_if_missing(conn, "users", "linked_elderly_id",    "INT NULL")
            _add_column_if_missing(conn, "users", "is_verified",          "TINYINT(1) NOT NULL DEFAULT 0")
            _add_column_if_missing(conn, "users", "verification_token",   "VARCHAR(100) NULL")
            
            # 2. help_requests: latitude, longitude, is_priority
            _add_column_if_missing(conn, "help_requests", "latitude",  "DECIMAL(10,8) NULL")
            _add_column_if_missing(conn, "help_requests", "longitude", "DECIMAL(11,8) NULL")
            _add_column_if_missing(conn, "help_requests", "is_priority", "TINYINT(1) DEFAULT 0")
            _add_column_if_missing(conn, "help_requests", "rejected_by", "TEXT NULL")

            # 2b. volunteers: verification and identity details
            _add_column_if_missing(conn, "volunteers", "is_verified", "TINYINT(1) DEFAULT 0")
            _add_column_if_missing(conn, "volunteers", "document_type", "VARCHAR(50) NULL")
            _add_column_if_missing(conn, "volunteers", "document_number", "VARCHAR(100) NULL")
            _add_column_if_missing(conn, "volunteers", "aadhaar_number", "VARCHAR(20) NULL")
            _add_column_if_missing(conn, "volunteers", "pan_number", "VARCHAR(20) NULL")

            # 3. health_vitals: Create table if missing
            _create_table_if_missing(conn, "health_vitals", """
                CREATE TABLE health_vitals (
                    id           INT AUTO_INCREMENT PRIMARY KEY,
                    user_id      INT NOT NULL,
                    heart_rate   INT,
                    bp_systolic  INT,
                    bp_diastolic INT,
                    mood         INT,
                    activity     VARCHAR(50),
                    notes        TEXT,
                    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)

            # 4. direct_messages: Create table if missing
            _create_table_if_missing(conn, "direct_messages", """
                CREATE TABLE direct_messages (
                    id              INT AUTO_INCREMENT PRIMARY KEY,
                    help_request_id INT NOT NULL,
                    sender_id       INT NOT NULL,
                    sender_name     VARCHAR(120),
                    message         TEXT NOT NULL,
                    timestamp       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (help_request_id) REFERENCES help_requests(id) ON DELETE CASCADE,
                    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)
            
            conn.commit()
        print("[OK] Migrations complete")

    except Exception as ex:
        print("[WARN] Migration warning (non-fatal):", ex)
        traceback.print_exc()


def _add_column_if_missing(conn, table, column, col_definition):
    """Add a column only if it doesn't already exist."""
    try:
        result = conn.execute(
            text(
                "SELECT COUNT(*) FROM information_schema.columns "
                "WHERE table_schema = DATABASE() "
                "AND table_name = :tbl AND column_name = :col"
            ),
            {"tbl": table, "col": column}
        )
        count = result.scalar()
        if count == 0:
            conn.execute(
                text("ALTER TABLE `{}` ADD COLUMN `{}` {}".format(table, column, col_definition))
            )
            print("  [OK] Added column {}.{}".format(table, column))
        else:
            print("  [EXISTS] {}.{} already exists".format(table, column))
    except Exception as ex:
        print("  [ERROR] Could not process {}.{}: {}".format(table, column, ex))


def _create_table_if_missing(conn, table_name, create_sql):
    """Create a table if it doesn't exist."""
    try:
        result = conn.execute(
            text("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = :tbl"),
            {"tbl": table_name}
        )
        if result.scalar() == 0:
            conn.execute(text(create_sql))
            print("  [OK] Created table {}".format(table_name))
        else:
            print("  [EXISTS] Table {} already exists".format(table_name))
    except Exception as ex:
        print("  [ERROR] Could not create table {}: {}".format(table_name, ex))