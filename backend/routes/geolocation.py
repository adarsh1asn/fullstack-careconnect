from flask import Blueprint

geo_bp = Blueprint("geolocation", __name__)

@geo_bp.route("/")
def index():
    return {"message": "Geolocation API"}