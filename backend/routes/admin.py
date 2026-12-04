from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, create_access_token
from extensions import db, bcrypt
from models import User, HelpRequest, Volunteer, SOSAlert, Notification
from datetime import datetime, timedelta
import traceback

admin_bp = Blueprint("admin", __name__)

# -- ADMIN LOGIN ----------------------------------------------------------------
@admin_bp.route("/login", methods=["POST"])
def admin_login():
    """
    POST /api/admin/login
    Body: { email, password }
    Returns JWT only if the user's role == 'admin'.
    """
    data  = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    pw    = (data.get("password") or "").strip()

    if not email or not pw:
        return jsonify({"msg": "Email and password are required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"msg": "Invalid credentials. Please try again."}), 401

    try:
        ok = bcrypt.check_password_hash(user.password, pw)
    except Exception:
        return jsonify({"msg": "Invalid credentials. Please try again."}), 401

    if not ok:
        return jsonify({"msg": "Invalid credentials. Please try again."}), 401

    if user.role != "admin":
        return jsonify({"msg": "Access denied - admins only."}), 403

    token = create_access_token(identity=str(user.id))
    return jsonify({
        "token":    token,
        "id":       user.id,
        "name":     user.name,
        "email":    user.email,
        "role":     user.role,
        "phone":    user.phone    or "",
        "location": user.location or "",
    }), 200



def require_admin(uid):
    user = User.query.get(uid)
    if not user:
        # 401 = token has a user ID that no longer exists ? force re-login
        return None, (jsonify({"msg": "Session expired - please log in again"}), 401)
    if user.role != "admin":
        # 403 = user exists but is not an admin
        return None, (jsonify({"msg": "Admins only"}), 403)
    return user, None

# -- STATS ----------------------------------------------------------------------
@admin_bp.route("/stats", methods=["GET"])
@jwt_required()
def stats():
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    now   = datetime.utcnow()
    week  = now - timedelta(days=7)
    month = now - timedelta(days=30)
    return jsonify({
        "total_users":          User.query.filter_by(role="elderly").count(),
        "total_volunteers":     User.query.filter_by(role="volunteer").count(),
        "total_requests":       HelpRequest.query.count(),
        "open_requests":        HelpRequest.query.filter_by(status="open").count(),
        "in_progress_requests": HelpRequest.query.filter_by(status="in-progress").count(),
        "delivered_requests":   HelpRequest.query.filter_by(status="delivered").count(),
        "completed_requests":   HelpRequest.query.filter_by(status="completed").count(),
        "active_sos":           SOSAlert.query.filter_by(status="active").count(),
        "requests_this_week":   HelpRequest.query.filter(HelpRequest.created_at >= week).count(),
        "requests_this_month":  HelpRequest.query.filter(HelpRequest.created_at >= month).count(),
    }), 200

# -- ALL USERS ------------------------------------------------------------------
@admin_bp.route("/users", methods=["GET"])
@jwt_required()
def all_users():
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    users = User.query.order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        v = Volunteer.query.filter_by(user_id=u.id).first() if u.role == "volunteer" else None
        result.append({
            "id":          u.id,
            "name":        u.name,
            "email":       u.email,
            "role":        u.role,
            "phone":       u.phone or "",
            "location":    u.location or "",
            "created_at":  u.created_at.isoformat(),
            "rating":      round(v.rating, 1) if v else None,
            "completed":   v.completed_tasks  if v else None,
            "carecoins":   v.carecoins        if v else None,
            "is_verified": getattr(v, "is_verified", False) if v else False,
        })
    return jsonify(result), 200

# -- ALL REQUESTS ---------------------------------------------------------------
@admin_bp.route("/requests", methods=["GET"])
@jwt_required()
def all_requests():
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    reqs = HelpRequest.query.order_by(HelpRequest.created_at.desc()).limit(200).all()
    result = []
    for r in reqs:
        u  = User.query.get(r.user_id)
        vu = User.query.get(r.assigned_volunteer) if r.assigned_volunteer else None
        result.append({
            "id":         r.id,
            "title":      r.title or "",
            "category":   r.category or "",
            "urgency":    r.urgency or "",
            "status":     r.status or "",
            "user_name":  u.name  if u  else "Unknown",
            "vol_name":   vu.name if vu else None,
            "rating":     r.rating,
            "carecoins":  r.carecoins or 0,
            "created_at": r.created_at.isoformat(),
        })
    return jsonify(result), 200

# -- ALL SOS --------------------------------------------------------------------
@admin_bp.route("/sos", methods=["GET"])
@jwt_required()
def all_sos():
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    alerts = SOSAlert.query.order_by(SOSAlert.created_at.desc()).limit(50).all()
    result = []
    for a in alerts:
        u = User.query.get(a.user_id)
        result.append({
            "id":         a.id,
            "user_name":  u.name  if u else "Unknown",
            "user_phone": u.phone if u else "",
            "latitude":   float(a.latitude)  if a.latitude  is not None else None,
            "longitude":  float(a.longitude) if a.longitude is not None else None,
            "message":    a.message or "",
            "status":     a.status,
            "created_at": a.created_at.isoformat(),
            "maps_url":   "https://www.google.com/maps?q={},{}".format(
                              a.latitude, a.longitude) if a.latitude else None,
        })
    return jsonify(result), 200

# -- LEADERBOARD ----------------------------------------------------------------
@admin_bp.route("/leaderboard", methods=["GET"])
@jwt_required()
def leaderboard():
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    vols = Volunteer.query.order_by(Volunteer.completed_tasks.desc()).limit(10).all()
    result = []
    for v in vols:
        u = User.query.get(v.user_id)
        if u:
            result.append({
                "id":          u.id,
                "name":        u.name,
                "email":       u.email,
                "phone":       u.phone or "",
                "location":    u.location or "",
                "rating":      round(v.rating or 0, 1),
                "completed":   v.completed_tasks or 0,
                "carecoins":   v.carecoins or 0,
                "is_verified": getattr(v, "is_verified", False),
            })
    return jsonify(result), 200

# -- VERIFY VOLUNTEER -----------------------------------------------------------
@admin_bp.route("/verify/<int:vol_user_id>", methods=["PUT"])
@jwt_required()
def toggle_verify(vol_user_id):
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    v = Volunteer.query.filter_by(user_id=vol_user_id).first()
    if not v: return jsonify({"msg": "Volunteer not found"}), 404
    try:
        v.is_verified = not getattr(v, "is_verified", False)
        db.session.commit()
        return jsonify({"msg": "Updated", "is_verified": v.is_verified}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"msg": "ok"}), 200

# -- RESOLVE SOS ----------------------------------------------------------------
@admin_bp.route("/sos/resolve/<int:alert_id>", methods=["PUT"])
@jwt_required()
def resolve_sos(alert_id):
    uid = int(get_jwt_identity())
    _, err = require_admin(uid)
    if err: return err
    a = SOSAlert.query.get(alert_id)
    if not a: return jsonify({"msg": "Not found"}), 404
    a.status = "resolved"
    db.session.commit()
    return jsonify({"msg": "Resolved"}), 200