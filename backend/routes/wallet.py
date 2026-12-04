from flask import Blueprint

wallet_bp = Blueprint("wallet", __name__)

@wallet_bp.route("/")
def index():
    return {"message": "Wallet API"}