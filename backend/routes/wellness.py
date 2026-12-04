# backend/routes/wellness.py
# -----------------------------------------------------------------------------
# AI Voice Wellness Check System
# Synopsis requirement: "Uses Twilio and Speech-to-Text to call elderly users,
# analyzing responses for keywords like 'pain' or 'dizzy' to auto-generate
# high-priority help requests."
#
# This module handles:
#   POST /api/wellness/check          - trigger a wellness call for a user
#   POST /api/wellness/voice-response - Twilio webhook (processes speech)
#   GET  /api/wellness/logs           - get wellness check history
#   GET  /api/wellness/logs/all       - admin: all users' logs
#   POST /api/wellness/simulate       - simulate a call (no real Twilio needed)
# -----------------------------------------------------------------------------

from flask import Blueprint, request, jsonify, Response
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, HelpRequest, Notification, WellnessLog
from datetime import datetime
import os, traceback

wellness_bp = Blueprint("wellness", __name__)

# -- Distress keyword lists (NLP keyword matching) -----------------------------
DISTRESS_KEYWORDS = [
    "pain", "hurt", "hurting", "ache", "aching",
    "dizzy", "dizziness", "faint", "fainting", "falling", "fell",
    "chest", "breathe", "breathing", "breath", "suffocate",
    "help", "emergency", "urgent", "bad", "terrible", "awful",
    "can't move", "cannot move", "stuck", "alone", "scared",
    "bleed", "bleeding", "fever", "sick", "vomit", "nausea",
    "weak", "tired", "exhausted", "unconscious",
]

POSITIVE_KEYWORDS = [
    "good", "fine", "great", "okay", "ok", "well", "better",
    "happy", "healthy", "normal", "alright", "wonderful", "perfect",
]


def analyze_sentiment(speech_text):
    """
    Simple keyword-based NLP sentiment analysis.
    Returns: (sentiment, detected_keywords, auto_request_needed)
    sentiment: 'distress' | 'positive' | 'neutral'
    """
    if not speech_text:
        return "neutral", [], False

    text_lower = speech_text.lower()
    found_distress  = [kw for kw in DISTRESS_KEYWORDS  if kw in text_lower]
    found_positive  = [kw for kw in POSITIVE_KEYWORDS  if kw in text_lower]

    if found_distress:
        return "distress", found_distress, True
    elif found_positive:
        return "positive", found_positive, False
    else:
        return "neutral", [], False


def safe_uid():
    identity = str(get_jwt_identity())
    if identity.startswith("admin_"):
        return None
    try:
        return int(identity)
    except Exception:
        return None


def push_notif(user_id, msg):
    if user_id:
        db.session.add(Notification(user_id=user_id, type="app", message=msg))


# -- POST /api/wellness/check - schedule/trigger a wellness call ---------------
@wellness_bp.route("/check", methods=["POST"])
@jwt_required()
def trigger_wellness_check():
    """
    Triggers a wellness check call for the logged-in user (or admin triggers for any user).
    In production: makes real Twilio call.
    In development: logs a pending check that can be simulated.
    """
    uid = safe_uid()
    if uid is None:
        # Admin triggering for a specific user
        data = request.get_json() or {}
        uid = data.get("user_id")
        if not uid:
            return jsonify({"msg": "user_id required for admin wellness check"}), 400

    user = User.query.get(uid)
    if not user:
        return jsonify({"msg": "User not found"}), 404

    if not user.phone:
        return jsonify({"msg": "User has no phone number registered. Please update your profile."}), 400

    # Create a pending wellness log
    log = WellnessLog(
        user_id    = uid,
        phone      = user.phone,
        status     = "pending",
        sentiment  = "neutral",
        raw_speech = "",
        keywords   = "",
        auto_alert = False,
    )
    db.session.add(log)
    db.session.flush()

    # Capture location if provided in frontend request
    data = request.get_json() or {}
    lat  = data.get("latitude")
    lng  = data.get("longitude")
    addr = data.get("location")

    # Create a shadow help request for monitoring
    help_req = HelpRequest(
        user_id     = uid,
        title       = "[CALL] Wellness Check - {}".format(user.name),
        category    = "Wellness",
        urgency     = "low",  # Fixed: 'normal' was causing MySQL ENUM DataError
        description = "Automated daily wellness check call in progress. Volunteer can monitor or assist if needed.",
        status      = "open",
        latitude    = lat,
        longitude   = lng,
        delivery_address = addr if addr else ("Phone: " + (user.phone or "Not provided")),
    )
    db.session.add(help_req)
    db.session.flush()
    print("[OK] Wellness check request created - ID:", help_req.id, "for user:", uid)
    db.session.commit()

    # Try real Twilio call if configured
    twilio_sid   = os.environ.get("TWILIO_ACCOUNT_SID")
    twilio_token = os.environ.get("TWILIO_AUTH_TOKEN")
    twilio_from  = os.environ.get("TWILIO_PHONE_NUMBER")
    app_url      = os.environ.get("APP_URL", "")

    call_sid = None
    if twilio_sid and twilio_token and twilio_from and app_url:
        try:
            from twilio.rest import Client
            client   = Client(twilio_sid, twilio_token)
            twiml_url = "{}/api/wellness/voice-twiml/{}".format(app_url, log.id)
            call = client.calls.create(
                to     = user.phone,
                from_  = twilio_from,
                url    = twiml_url,
                method = "POST",
            )
            call_sid   = call.sid
            log.status = "calling"
            db.session.commit()
        except Exception as ex:
            print("Twilio error:", ex)
            # Fall through - log stays as pending, can be simulated

    return jsonify({
        "msg":      "Wellness check initiated" + (" (simulated - configure Twilio for real calls)" if not call_sid else ""),
        "log_id":   log.id,
        "help_request_id": help_req.id,
        "phone":    user.phone,
        "call_sid": call_sid,
        "status":   log.status,
    }), 201


