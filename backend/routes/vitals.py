from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import HealthVital, User, HelpRequest, Notification, WellnessLog
from datetime import datetime, timedelta

vitals_bp = Blueprint("vitals", __name__)

def safe_uid():
    identity = str(get_jwt_identity())
    if identity.startswith("admin_"):
        return None
    try:
        return int(identity)
    except Exception:
        return None

@vitals_bp.route("/log", methods=["POST"])
@jwt_required()
def log_vitals():
    uid = safe_uid()
    if uid is None:
        return jsonify({"msg": "Admins cannot log vitals"}), 403

    data = request.get_json() or {}
    
    hr   = data.get("heart_rate")
    sys  = data.get("bp_systolic")
    dia  = data.get("bp_diastolic")
    mood = data.get("mood")
    act  = data.get("activity", "low")
    note = data.get("notes", "")

    if any(v is None for v in [hr, sys, dia, mood]):
        return jsonify({"msg": "All vital fields are required"}), 400

    new_vital = HealthVital(
        user_id      = uid,
        heart_rate   = hr,
        bp_systolic  = sys,
        bp_diastolic = dia,
        mood         = mood,
        activity     = act,
        notes        = note
    )
    db.session.add(new_vital)
    
    alerts = []
    
    # Check for High Blood Pressure (Crisis)
    if sys >= 180 or dia >= 110:
        alert_msg = "[ALERT] Critical BP Alert: {}/{}. Auto-creating urgent medical request.".format(sys, dia)
        alerts.append(alert_msg)
        
        # Create an auto-request
        req = HelpRequest(
            user_id     = uid,
            title       = "[ALERT] EMERGENCY: Critical Blood Pressure Detected",
            category    = "Medical",
            urgency     = "critical",
            description = "Automated health alert: User logged critical blood pressure ({} / {} mmHg). "
                          "Immediate assistance may be required.".format(sys, dia),
            status      = "open"
        )
        db.session.add(req)
        
        # Notify user
        db.session.add(Notification(
            user_id = uid,
            type    = "app",
            message = "[WARN] Your Blood Pressure ({} / {}) is in the hypertensive crisis range. "
                      "We have automatically created an urgent medical request for you.".format(sys, dia)
        ))

    # Check for sustained low mood (3 days < 4)
    three_days_ago = datetime.utcnow() - timedelta(days=3)
    recent_vitals = HealthVital.query.filter(
        HealthVital.user_id == uid,
        HealthVital.created_at >= three_days_ago
    ).order_by(HealthVital.created_at.desc()).all()
    
    if len(recent_vitals) >= 3:
        # Check if last 3 logs are all < 4
        # (Assuming logs are frequent; simpler version: check avg mood of last 3)
        last_3_moods = [v.mood for v in recent_vitals[:3]]
        if all(m < 4 for m in last_3_moods):
            alerts.append("Mood has been low for 3 days. Scheduling AI Wellness call.")
            # Mark user for a wellness call or initiate one if twilio is configured
            # Here we just log a pending wellness check that the scheduler would pick up
            db.session.add(WellnessLog(
                user_id = uid,
                status  = "pending",
                sentiment = "distress",
                raw_speech = "User mood consistently low (<4)",
                auto_alert = True
            ))

    db.session.commit()
    
    return jsonify({
        "msg": "Vitals logged successfully",
        "alerts": alerts,
        "id": new_vital.id
    }), 201

@vitals_bp.route("/history", methods=["GET"])
@jwt_required()
def get_history():
    uid = safe_uid()
    if uid is None:
        return jsonify([]), 200
        
    vitals = HealthVital.query.filter_by(user_id=uid).order_by(HealthVital.created_at.desc()).limit(30).all()
    
    result = []
    for v in vitals:
        result.append({
            "id": v.id,
            "heart_rate": v.heart_rate,
            "bp_systolic": v.bp_systolic,
            "bp_diastolic": v.bp_diastolic,
            "mood": v.mood,
            "activity": v.activity,
            "notes": v.notes,
            "created_at": v.created_at.isoformat()
        })
    return jsonify(result), 200

@vitals_bp.route("/stats", methods=["GET"])
@jwt_required()
def get_stats():
    uid = safe_uid()
    if uid is None:
        return jsonify([]), 200
        
    # Get last 14 individual logs instead of daily averages for more granular trends
    vitals = HealthVital.query.filter_by(user_id=uid).order_by(HealthVital.created_at.asc()).limit(14).all()
    
    chart_data = []
    for v in vitals:
        chart_data.append({
            "date": v.created_at.strftime("%H:%M"), # Show time since it's likely same day
            "avg_hr": v.heart_rate,
            "avg_sys": v.bp_systolic,
            "avg_dia": v.bp_diastolic,
            "avg_mood": v.mood
        })
        
    return jsonify(chart_data), 200

@vitals_bp.route("/history/<int:target_uid>", methods=["GET"])
@jwt_required()
def get_history_for_user(target_uid):
    uid = int(get_jwt_identity())
    requester = User.query.get(uid)
    
    # Check if requester is the parent of target
    target_user = User.query.get(target_uid)
    if not target_user:
        return jsonify({"msg": "Target user not found"}), 404
        
    is_allowed = False
    if requester.role == "admin":
        is_allowed = True
    elif requester.role == "parent" and requester.linked_elderly_id == target_uid:
        is_allowed = True
        
    if not is_allowed:
        return jsonify({"msg": "Unauthorized access to these vitals"}), 403
        
    vitals = HealthVital.query.filter_by(user_id=target_uid).order_by(HealthVital.created_at.desc()).limit(30).all()
    
    result = []
    for v in vitals:
        result.append({
            "id": v.id,
            "heart_rate": v.heart_rate,
            "bp_systolic": v.bp_systolic,
            "bp_diastolic": v.bp_diastolic,
            "mood": v.mood,
            "activity": v.activity,
            "notes": v.notes,
            "created_at": v.created_at.isoformat()
        })
    return jsonify(result), 200
