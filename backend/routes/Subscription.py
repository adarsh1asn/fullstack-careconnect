from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from extensions import db
from models import Subscription

sub_bp = Blueprint("subscription", __name__)

PLANS = {
    "free":    {"requests_per_month": 3,     "tasks_per_month": 5,     "carecoins_bonus": 0},
    "premium": {"requests_per_month": 15,    "tasks_per_month": 30,    "carecoins_bonus": 20},
    "gold":    {"requests_per_month": 999999,"tasks_per_month": 999999,"carecoins_bonus": 50},
}

def get_or_create_sub(uid):
    sub = Subscription.query.filter_by(user_id=uid).first()
    if not sub:
        sub = Subscription(user_id=uid, plan="free")
        db.session.add(sub)
        db.session.commit()
    return sub

@sub_bp.route("/my", methods=["GET"])
@jwt_required()
def my_subscription():
    uid  = int(get_jwt_identity())
    sub  = get_or_create_sub(uid)
    plan = sub.plan
    return jsonify({
        "plan":       plan,
        "label":      plan.capitalize(),
        "expires_at": sub.expires_at.isoformat() if sub.expires_at else None,
        "features":   PLANS.get(plan, PLANS["free"]),
    }), 200

@sub_bp.route("/upgrade", methods=["POST"])
@jwt_required()
def upgrade():
    uid  = int(get_jwt_identity())
    data = request.get_json() or {}
    plan = data.get("plan", "free")
    
    if plan not in PLANS:
        return jsonify({"msg": "Invalid plan. Must be free, premium, or gold"}), 400
    
    sub = get_or_create_sub(uid)
    sub.plan = plan
    
    if plan != "free":
        sub.expires_at = datetime.utcnow() + timedelta(days=30)
    else:
        sub.expires_at = None
        
    db.session.commit()
    
    return jsonify({
        "plan":       plan,
        "label":      plan.capitalize(),
        "expires_at": sub.expires_at.isoformat() if sub.expires_at else None,
        "features":   PLANS[plan],
    }), 200