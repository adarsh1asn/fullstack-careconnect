from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import HelpRequest, Volunteer, SOSAlert, User, Notification
import traceback

volunteer_bp = Blueprint("volunteer", __name__)

def require_volunteer(uid):
    user = User.query.get(uid)
    if not user:
        return None, (jsonify({"msg": "Session expired - please log in again"}), 401)
    if user.role != "volunteer":
        return None, (jsonify({"msg": "Volunteers only"}), 403)
    return user, None

def push_notif(user_id, msg):
    if user_id:
        db.session.add(Notification(user_id=user_id, type="app", message=msg))

def fmt_req(r):
    u   = User.query.get(r.user_id)
    lat = float(r.latitude)  if r.latitude  is not None else None
    lng = float(r.longitude) if r.longitude is not None else None
    maps_url = "https://www.google.com/maps?q={},{}".format(lat, lng) if (lat is not None and lng is not None) else None
    return {
        "id":              r.id,
        "title":           r.title or "",
        "category":        r.category or "",
        "urgency":         r.urgency or "low",
        "description":     r.description or "",
        "status":          r.status or "open",
        "requester":       u.name     if u else "Unknown",
        "requester_name":  u.name     if u else "Unknown",
        "requester_phone": u.phone    if u else "",
        "requester_loc":   u.location if u else "",
        "rating":          r.rating,
        "carecoins":       r.carecoins or 0,
        "created_at":      r.created_at.isoformat(),
        "latitude":         lat,
        "longitude":        lng,
        "maps_url":         maps_url,
        "delivery_address": r.delivery_address or "",
    }

# -- PENDING REQUESTS -----------------------------------------------------------
@volunteer_bp.route("/requests", methods=["GET"])
@jwt_required()
def pending_requests():
    uid = int(get_jwt_identity())
    _, err = require_volunteer(uid)
    if err: return err
    all_open = HelpRequest.query.filter_by(status="open").order_by(HelpRequest.created_at.desc()).all()
    reqs = [r for r in all_open if f",{uid}," not in (r.rejected_by or "")]
    print("[LIST] Volunteer {} fetching requests - found {} open requests".format(uid, len(reqs)))
    for r in reqs:
        print("  - Request ID: {}, Title: {}, Category: {}, Status: {}".format(r.id, r.title, r.category, r.status))
    return jsonify([fmt_req(r) for r in reqs]), 200

# -- MY TASKS -------------------------------------------------------------------
@volunteer_bp.route("/my-tasks", methods=["GET"])
@jwt_required()
def my_tasks():
    uid = int(get_jwt_identity())
    _, err = require_volunteer(uid)
    if err: return err
    reqs = HelpRequest.query.filter_by(assigned_volunteer=uid).order_by(HelpRequest.created_at.desc()).all()
    return jsonify([fmt_req(r) for r in reqs]), 200

# -- ACCEPT ---------------------------------------------------------------------
@volunteer_bp.route("/accept/<int:req_id>", methods=["PUT","POST"])
@jwt_required()
def accept_task(req_id):
    uid = int(get_jwt_identity())
    user, err = require_volunteer(uid)
    if err: return err
    try:
        req = HelpRequest.query.get(req_id)
        if not req:                return jsonify({"msg": "Request not found"}), 404
        if req.status != "open":   return jsonify({"msg": "Request is no longer available"}), 409
        req.assigned_volunteer = uid
        req.status = "in-progress"
        push_notif(req.user_id,
            "[OK] Your request '{}' has been accepted by volunteer {}! You can track this in My Requests.".format(
                req.title, user.name))
        db.session.commit()
        return jsonify({"msg": "Accepted", "volunteer_name": user.name}), 200
    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Error: " + str(ex)}), 500

# -- REJECT ---------------------------------------------------------------------
# Allows rejecting ANY open request OR a request assigned to this volunteer
@volunteer_bp.route("/reject/<int:req_id>", methods=["PUT","POST"])
@jwt_required()
def reject_task(req_id):
    uid = int(get_jwt_identity())
    _, err = require_volunteer(uid)
    if err: return err
    try:
        req = HelpRequest.query.get(req_id)
        if not req:
            return jsonify({"msg": "Request not found"}), 404
        # Can reject if: still open, OR assigned to this volunteer
        if req.status == "open" or req.assigned_volunteer == uid:
            old_status = req.status
            req.assigned_volunteer = None
            req.status = "open"
            req.rejected_by = (req.rejected_by or "") + f",{uid},"
            if req.user_id and old_status == "in-progress":
                push_notif(req.user_id,
                    "[WARN] The volunteer for '{}' is no longer available. We are looking for another volunteer.".format(req.title))
            db.session.commit()
            return jsonify({"msg": "Rejected - request is back to open"}), 200
        return jsonify({"msg": "Cannot reject this request"}), 403
    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Error: " + str(ex)}), 500

