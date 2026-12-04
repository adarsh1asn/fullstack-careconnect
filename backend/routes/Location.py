# backend/routes/location.py
# Real-time location sharing between users and volunteers.
# Volunteer broadcasts their location; user can view it (and vice versa).
# No external services needed - uses simple DB polling every 10 seconds.

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import HelpRequest, User, VolunteerLocation
from datetime import datetime, timedelta

location_bp = Blueprint("location", __name__)


def get_uid():
    identity = str(get_jwt_identity())
    if identity.startswith("admin_"):
        return None
    try:
        return int(identity)
    except Exception:
        return None


# -- POST /api/location/update -------------------------------------------------
# Volunteer (or user) posts their current GPS coords.
# Called every 10?15 seconds from the frontend while a task is active.
@location_bp.route("/update", methods=["POST"])
@jwt_required()
def update_location():
    uid  = get_uid()
    if not uid:
        return jsonify({"msg": "Invalid token"}), 401

    data = request.get_json() or {}
    # Accept both "lat"/"lng" and "latitude"/"longitude" key names
    lat  = data.get("lat") or data.get("latitude")
    lng  = data.get("lng") or data.get("longitude")

    if lat is None or lng is None:
        return jsonify({"msg": "lat and lng are required"}), 400

    try:
        lat = float(lat)
        lng = float(lng)
    except (ValueError, TypeError):
        return jsonify({"msg": "Invalid coordinates"}), 400

    if not (-90 <= lat <= 90) or not (-180 <= lng <= 180):
        return jsonify({"msg": "Coordinates out of range"}), 400

    # Upsert: one row per user_id
    loc = VolunteerLocation.query.filter_by(user_id=uid).first()
    if loc:
        loc.latitude   = lat
        loc.longitude  = lng
        loc.updated_at = datetime.utcnow()
    else:
        loc = VolunteerLocation(user_id=uid, latitude=lat, longitude=lng)
        db.session.add(loc)

    db.session.commit()
    return jsonify({"msg": "Location updated"}), 200


# -- GET /api/location/volunteer/<request_id> ----------------------------------
# USER calls this to get their assigned volunteer's live location.
# Returns maps_link so the user can open Google Maps directly.
@location_bp.route("/volunteer/<int:req_id>", methods=["GET"])
@jwt_required()
def get_volunteer_location(req_id):
    uid = get_uid()
    if not uid:
        return jsonify({"msg": "Invalid token"}), 401

    req = HelpRequest.query.get(req_id)
    if not req:
        return jsonify({"msg": "Request not found"}), 404

    # Only the request owner can call this
    if req.user_id != uid:
        return jsonify({"msg": "Forbidden"}), 403

    if not req.assigned_volunteer:
        return jsonify({"msg": "No volunteer assigned yet"}), 404

    if req.status not in ("in-progress", "delivered"):
        return jsonify({"msg": "Task not active"}), 400

    vol_user = User.query.get(req.assigned_volunteer)
    loc      = VolunteerLocation.query.filter_by(user_id=req.assigned_volunteer).first()

    if not loc:
        return jsonify({
            "available":       False,
            "volunteer_name":  vol_user.name if vol_user else "Volunteer",
            "volunteer_phone": vol_user.phone if vol_user else "",
            "msg":             "Volunteer location not shared yet",
        }), 200

    # Consider location stale if older than 60 seconds
    stale = (datetime.utcnow() - loc.updated_at).total_seconds() > 60 if loc.updated_at else True

    lat = float(loc.latitude)
    lng = float(loc.longitude)

    return jsonify({
        "available":       True,
        "stale":           stale,
        "latitude":        lat,
        "longitude":       lng,
        "maps_link":       "https://maps.google.com/?q={},{}&z=17".format(
                               round(lat, 6), round(lng, 6)),
        "volunteer_name":  vol_user.name  if vol_user else "Volunteer",
        "volunteer_phone": vol_user.phone if vol_user else "",
        "updated_at":      loc.updated_at.isoformat() if loc.updated_at else None,
    }), 200


# -- GET /api/location/user/<request_id> ---------------------------------------
# VOLUNTEER calls this to get the request owner's saved location.
# User location is taken from their profile (location field) plus any
# live coords if they have enabled location sharing.
@location_bp.route("/user/<int:req_id>", methods=["GET"])
@jwt_required()
def get_user_location(req_id):
    uid = get_uid()
    if not uid:
        return jsonify({"msg": "Invalid token"}), 401

    req = HelpRequest.query.get(req_id)
    if not req:
        return jsonify({"msg": "Request not found"}), 404

    # Only the assigned volunteer can call this
    if req.assigned_volunteer != uid:
        return jsonify({"msg": "Forbidden"}), 403

    if req.status not in ("in-progress", "delivered"):
        return jsonify({"msg": "Task not active"}), 400

    user = User.query.get(req.user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404

    # Check if user shared live location
    loc = VolunteerLocation.query.filter_by(user_id=req.user_id).first()
    stale = True
    live  = False

    if loc and loc.updated_at:
        stale = (datetime.utcnow() - loc.updated_at).total_seconds() > 60
        live  = not stale

    if live and loc:
        lat = float(loc.latitude)
        lng = float(loc.longitude)
        return jsonify({
            "available":    True,
            "live":         True,
            "stale":        False,
            "latitude":     lat,
            "longitude":    lng,
            "maps_link":    "https://maps.google.com/?q={},{}&z=17".format(
                                round(lat, 6), round(lng, 6)),
            "user_name":    user.name    or "",
            "user_phone":   user.phone   or "",
            "user_address": user.location or "",
            "updated_at":   loc.updated_at.isoformat(),
        }), 200

    # Fall back to profile address only
    return jsonify({
        "available":    True,
        "live":         False,
        "stale":        True,
        "latitude":     None,
        "longitude":    None,
        "maps_link":    None,
        "user_name":    user.name     or "",
        "user_phone":   user.phone    or "",
        "user_address": user.location or "",
        "updated_at":   None,
    }), 200


# -- GET /api/location/task-status/<request_id> --------------------------------
# Lightweight poll - returns both sides' location availability for a task.
# Used by the frontend to decide whether to show the map button.
@location_bp.route("/task-status/<int:req_id>", methods=["GET"])
@jwt_required()
def task_location_status(req_id):
    uid = get_uid()
    if not uid:
        return jsonify({"msg": "Invalid token"}), 401

    req = HelpRequest.query.get(req_id)
    if not req:
        return jsonify({"msg": "Not found"}), 404

    is_user      = (req.user_id == uid)
    is_volunteer = (req.assigned_volunteer == uid)

    if not is_user and not is_volunteer:
        return jsonify({"msg": "Forbidden"}), 403

    def loc_info(user_id):
        loc = VolunteerLocation.query.filter_by(user_id=user_id).first()
        if not loc:
            return {"available": False}
        stale = (datetime.utcnow() - loc.updated_at).total_seconds() > 60 if loc.updated_at else True
        return {
            "available": True,
            "stale":     stale,
            "latitude":  float(loc.latitude),
            "longitude": float(loc.longitude),
            "maps_link": "https://maps.google.com/?q={},{}&z=17".format(
                             round(float(loc.latitude), 6),
                             round(float(loc.longitude), 6)),
        }

    return jsonify({
        "request_id":       req_id,
        "status":           req.status,
        "volunteer_location": loc_info(req.assigned_volunteer) if req.assigned_volunteer else {"available": False},
        "user_location":      loc_info(req.user_id),
        "role":               "user" if is_user else "volunteer",
    }), 200