# -- GET /api/wellness/voice-twiml/<log_id> - Twilio webhook TwiML -------------
@wellness_bp.route("/voice-twiml/<int:log_id>", methods=["GET", "POST"])
def voice_twiml(log_id):
    """Returns TwiML XML that Twilio reads aloud and records user response."""
    log  = WellnessLog.query.get(log_id)
    user = User.query.get(log.user_id) if log else None
    name = user.name.split()[0] if user else "there"

    app_url    = os.environ.get("APP_URL", "")
    action_url = "{}/api/wellness/voice-response/{}".format(app_url, log_id)

    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">Hello {name}, this is your daily wellness check from CareConnect.</Say>
  <Gather input="speech" action="{action}" method="POST" timeout="8" speechTimeout="3">
    <Say voice="alice">How are you feeling today? Please tell me if you have any pain, dizziness, or need any help.</Say>
  </Gather>
  <Say voice="alice">We did not receive a response. A volunteer will be notified to check on you. Goodbye.</Say>
</Response>""".format(name=name, action=action_url)

    if log:
        log.status = "in-call"
        db.session.commit()

    return Response(twiml, mimetype="application/xml")


# -- POST /api/wellness/voice-response/<log_id> - Twilio processes speech ------
@wellness_bp.route("/voice-response/<int:log_id>", methods=["POST"])
def voice_response(log_id):
    """
    Twilio POSTs here with SpeechResult after user speaks.
    We analyze keywords and optionally auto-create a help request.
    """
    speech_text = request.form.get("SpeechResult", "")
    log         = WellnessLog.query.get(log_id)

    if not log:
        return Response("<Response><Say>Thank you. Goodbye.</Say></Response>", mimetype="application/xml")

    sentiment, keywords, needs_alert = analyze_sentiment(speech_text)

    log.raw_speech = speech_text
    log.sentiment  = sentiment
    log.keywords   = ", ".join(keywords)
    log.status     = "completed"
    log.auto_alert = needs_alert
    log.completed_at = datetime.utcnow()

    # Mark the wellness check request as delivered
    wellness_req = HelpRequest.query.filter_by(
        user_id=log.user_id, 
        category="Wellness", 
        status="open"
    ).order_by(HelpRequest.created_at.desc()).first()
    if wellness_req:
        wellness_req.status = "delivered"
        print("[OK] Marked wellness check request ID {} as delivered".format(wellness_req.id))

    reply_text = ""

    if needs_alert:
        # Auto-create a high-priority help request
        req = HelpRequest(
            user_id     = log.user_id,
            title       = "[WARN] AI Wellness Alert - User may need assistance",
            category    = "Medical",
            urgency     = "high",
            description = "Automated wellness check detected distress keywords: {}. "
                          "User said: \"{}\"".format(", ".join(keywords), speech_text),
            status      = "open",
        )
        db.session.add(req)

        push_notif(
            log.user_id,
            "[ALERT] Your wellness check detected potential distress ({}). "
            "A high-priority help request has been automatically created for you.".format(
                ", ".join(keywords)
            )
        )
        reply_text = (
            "I noticed you mentioned {}. I am creating an urgent help request for you right now. "
            "A volunteer will contact you shortly. Please stay calm.".format(keywords[0] if keywords else "some concern")
        )
    else:
        reply_text = "Thank you for checking in. It sounds like you are doing well. Have a wonderful day. Goodbye."
        push_notif(
            log.user_id,
            "[OK] Your daily wellness check is complete. Status: {}".format(sentiment)
        )

    db.session.commit()

    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">{}</Say>
</Response>""".format(reply_text)

    return Response(twiml, mimetype="application/xml")


