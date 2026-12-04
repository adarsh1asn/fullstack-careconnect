from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db, socketio
from models import HelpRequest, User, Volunteer, Notification, Subscription, DirectMessage, CareCoinTransaction
from datetime import datetime
import traceback

requests_bp = Blueprint("requests", __name__)
MAX_RATING  = 5.0

URGENCY_EMOJI = {
    "critical": "[RED]",
    "high":     "[ORANGE]",
    "medium":   "[YELLOW]",
    "low":      "[GREEN]",
}

def push_notif(user_id, msg):
    """Add a DB notification row for user_id (does NOT commit)."""
    if user_id:
        db.session.add(Notification(user_id=user_id, type="app", message=msg))

def serialize_req(r, include_vol=True):
    vname = None
    if include_vol and r.assigned_volunteer:
        vu    = User.query.get(r.assigned_volunteer)
        vname = vu.name if vu else None
    lat = float(r.latitude)  if r.latitude  is not None else None
    lng = float(r.longitude) if r.longitude is not None else None
    maps_url = (
        "https://www.google.com/maps?q={},{}".format(lat, lng)
        if (lat is not None and lng is not None) else None
    )
    return {
        "id":                 r.id,
        "title":              r.title            or "",
        "category":           r.category         or "",
        "urgency":            r.urgency          or "medium",
        "status":             r.status           or "open",
        "description":        r.description      or "",
        "delivery_address":   r.delivery_address or "",
        "assigned_volunteer": r.assigned_volunteer,
        "volunteer_name":     vname,
        "rating":             r.rating,
        "carecoins":          r.carecoins        or 0,
        "created_at":         r.created_at.isoformat(),
        "latitude":           lat,
        "longitude":          lng,
        "maps_url":           maps_url,
    }


# -- CREATE REQUEST -------------------------------------------------------------
@requests_bp.route("/", methods=["POST"])
@jwt_required()
def create_request():
    try:
        uid  = int(get_jwt_identity())
        data = request.get_json()
        if not data:
            return jsonify({"msg": "No data received"}), 400

        for f in ("title", "category", "urgency", "description"):
            if not data.get(f):
                return jsonify({"msg": "'{}' is required".format(f)}), 400

        # Optional GPS coordinates from the browser
        lat = data.get("latitude")  or data.get("lat")
        lng = data.get("longitude") or data.get("lng")
        try:
            lat = float(lat) if lat is not None else None
            lng = float(lng) if lng is not None else None
        except (ValueError, TypeError):
            lat = lng = None

        # Check subscription for Priority Matching
        sub = Subscription.query.filter_by(user_id=uid).first()
        is_p = False
        if sub and sub.plan in ("premium", "gold"):
            is_p = True

        req = HelpRequest(
            user_id          = uid,
            title            = data["title"],
            category         = data["category"],
            urgency          = data["urgency"],
            description      = data["description"],
            delivery_address = (data.get("delivery_address") or "").strip(),
            status           = "open",
            latitude         = lat,
            longitude        = lng,
            is_priority      = is_p,
        )
        db.session.add(req)
        db.session.flush()  # get req.id before notifying

        # -- Notify ALL volunteers about this new request -----------------
        requester  = User.query.get(uid)
        req_name   = requester.name if requester else "A user"
        urg_emoji  = URGENCY_EMOJI.get((data["urgency"] or "medium").lower(), "[YELLOW]")

        vol_users = User.query.filter_by(role="volunteer").all()
        for vu in vol_users:
            db.session.add(Notification(
                user_id = vu.id,
                type    = "app",
                message = (
                    "{} [LIST] New {} request from {}: \"{}\" - "
                    "Open your dashboard to accept!"
                ).format(urg_emoji, data["category"], req_name, data["title"])
            ))

        db.session.commit()
        return jsonify({"msg": "Request created", "id": req.id}), 201

    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Server error: " + str(ex)}), 500