# -- MARK DELIVERED -------------------------------------------------------------
@volunteer_bp.route("/delivered/<int:req_id>", methods=["PUT","POST"])
@volunteer_bp.route("/deliver/<int:req_id>",   methods=["PUT","POST"])
@jwt_required()
def mark_delivered(req_id):
    uid = int(get_jwt_identity())
    user, err = require_volunteer(uid)
    if err: return err
    try:
        req = HelpRequest.query.get(req_id)
        if not req:                        return jsonify({"msg": "Not found"}), 404
        if req.assigned_volunteer != uid:  return jsonify({"msg": "Not your task"}), 403
        if req.status != "in-progress":   return jsonify({"msg": "Task is not in progress"}), 400
        req.status = "delivered"
        push_notif(req.user_id,
            "[BOX] Volunteer {} has completed '{}'. Please go to My Requests and click 'Confirm Delivery'.".format(
                user.name, req.title))
        db.session.commit()
        return jsonify({"msg": "Marked delivered"}), 200
    except Exception as ex:
        db.session.rollback()
        return jsonify({"msg": "Error: " + str(ex)}), 500

# -- HISTORY --------------------------------------------------------------------
@volunteer_bp.route("/history", methods=["GET"])
@jwt_required()
def volunteer_history():
    uid = int(get_jwt_identity())
    _, err = require_volunteer(uid)
    if err: return err
    reqs = HelpRequest.query.filter(HelpRequest.assigned_volunteer==uid).order_by(HelpRequest.created_at.desc()).all()
    return jsonify([fmt_req(r) for r in reqs]), 200

# -- PERFORMANCE ----------------------------------------------------------------
@volunteer_bp.route("/performance", methods=["GET"])
@jwt_required()
def performance():
    uid = int(get_jwt_identity())
    v = Volunteer.query.filter_by(user_id=uid).first()
    if not v:
        return jsonify({"rating": 0, "completed_tasks": 0, "carecoins": 0}), 200
    return jsonify({"rating": round(v.rating or 0, 1), "completed_tasks": v.completed_tasks or 0, "carecoins": v.carecoins or 0}), 200

# -- PROFILE --------------------------------------------------------------------
@volunteer_bp.route("/profile", methods=["GET"])
@jwt_required()
def volunteer_profile():
    uid = int(get_jwt_identity())
    user, err = require_volunteer(uid)
    if err: return err
    v = Volunteer.query.filter_by(user_id=uid).first()
    return jsonify({
        "id":              user.id,
        "name":            user.name     or "",
        "email":           user.email    or "",
        "phone":           user.phone    or "",
        "location":        user.location or "",
        "rating":          round(v.rating or 0, 1) if v else 0,
        "completed_tasks": v.completed_tasks        if v else 0,
        "carecoins":       v.carecoins              if v else 0,
    }), 200

# -- SOS - includes user name, phone, and accurate coordinates -----------------
@volunteer_bp.route("/sos", methods=["GET"])
@jwt_required()
def get_sos():
    uid = int(get_jwt_identity())
    _, err = require_volunteer(uid)
    if err: return err
    alerts = SOSAlert.query.filter_by(status="active").order_by(SOSAlert.created_at.desc()).all()
    data = []
    for a in alerts:
        u = User.query.get(a.user_id)
        data.append({
            "id":         a.id,
            "user_id":    a.user_id,
            "user_name":  u.name     if u else "Unknown",
            "user_phone": u.phone    if u else "",
            "latitude":   float(a.latitude)  if a.latitude  is not None else None,
            "longitude":  float(a.longitude) if a.longitude is not None else None,
            "message":    a.message or "Emergency! I need help!",
            "created_at": a.created_at.isoformat(),
        })
    return jsonify(data), 200

# -- NOTIFICATIONS --------------------------------------------------------------
@volunteer_bp.route("/notifications", methods=["GET"])
@jwt_required()
def get_notifs():
    uid = int(get_jwt_identity())
    # Allow any logged-in user - notifications are per-user
    notifs = Notification.query.filter_by(user_id=uid).order_by(Notification.sent_at.desc()).limit(30).all()
    result = [{"id": n.id, "message": n.message, "is_read": n.is_read, "sent_at": n.sent_at.isoformat()} for n in notifs]
    for n in notifs: n.is_read = True
    db.session.commit()
    return jsonify(result), 200

@volunteer_bp.route("/notifications/unread", methods=["GET"])
@jwt_required()
def unread_notifs():
    uid   = int(get_jwt_identity())
    # Allow any logged-in user
    count = Notification.query.filter_by(user_id=uid, is_read=False).count()
    return jsonify({"count": count}), 200

@volunteer_bp.route("/count", methods=["GET"])
@jwt_required()
def volunteer_count_v2():
    # Open to any logged-in user (used by user dashboard stats)
    count = User.query.filter_by(role="volunteer").count()
    return jsonify({"count": count}), 200

@volunteer_bp.route("/notifications/<int:nid>", methods=["DELETE"])
@jwt_required()
def delete_notif_vol(nid):
    uid   = int(get_jwt_identity())
    notif = Notification.query.get(nid)
    if not notif:                     return jsonify({"msg": "Not found"}), 404
    if notif.user_id != uid:          return jsonify({"msg": "Forbidden"}), 403
    db.session.delete(notif)
    db.session.commit()
    return jsonify({"msg": "Deleted"}), 200