# -- POST /api/wellness/simulate - simulate a wellness call (no Twilio needed) -
@wellness_bp.route("/simulate", methods=["POST"])
@jwt_required()
def simulate_wellness():
    """
    Simulates a wellness call with a custom speech response.
    Used for demo/testing without real Twilio credentials.
    Body: { "speech": "I have chest pain and feel dizzy" }
    """
    try:
        uid = safe_uid()
        if uid is None:
            data = request.get_json() or {}
            uid  = data.get("user_id")
            if not uid:
                return jsonify({"msg": "user_id required"}), 400

        data        = request.get_json() or {}
        speech_text = data.get("speech", "I am feeling fine today")

        user = User.query.get(uid)
        if not user:
            return jsonify({"msg": "User not found"}), 404

        sentiment, keywords, needs_alert = analyze_sentiment(speech_text)

        log = WellnessLog(
            user_id      = uid,
            phone        = user.phone or "simulated",
            status       = "completed",
            sentiment    = sentiment,
            raw_speech   = speech_text,
            keywords     = ", ".join(keywords),
            auto_alert   = needs_alert,
            completed_at = datetime.utcnow(),
        )
        db.session.add(log)

        req_id = None
        if needs_alert:
            req = HelpRequest(
                user_id     = uid,
                title       = "[WARN] AI Wellness Alert - User may need assistance",
                category    = "Medical",
                urgency     = "high",
                description = "Automated wellness check detected distress keywords: {}. "
                              "User said: \"{}\"".format(", ".join(keywords), speech_text),
                status      = "open",
            )
            db.session.add(req)
            db.session.flush()
            req_id = req.id

            push_notif(
                uid,
                "[ALERT] Wellness check detected: {}. A high-priority help request has been created.".format(
                    ", ".join(keywords)
                )
            )

        db.session.commit()

        return jsonify({
            "msg":          "Simulation complete",
            "speech":       speech_text,
            "sentiment":    sentiment,
            "keywords":     keywords,
            "auto_alert":   needs_alert,
            "request_id":   req_id,
            "log_id":       log.id,
        }), 201
    except Exception as ex:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return jsonify({"msg": "Simulation failed: {}".format(str(ex))}), 500


# -- GET /api/wellness/logs - current user's wellness history ------------------
@wellness_bp.route("/logs", methods=["GET"])
@jwt_required()
def my_wellness_logs():
    uid = safe_uid()
    if uid is None:
        return jsonify([]), 200
    logs = (WellnessLog.query
            .filter_by(user_id=uid)
            .order_by(WellnessLog.created_at.desc())
            .limit(30).all())
    return jsonify([fmt_log(l) for l in logs]), 200


# -- GET /api/wellness/logs/all - admin: all users' wellness logs --------------
@wellness_bp.route("/logs/all", methods=["GET"])
@jwt_required()
def all_wellness_logs():
    identity = str(get_jwt_identity())
    if not identity.startswith("admin_"):
        return jsonify({"msg": "Admin access only"}), 403
    logs = (WellnessLog.query
            .order_by(WellnessLog.created_at.desc())
            .limit(100).all())
    return jsonify([fmt_log(l, include_user=True) for l in logs]), 200


# -- GET /api/wellness/stats - summary stats for a user -----------------------
@wellness_bp.route("/stats", methods=["GET"])
@jwt_required()
def wellness_stats():
    uid = safe_uid()
    if uid is None:
        return jsonify({}), 200
    total     = WellnessLog.query.filter_by(user_id=uid).count()
    distress  = WellnessLog.query.filter_by(user_id=uid, sentiment="distress").count()
    positive  = WellnessLog.query.filter_by(user_id=uid, sentiment="positive").count()
    alerts    = WellnessLog.query.filter_by(user_id=uid, auto_alert=True).count()
    return jsonify({
        "total":    total,
        "distress": distress,
        "positive": positive,
        "neutral":  total - distress - positive,
        "alerts":   alerts,
    }), 200


def fmt_log(l, include_user=False):
    obj = {
        "id":           l.id,
        "status":       l.status,
        "sentiment":    l.sentiment,
        "raw_speech":   l.raw_speech or "",
        "keywords":     l.keywords   or "",
        "auto_alert":   l.auto_alert,
        "phone":        l.phone      or "",
        "created_at":   l.created_at.isoformat()   if l.created_at   else None,
        "completed_at": l.completed_at.isoformat() if l.completed_at else None,
    }
    if include_user:
        u = User.query.get(l.user_id) if l.user_id else None
        obj["user_id"]    = l.user_id
        obj["user_name"]  = u.name  if u else "Unknown"
        obj["user_phone"] = u.phone if u else ""
        obj["user_email"] = u.email if u else ""
    return obj