# -- GET REQUESTS ---------------------------------------------------------------
@requests_bp.route("/", methods=["GET"])
@jwt_required()
def get_requests():
    uid  = int(get_jwt_identity())
    user = User.query.get(uid)
    reqs = (
        HelpRequest.query.filter(HelpRequest.status != "completed")
        .order_by(HelpRequest.is_priority.desc(), HelpRequest.created_at.desc())
        .all()
        if (user and user.role in ("admin", "volunteer"))
        else HelpRequest.query.filter_by(user_id=uid).order_by(HelpRequest.created_at.desc()).all()
    )
    return jsonify([serialize_req(r) for r in reqs]), 200


# -- USER HISTORY ---------------------------------------------------------------
@requests_bp.route("/history", methods=["GET"])
@jwt_required()
def user_history():
    uid  = int(get_jwt_identity())
    reqs = HelpRequest.query.filter_by(user_id=uid).order_by(HelpRequest.created_at.desc()).all()
    return jsonify([serialize_req(r) for r in reqs]), 200


# -- CONFIRM DELIVERY -----------------------------------------------------------
@requests_bp.route("/confirm/<int:req_id>", methods=["PUT"])
@jwt_required()
def confirm_delivery(req_id):
    uid = int(get_jwt_identity())
    req = HelpRequest.query.get(req_id)
    if not req:                        return jsonify({"msg": "Not found"}), 404
    if req.user_id != uid:             return jsonify({"msg": "Forbidden"}), 403
    if req.status != "delivered":
        return jsonify({"msg": "Not yet marked delivered by volunteer"}), 400

    req.status = "completed"
    vol = Volunteer.query.filter_by(user_id=req.assigned_volunteer).first()
    if vol:
        vol.completed_tasks += 1

    confirmer = User.query.get(uid)
    push_notif(
        req.assigned_volunteer,
        "[OK] {} confirmed receipt of \"{}\". You can now receive a rating! [STAR]".format(
            confirmer.name if confirmer else "The user", req.title)
    )
    db.session.commit()
    return jsonify({"msg": "Confirmed"}), 200


# -- RATE VOLUNTEER -------------------------------------------------------------
@requests_bp.route("/rate/<int:req_id>", methods=["PUT"])
@jwt_required()
def rate_volunteer(req_id):
    uid  = int(get_jwt_identity())
    data = request.get_json()
    req  = HelpRequest.query.get(req_id)
    if not req:                        return jsonify({"msg": "Not found"}), 404
    if req.user_id != uid:             return jsonify({"msg": "Forbidden"}), 403
    if req.status != "completed":      return jsonify({"msg": "Can only rate after completion"}), 400
    if req.rating is not None:         return jsonify({"msg": "Already rated"}), 409

    rating    = float(data.get("rating",    0))
    carecoins = int  (data.get("carecoins", 0))
    if not (1 <= rating    <= 5):   return jsonify({"msg": "Rating must be 1?5"}), 400
    if not (0 <= carecoins <= 50):  return jsonify({"msg": "CareCoins must be 0?50"}), 400

    req.rating    = rating
    req.carecoins = carecoins
    req.rated_at  = datetime.utcnow()

    vol = Volunteer.query.filter_by(user_id=req.assigned_volunteer).first()
    if vol:
        all_rated   = HelpRequest.query.filter(
            HelpRequest.assigned_volunteer == req.assigned_volunteer,
            HelpRequest.rating != None
        ).all()
        vol.rating    = round(min(sum(r.rating for r in all_rated) / len(all_rated), MAX_RATING), 1)
        vol.carecoins = (vol.carecoins or 0) + carecoins
        if carecoins:
            db.session.add(CareCoinTransaction(
                user_id=req.assigned_volunteer,
                type="earn",
                amount=carecoins,
                description="CareCoins earned for {}".format(req.title),
                balance_after=vol.carecoins,
            ))

    push_notif(
        req.assigned_volunteer,
        "[STAR] You earned {}/5 stars and [COIN] {} CareCoins for \"{}\"! "
        "Redeem your CareCoins in the store.".format(rating, carecoins, req.title)
    )
    db.session.commit()
    return jsonify({"msg": "Rating submitted"}), 200


