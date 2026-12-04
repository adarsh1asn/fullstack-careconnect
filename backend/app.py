from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database import connect_db
from extensions import db, bcrypt, jwt, migrate, socketio
from seed import run_seed
from migrate import run_migrations
import traceback

from routes.auth         import auth_bp
from routes.requests     import requests_bp
from routes.sos          import sos_bp
from routes.volunteer    import volunteer_bp
from routes.wallet       import wallet_bp
from routes.admin_auth     import admin_auth_bp # Switch to admin_auth
from routes.ai_voice     import ai_bp
from routes.geolocation  import geo_bp
from routes.twilio_voice import twilio_bp
from routes.wellness     import wellness_bp    # [OK] was missing
from routes.carecoin     import carecoin_bp    # [OK] was missing

# Subscription blueprint - single clean import
from routes.Subscription import sub_bp
from routes.vitals       import vitals_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, resources={r"/*": {"origins": "*"}},
         allow_headers=["Content-Type", "Authorization", "Accept"],
         methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
         supports_credentials=False)

    @app.after_request
    def add_cors(response):
        response.headers["Access-Control-Allow-Origin"]  = "*"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, Accept"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, PATCH, OPTIONS"
        return response

    @app.route("/api/<path:path>", methods=["OPTIONS"])
    def options(path):
        return jsonify({"ok": True}), 200

    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    socketio.init_app(app)
    connect_db(app)

    with app.app_context():
        db.create_all()
        run_migrations()  # [OK] Dynamically add missing columns
        print("[OK] All tables ready")
        run_seed(app)

    import routes.socket_events

    # -- Register all blueprints -----------------------------------------------
    app.register_blueprint(auth_bp,      url_prefix="/api/auth")
    app.register_blueprint(requests_bp,  url_prefix="/api/requests")
    app.register_blueprint(sos_bp,       url_prefix="/api/sos")
    app.register_blueprint(volunteer_bp, url_prefix="/api/volunteer")
    app.register_blueprint(sub_bp,       url_prefix="/api/subscription")
    app.register_blueprint(admin_auth_bp, url_prefix="/api/admin")
    app.register_blueprint(wallet_bp,    url_prefix="/api/wallet")
    app.register_blueprint(ai_bp,        url_prefix="/api/ai")
    app.register_blueprint(geo_bp,       url_prefix="/api/geo")
    app.register_blueprint(twilio_bp,    url_prefix="/api/twilio")
    app.register_blueprint(wellness_bp,  url_prefix="/api/wellness")   # [OK] registered
    app.register_blueprint(carecoin_bp,  url_prefix="/api/carecoins")  # [OK] registered
    app.register_blueprint(vitals_bp,    url_prefix="/api/vitals")

    # -- APScheduler: daily 6 AM wellness calls --------------------------------
    try:
        from routes.scheduler import init_scheduler
        init_scheduler(app)
    except Exception as ex:
        print("[WARN] APScheduler not started:", ex)

    # -- Global Error Handler -------------------------------------------------------
    @app.errorhandler(Exception)
    def handle_exception(e):
        # Log the error for the developer
        traceback.print_exc()
        # Return a JSON error response with CORS headers (handled by after_request)
        code = 500
        if hasattr(e, "code"): code = e.code
        return jsonify({"msg": str(e) or "An internal server error occurred"}), code

    return app

app = create_app()

if __name__ == "__main__":
    from extensions import socketio
    socketio.run(app, debug=True, port=5000, host="0.0.0.0", allow_unsafe_werkzeug=True, use_reloader=False)