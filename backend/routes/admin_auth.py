# backend/routes/admin_auth.py
# ALL admin routes live here. Remove admin_bp / admin.py entirely.
# Register ONLY this blueprint: app.register_blueprint(admin_auth_bp, url_prefix="/api/admin")

from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from extensions import db, bcrypt
from models import Admin, User, HelpRequest, SOSAlert, Volunteer, Subscription
from datetime import datetime, timedelta

admin_auth_bp = Blueprint("admin_auth", __name__)


# -- Identity helpers -----------------------------------------------------------
def is_admin():
    """Works whether identity is 'admin_1' (string) or an int user_id with role='admin'."""
    try:
        identity = str(get_jwt_identity())
        if identity.startswith("admin_"):
            return True
        # Support logins from the normal /login endpoint
        user_id = int(identity)
        user = User.query.get(user_id)
        if user and user.role == "admin":
            return True
        open("debug.txt", "a").write(f"is_admin failed: identity={identity}, user_id={user_id}, user={user}, role={getattr(user, 'role', 'N/A')}\n")
        return False
    except Exception as e:
        import traceback
        open("debug.txt", "a").write(f"is_admin exception: {traceback.format_exc()}\n")
        return False


def maps_link(lat, lng):
    if lat is not None and lng is not None:
        return "https://maps.google.com/?q={},{}&z=17".format(
            round(float(lat), 6), round(float(lng), 6)
        )
    return None


# -- POST /api/admin/login ------------------------------------------------------
@admin_auth_bp.route("/login", methods=["POST"])
def admin_login():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    if not isinstance(email, str) or not email.strip() or not isinstance(password, str) or not password.strip():
        return jsonify({"msg": "Email and password are required"}), 400

    admin = Admin.query.filter_by(email=email.strip().lower()).first()
    if not admin or not bcrypt.check_password_hash(admin.password, password):
        return jsonify({"msg": "Invalid email or password"}), 401

    # Identity is always "admin_<id>" so is_admin() works everywhere
    token = create_access_token(identity="admin_" + str(admin.id))
    return jsonify({
        "token": token,
        "id":    admin.id,
        "name":  admin.name,
        "email": admin.email,
        "role":  "admin",
    }), 200


# -- GET /api/admin/stats -------------------------------------------------------
@admin_auth_bp.route("/stats", methods=["GET"])
@jwt_required()
def admin_stats():
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    now   = datetime.utcnow()
    week  = now - timedelta(days=7)
    month = now - timedelta(days=30)

    all_reqs    = HelpRequest.query.all()
    open_c      = sum(1 for r in all_reqs if r.status == "open")
    inprog_c    = sum(1 for r in all_reqs if r.status == "in-progress")
    delivered_c = sum(1 for r in all_reqs if r.status == "delivered")
    completed_c = sum(1 for r in all_reqs if r.status == "completed")

    return jsonify({
        # Overview stat cards
        "total_requests":       len(all_reqs),
        "open_requests":        open_c,
        "in_progress_requests": inprog_c,
        "delivered_requests":   delivered_c,
        "completed_requests":   completed_c,
        # Also include short names so both frontends work
        "open":        open_c,
        "in_progress": inprog_c,
        "delivered":   delivered_c,
        "completed":   completed_c,
        # Other counts
        "active_sos":           SOSAlert.query.filter_by(status="active").count(),
        "total_volunteers":     User.query.filter_by(role="volunteer").count(),
        "total_users":          User.query.filter(User.role != "volunteer", User.role != "admin").count(),
        "requests_this_week":   HelpRequest.query.filter(HelpRequest.created_at >= week).count(),
        "requests_this_month":  HelpRequest.query.filter(HelpRequest.created_at >= month).count(),
    }), 200