# -- NOTIFICATIONS --------------------------------------------------------------
@requests_bp.route("/notifications", methods=["GET"])
@jwt_required()
def get_notifications():
    uid    = int(get_jwt_identity())
    notifs = (
        Notification.query
        .filter_by(user_id=uid)
        .order_by(Notification.sent_at.desc())
        .limit(30).all()
    )
    result = [{
        "id":       n.id,
        "message":  n.message,
        "is_read":  n.is_read,
        "sent_at":  n.sent_at.isoformat(),
    } for n in notifs]
    for n in notifs:
        n.is_read = True
    db.session.commit()
    return jsonify(result), 200


@requests_bp.route("/notifications/unread", methods=["GET"])
@jwt_required()
def unread_count():
    uid   = int(get_jwt_identity())
    count = Notification.query.filter_by(user_id=uid, is_read=False).count()
    return jsonify({"count": count}), 200

@requests_bp.route("/notifications/<int:nid>", methods=["DELETE"])
@jwt_required()
def delete_notification(nid):
    uid   = int(get_jwt_identity())
    notif = Notification.query.get(nid)
    if not notif:                     return jsonify({"msg": "Not found"}), 404
    if notif.user_id != uid:          return jsonify({"msg": "Forbidden"}), 403
    db.session.delete(notif)
    db.session.commit()
    return jsonify({"msg": "Deleted"}), 200

# -- DIRECT MESSAGES ------------------------------------------------------------
@requests_bp.route("/<int:req_id>/messages", methods=["GET", "POST"])
@jwt_required()
def get_messages(req_id):
    uid = int(get_jwt_identity())
    req = HelpRequest.query.get(req_id)
    if not req:
        return jsonify({"msg": "Request not found"}), 404
    
    is_participant = req.user_id == uid or req.assigned_volunteer == uid
    user = User.query.get(uid)
    if not is_participant and (not user or user.role != "admin"):
        return jsonify({"msg": "Forbidden"}), 403

    if request.method == "POST":
        if not is_participant:
            return jsonify({"msg": "Only request participants can send messages"}), 403
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or not isinstance(data.get("message"), str):
            return jsonify({"msg": "A message is required"}), 400
        message = data["message"].strip()
        if not message:
            return jsonify({"msg": "A message is required"}), 400
        if len(message) > 2000:
            return jsonify({"msg": "Messages must be 2000 characters or fewer"}), 400

        if not user:
            return jsonify({"msg": "Sender not found"}), 404
        new_message = DirectMessage(
            help_request_id=req_id,
            sender_id=uid,
            sender_name=user.name,
            message=message,
        )
        db.session.add(new_message)
        recipient_id = req.assigned_volunteer if req.user_id == uid else req.user_id
        push_notif(
            recipient_id,
            "💬 New message from {} on request '{}'.".format(
                user.name or "CareConnect member",
                req.title or "Request #{}".format(req_id),
            ),
        )
        db.session.commit()
        result = {
            "id": new_message.id,
            "req_id": req_id,
            "sender_id": uid,
            "sender_name": user.name,
            "message": message,
            "timestamp": new_message.timestamp.isoformat(),
        }
        socketio.emit("receive_message", result, to="request_{}".format(req_id))
        return jsonify(result), 201

    messages = DirectMessage.query.filter_by(help_request_id=req_id).order_by(DirectMessage.timestamp.asc()).all()
    
    result = [{
        "id": m.id,
        "sender_id": m.sender_id,
        "sender_name": m.sender_name,
        "message": m.message,
        "timestamp": m.timestamp.isoformat()
    } for m in messages]
    
    return jsonify(result), 200
