from flask import Blueprint

ai_bp = Blueprint("ai_voice", __name__)

@ai_bp.route("/")
def index():
    return {"message": "AI Voice API"}