# -- GET /api/admin/users -------------------------------------------------------
@admin_auth_bp.route("/users", methods=["GET"])
@jwt_required()
def admin_users():
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    users = User.query.filter(
        User.role != "volunteer",
        User.role != "admin"
    ).order_by(User.created_at.desc()).all()

    result = []
    for u in users:
        sub       = Subscription.query.filter_by(user_id=u.id).first()
        req_count = HelpRequest.query.filter_by(user_id=u.id).count()
        result.append({
            "id":            u.id,
            "name":          u.name        or "",
            "email":         u.email       or "",
            "role":          u.role        or "",
            "phone":         u.phone       or "",
            "location":      u.location    or "",
            "plan":          sub.plan      if sub else "free",
            "requests_made": req_count,
            "created_at":    u.created_at.isoformat() if u.created_at else None,
        })
    return jsonify(result), 200


# -- GET /api/admin/volunteers --------------------------------------------------
@admin_auth_bp.route("/volunteers", methods=["GET"])
@jwt_required()
def admin_volunteers():
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    vol_users = User.query.filter_by(role="volunteer").order_by(User.created_at.desc()).all()
    result = []
    for u in vol_users:
        v   = Volunteer.query.filter_by(user_id=u.id).first()
        sub = Subscription.query.filter_by(user_id=u.id).first()

        all_tasks   = HelpRequest.query.filter_by(assigned_volunteer=u.id).all()
        inprog      = sum(1 for t in all_tasks if t.status == "in-progress")
        delivered   = sum(1 for t in all_tasks if t.status == "delivered")
        completed   = sum(1 for t in all_tasks if t.status == "completed")
        rated_tasks = [t for t in all_tasks if t.rating is not None]
        avg_rating  = round(sum(t.rating for t in rated_tasks) / len(rated_tasks), 1) \
                      if rated_tasks else 0

        result.append({
            "id":              u.id,
            "name":            u.name     or "",
            "email":           u.email    or "",
            "phone":           u.phone    or "",
            "location":        u.location or "",
            "plan":            sub.plan   if sub else "free",
            "rating":          round(v.rating or 0, 1) if v else avg_rating,
            "completed_tasks": v.completed_tasks       if v else completed,
            "carecoins":       v.carecoins or 0        if v else 0,
            "in_progress":     inprog,
            "delivered":       delivered,
            "total_tasks":     len(all_tasks),
            "is_verified":     getattr(v, "is_verified", False) if v else False,
            "created_at":      u.created_at.isoformat() if u.created_at else None,
        })
    return jsonify(result), 200


# -- GET /api/admin/requests ----------------------------------------------------
@admin_auth_bp.route("/requests", methods=["GET"])
@jwt_required()
def admin_requests():
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    reqs = HelpRequest.query.order_by(HelpRequest.created_at.desc()).all()
    result = []
    for r in reqs:
        req_user = User.query.get(r.user_id)            if r.user_id            else None
        vol_user = User.query.get(r.assigned_volunteer) if r.assigned_volunteer else None
        vol_row  = Volunteer.query.filter_by(user_id=r.assigned_volunteer).first() \
                   if r.assigned_volunteer else None
        result.append({
            "id":               r.id,
            "title":            r.title       or "",
            "category":         r.category    or "",
            "urgency":          r.urgency     or "medium",
            "status":           r.status      or "open",
            "description":      r.description or "",
            # Requester - use both naming conventions so both frontends work
            "user_name":        req_user.name     if req_user else "Unknown",
            "requester_name":   req_user.name     if req_user else "Unknown",
            "requester_email":  req_user.email    if req_user else "",
            "requester_phone":  req_user.phone    if req_user else "",
            "requester_location": req_user.location if req_user else "",
            # Volunteer - both naming conventions
            "vol_name":         vol_user.name     if vol_user else None,
            "volunteer_name":   vol_user.name     if vol_user else None,
            "volunteer_phone":  vol_user.phone    if vol_user else None,
            "volunteer_rating": round(vol_row.rating or 0, 1) if vol_row else None,
            # Outcome
            "rating":           r.rating,
            "carecoins":        r.carecoins or 0,
            "created_at":       r.created_at.isoformat() if r.created_at else None,
        })
    return jsonify(result), 200


