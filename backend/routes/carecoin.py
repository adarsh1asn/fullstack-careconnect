# backend/routes/carecoin.py
# -----------------------------------------------------------------------------
# CareCoin (Time Banking) Economy
# Synopsis: "A blockchain-inspired Time Banking system where 1 hour of service
# equals 1 CareCoin, incentivizing long-term community engagement."
#
# Routes:
#   GET  /api/carecoins/balance       - current wallet balance
#   GET  /api/carecoins/history       - transaction ledger
#   POST /api/carecoins/redeem        - redeem coins for rewards
#   GET  /api/carecoins/leaderboard   - top volunteers by carecoins
#   GET  /api/carecoins/rewards       - available reward options
# -----------------------------------------------------------------------------

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import Volunteer, User, CareCoinTransaction
from datetime import datetime

carecoin_bp = Blueprint("carecoin", __name__)

# -- Reward catalog -------------------------------------------------------------
REWARDS = [
    {
        "id":          "plan_upgrade_1mo",
        "title":       "1-Month Premium Upgrade",
        "description": "Unlock all 6 service categories and priority matching for 1 month",
        "cost":        50,
        "icon":        "🌟",
        "category":    "Subscription",
    },
    {
        "id":          "grocery_voucher",
        "title":       "₹100 Grocery Voucher",
        "description": "Redeem for a ₹100 discount voucher at partner grocery stores",
        "cost":        30,
        "icon":        "🛒",
        "category":    "Voucher",
    },
    {
        "id":          "medical_voucher",
        "title":       "₹200 Medical Care Voucher",
        "description": "Redeem for a ₹200 discount on eligible partner pharmacy purchases",
        "cost":        45,
        "icon":        "🩺",
        "category":    "Healthcare",
    },
    {
        "id":          "transport_voucher",
        "title":       "₹100 Transport Voucher",
        "description": "Redeem for a ₹100 discount on eligible local rides",
        "cost":        25,
        "icon":        "🚕",
        "category":    "Transport",
    },
    {
        "id":          "care_package",
        "title":       "Community Care Package",
        "description": "Claim an essentials package through CareConnect community partners",
        "cost":        75,
        "icon":        "🎁",
        "category":    "Community",
    },
    {
        "id":          "priority_request",
        "title":       "Priority Request Token",
        "description": "Your next help request gets bumped to the top of the volunteer queue",
        "cost":        15,
        "icon":        "⚡",
        "category":    "Service",
    },
    {
        "id":          "wellness_check",
        "title":       "AI Wellness Check Session",
        "description": "One free AI-powered voice wellness check call",
        "cost":        10,
        "icon":        "🤖",
        "category":    "AI Feature",
    },
    {
        "id":          "donate_community",
        "title":       "Donate to Community Fund",
        "description": "Donate your CareCoins to help fund services for elderly users",
        "cost":        5,
        "icon":        "❤️",
        "category":    "Donation",
    },
]


def safe_uid():
    identity = str(get_jwt_identity())
    if identity.startswith("admin_"):
        return None
    try:
        return int(identity)
    except Exception:
        return None


def get_balance(uid):
    v = Volunteer.query.filter_by(user_id=uid).first()
    return v.carecoins if v else 0


# -- GET /api/carecoins/balance -------------------------------------------------
@carecoin_bp.route("/balance", methods=["GET"])
@jwt_required()
def balance():
    uid = safe_uid()
    if uid is None:
        return jsonify({"balance": 0}), 200
    v = Volunteer.query.filter_by(user_id=uid).first()
    return jsonify({
        "balance":          v.carecoins       if v else 0,
        "completed_tasks":  v.completed_tasks if v else 0,
        "rating":           round(v.rating or 0, 1) if v else 0,
    }), 200


# -- GET /api/carecoins/history -------------------------------------------------
@carecoin_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    uid = safe_uid()
    if uid is None:
        return jsonify([]), 200
    txns = (CareCoinTransaction.query
            .filter_by(user_id=uid)
            .order_by(CareCoinTransaction.created_at.desc())
            .limit(50).all())
    return jsonify([{
        "id":          t.id,
        "type":        t.type,       # "earn" | "redeem" | "bonus"
        "amount":      t.amount,
        "description": t.description or "",
        "balance_after": t.balance_after,
        "created_at":  t.created_at.isoformat() if t.created_at else None,
    } for t in txns]), 200


# -- POST /api/carecoins/redeem -------------------------------------------------
@carecoin_bp.route("/redeem", methods=["POST"])
@jwt_required()
def redeem():
    uid = safe_uid()
    if uid is None:
        return jsonify({"msg": "Admins cannot redeem CareCoins"}), 403

    data      = request.get_json() or {}
    reward_id = data.get("reward_id")

    reward = next((r for r in REWARDS if r["id"] == reward_id), None)
    if not reward:
        return jsonify({"msg": "Invalid reward ID"}), 400

    v = Volunteer.query.filter_by(user_id=uid).first()
    if not v:
        return jsonify({"msg": "Only volunteers can redeem CareCoins"}), 403

    current_balance = v.carecoins or 0
    if current_balance < reward["cost"]:
        return jsonify({
            "msg":     "Insufficient CareCoins. You need {} but have {}.".format(
                       reward["cost"], current_balance),
            "balance": current_balance,
            "needed":  reward["cost"],
        }), 400

    # Deduct coins and log transaction
    v.carecoins = current_balance - reward["cost"]
    new_balance = v.carecoins

    txn = CareCoinTransaction(
        user_id      = uid,
        type         = "redeem",
        amount       = -reward["cost"],
        description  = "Redeemed: {}".format(reward["title"]),
        balance_after= new_balance,
    )
    db.session.add(txn)
    db.session.commit()

    return jsonify({
        "msg":          "[OK] Redeemed '{}' successfully!".format(reward["title"]),
        "reward":       reward,
        "coins_spent":  reward["cost"],
        "new_balance":  new_balance,
    }), 200


# -- GET /api/carecoins/leaderboard --------------------------------------------
@carecoin_bp.route("/leaderboard", methods=["GET"])
@jwt_required()
def leaderboard():
    top = (Volunteer.query
           .filter(Volunteer.carecoins > 0)
           .order_by(Volunteer.carecoins.desc())
           .limit(10).all())
    result = []
    for rank, v in enumerate(top, 1):
        u = User.query.get(v.user_id)
        result.append({
            "rank":            rank,
            "name":            u.name if u else "Unknown",
            "carecoins":       v.carecoins,
            "completed_tasks": v.completed_tasks or 0,
            "rating":          round(v.rating or 0, 1),
        })
    return jsonify(result), 200


# -- GET /api/carecoins/rewards -------------------------------------------------
@carecoin_bp.route("/rewards", methods=["GET"])
@jwt_required()
def get_rewards():
    return jsonify(REWARDS), 200