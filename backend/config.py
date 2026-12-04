import os
from dotenv import load_dotenv

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, ".env"))

# -- Database credentials - override via environment variables -----------------
MYSQL_USER     = os.environ.get("DB_USER",     "root")
MYSQL_PASSWORD = os.environ.get("DB_PASSWORD", "manish")
MYSQL_HOST     = os.environ.get("DB_HOST",     "127.0.0.1")
MYSQL_DATABASE = os.environ.get("DB_NAME",     "careconnect")

class Config:
    # -- Security: load from env; fall back to defaults only in development ----
    SECRET_KEY     = os.environ.get("SECRET_KEY",     "careconnect-secret-key-2025-dev")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "careconnect-jwt-secret-2025-dev")

    JWT_ACCESS_TOKEN_EXPIRES  = int(os.environ.get("JWT_ACCESS_EXPIRES",  86400))      # 24 h
    JWT_REFRESH_TOKEN_EXPIRES = int(os.environ.get("JWT_REFRESH_EXPIRES", 86400 * 7))  # 7 d

    SQLALCHEMY_DATABASE_URI = (
        "mysql+pymysql://{user}:{pw}@{host}/{db}".format(
            user = MYSQL_USER,
            pw   = MYSQL_PASSWORD,
            host = MYSQL_HOST,
            db   = MYSQL_DATABASE,
        )
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False