# -- GET /api/admin/sos ---------------------------------------------------------
@admin_auth_bp.route("/sos", methods=["GET"])
@jwt_required()
def admin_sos():
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    alerts = SOSAlert.query.order_by(SOSAlert.created_at.desc()).all()
    result = []
    for a in alerts:
        u   = User.query.get(a.user_id) if a.user_id else None
        lat = float(a.latitude)  if a.latitude  is not None else None
        lng = float(a.longitude) if a.longitude is not None else None
        result.append({
            "id":         a.id,
            "message":    a.message or "Emergency!",
            "latitude":   lat,
            "longitude":  lng,
            "maps_url":   maps_link(lat, lng),   # frontend uses maps_url
            "maps_link":  maps_link(lat, lng),   # keep both keys
            "status":     a.status,
            "user_id":    a.user_id,
            "user_name":  u.name     if u else "Unknown",
            "user_email": u.email    if u else "",
            "user_phone": u.phone    if u else "",
            "user_loc":   u.location if u else "",
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })
    return jsonify(result), 200


# -- GET /api/admin/leaderboard -------------------------------------------------
@admin_auth_bp.route("/leaderboard", methods=["GET"])
@jwt_required()
def admin_leaderboard():
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    vols = Volunteer.query.order_by(
        Volunteer.completed_tasks.desc(),
        Volunteer.carecoins.desc()
    ).limit(20).all()

    result = []
    for i, v in enumerate(vols, 1):
        u = User.query.get(v.user_id)
        if u:
            result.append({
                "id":              u.id,
                "name":            u.name     or "Unknown",
                "email":           u.email    or "",
                "phone":           u.phone    or "",
                "location":        u.location or "",
                "rating":          round(v.rating or 0, 1),
                "completed_tasks": v.completed_tasks or 0,
                "completed":       v.completed_tasks or 0,   # alias
                "carecoins":       v.carecoins or 0,
                "is_verified":     getattr(v, "is_verified", False),
                "rank":            i,
            })
    return jsonify(result), 200


# -- DELETE /api/admin/volunteer/<id> -------------------------------------------
@admin_auth_bp.route("/volunteer/<int:user_id>", methods=["DELETE"])
@jwt_required()
def delete_volunteer(user_id):
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    user = User.query.get(user_id)
    if not user or user.role != "volunteer":
        return jsonify({"msg": "Volunteer not found"}), 404

    try:
        db.session.delete(user)
        db.session.commit()
        return jsonify({"msg": "Volunteer removed successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"msg": "Error removing volunteer", "error": str(e)}), 500


# -- PUT /api/admin/verify/<id> -------------------------------------------------
@admin_auth_bp.route("/verify/<int:vol_user_id>", methods=["PUT"])
@jwt_required()
def toggle_verify(vol_user_id):
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    v = Volunteer.query.filter_by(user_id=vol_user_id).first()
    if not v:
        return jsonify({"msg": "Volunteer not found"}), 404
    try:
        v.is_verified = not getattr(v, "is_verified", False)
        db.session.commit()
        return jsonify({"msg": "Updated", "is_verified": v.is_verified}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Updated"}), 200


# -- PUT /api/admin/sos/resolve/<id> -------------------------------------------
@admin_auth_bp.route("/sos/resolve/<int:alert_id>", methods=["PUT"])
@jwt_required()
def admin_resolve_sos(alert_id):
    if not is_admin():
        return jsonify({"msg": "Admin only"}), 403

    alert = SOSAlert.query.get(alert_id)
    if not alert:
        return jsonify({"msg": "Alert not found"}), 404

    alert.status = "resolved"
    db.session.commit()
    return jsonify({"msg": "SOS resolved"}), 200