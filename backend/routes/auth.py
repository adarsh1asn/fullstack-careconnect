from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from extensions import db, bcrypt
from models import User, Volunteer, PasswordResetToken
from datetime import datetime, timedelta
import traceback
import secrets
import re

auth_bp = Blueprint("auth", __name__)


# -- Roles --------------------------------------------------------
VALID_ROLES = {"elderly", "parent", "volunteer", "admin"}


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    for field in ("name", "email", "password"):
        if not data.get(field):
            return jsonify({"msg": "'{}' is required".format(field)}), 400

    # --- Email format validation ---
    email = data["email"].strip().lower()
    email_regex = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
    if not re.match(email_regex, email):
        return jsonify({"msg": "Please enter a valid email address"}), 400

    role = data.get("role", "elderly")
    if role not in VALID_ROLES:
        return jsonify({"msg": "Invalid role"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"msg": "Email already registered"}), 409

    volunteer_doc_type = (data.get("document_type") or "").strip()
    volunteer_doc_number = (data.get("document_number") or "").strip()
    aadhaar_number = (data.get("aadhaar_number") or "").strip()
    pan_number = (data.get("pan_number") or "").strip()

    if role == "volunteer":
        if not volunteer_doc_type and aadhaar_number:
            volunteer_doc_type = "Aadhaar"
        if not volunteer_doc_type and pan_number:
            volunteer_doc_type = "PAN"
        if not volunteer_doc_type and not volunteer_doc_number and not aadhaar_number and not pan_number:
            return jsonify({"msg": "Volunteer identity proof is required"}), 400
        if not volunteer_doc_number:
            volunteer_doc_number = aadhaar_number or pan_number
        if not volunteer_doc_number:
            return jsonify({"msg": "Volunteer identity number is required"}), 400

    try:
        hashed_pw = bcrypt.generate_password_hash(data["password"]).decode("utf-8")

        user = User(
            name     = data["name"].strip(),
            email    = email,
            password = hashed_pw,
            role     = role,
            phone    = data.get("phone", ""),
            location = data.get("location", ""),
        )
        db.session.add(user)
        db.session.flush()

        if role == "volunteer":
            volunteer = Volunteer(
                user_id=user.id,
                document_type=volunteer_doc_type or "Aadhaar",
                document_number=volunteer_doc_number,
                aadhaar_number=aadhaar_number or (volunteer_doc_number if volunteer_doc_type.lower() == "aadhaar" else ""),
                pan_number=pan_number or (volunteer_doc_number if volunteer_doc_type.lower() == "pan" else ""),
                is_verified=False,
            )
            db.session.add(volunteer)

        db.session.commit()
        print("[OK] Registered:", email, "role:", role)

        return jsonify({"msg": "Registration successful! You can now log in."}), 201

    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Registration failed: " + str(ex)}), 500




@auth_bp.route("/login", methods=["POST"])
def login():
    try:
        data  = request.get_json() or {}
        email = (data.get("email") or "").strip().lower()
        pw    = (data.get("password") or "").strip()

        if not email or not pw:
            return jsonify({"msg": "Email and password are required"}), 400

        user = User.query.filter_by(email=email).first()

        if not user:
            return jsonify({"msg": "Invalid email or password"}), 401

        try:
            ok = bcrypt.check_password_hash(user.password, pw)
        except Exception as pw_err:
            print("[ERROR] bcrypt error:", pw_err)
            return jsonify({"msg": "Invalid email or password"}), 401

        if not ok:
            return jsonify({"msg": "Invalid email or password"}), 401

        token = create_access_token(identity=str(user.id))
        print("[OK] Login:", email, "id:", user.id, "role:", user.role)

        return jsonify({
            "token":    token,
            "id":       user.id,
            "name":     user.name,
            "email":    user.email,
            "role":     user.role,
            "phone":    user.phone    or "",
            "location": user.location or "",
        }), 200

    except Exception as ex:
        traceback.print_exc()
        return jsonify({"msg": "Server error: " + str(ex)}), 500


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    uid  = int(get_jwt_identity())
    user = User.query.get(uid)
    if not user:
        return jsonify({"msg": "User not found - please log in again"}), 401
    return jsonify({
        "id":       user.id,
        "name":     user.name,
        "email":    user.email,
        "role":     user.role,
        "phone":    user.phone    or "",
        "location": user.location or "",
    }), 200


# -- PUT /api/auth/profile - update name, phone, location --------------------
@auth_bp.route("/profile", methods=["PUT"])
@jwt_required()
def update_profile():
    """
    Update the logged-in user's name, phone, and location.
    Body: { name, phone, location }
    """
    try:
        uid  = int(get_jwt_identity())
        user = User.query.get(uid)
        if not user:
            return jsonify({"msg": "User not found"}), 404

        data = request.get_json() or {}

        if "name" in data and data["name"].strip():
            user.name = data["name"].strip()
        if "phone" in data:
            user.phone = data["phone"].strip()
        if "location" in data:
            user.location = data["location"].strip()

        db.session.commit()
        return jsonify({
            "msg":      "Profile updated successfully",
            "id":       user.id,
            "name":     user.name,
            "email":    user.email,
            "role":     user.role,
            "phone":    user.phone    or "",
            "location": user.location or "",
        }), 200

    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Update failed: " + str(ex)}), 500


# -- PUT /api/auth/change-password - change password --------------------------
@auth_bp.route("/change-password", methods=["PUT"])
@jwt_required()
def change_password():
    """
    Change password for the logged-in user.
    Body: { current_password, new_password }
    """
    try:
        uid  = int(get_jwt_identity())
        user = User.query.get(uid)
        if not user:
            return jsonify({"msg": "User not found"}), 404

        data = request.get_json() or {}
        current_pw = data.get("current_password", "")
        new_pw     = data.get("new_password", "")

        if not current_pw or not new_pw:
            return jsonify({"msg": "Both current and new password are required"}), 400
        if len(new_pw) < 6:
            return jsonify({"msg": "New password must be at least 6 characters"}), 400

        if not bcrypt.check_password_hash(user.password, current_pw):
            return jsonify({"msg": "Current password is incorrect"}), 401

        user.password = bcrypt.generate_password_hash(new_pw).decode("utf-8")
        db.session.commit()
        return jsonify({"msg": "Password changed successfully"}), 200

    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Error: " + str(ex)}), 500


# -- POST /api/auth/forgot-password - generate reset token --------------------
@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    """
    Generates a password reset token.
    In production: email the link. Here we return it directly for demo.
    Body: { email }
    """
    data  = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    if not email:
        return jsonify({"msg": "Email is required"}), 400

    user = User.query.filter_by(email=email).first()
    if user:
        # 1. Clean up old tokens for this user
        PasswordResetToken.query.filter_by(user_id=user.id).delete()

        # 2. Generate new token
        token = secrets.token_urlsafe(32)
        expires = datetime.utcnow() + timedelta(hours=1)
        
        new_reset = PasswordResetToken(
            user_id    = user.id,
            token      = token,
            expires_at = expires
        )
        db.session.add(new_reset)
        db.session.commit()

        print("[KEY] DB Reset token for {} : {}".format(email, token))
        
        return jsonify({
            "msg":   "If that email is registered, a reset link has been sent.",
            "token": token,   # In production, send via email only
        }), 200

    return jsonify({"msg": "If that email is registered, a reset link has been sent."}), 200


# -- POST /api/auth/reset-password - apply reset token ------------------------
@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    """
    Reset password using a token from /forgot-password.
    Body: { token, new_password }
    """
    data     = request.get_json() or {}
    token    = (data.get("token") or "").strip()
    new_pw   = (data.get("new_password") or "").strip()

    if not token or not new_pw:
        return jsonify({"msg": "Token and new password are required"}), 400
    if len(new_pw) < 6:
        return jsonify({"msg": "Password must be at least 6 characters"}), 400

    # Find token in DB and check expiry
    reset_entry = PasswordResetToken.query.filter_by(token=token).first()
    
    if not reset_entry or reset_entry.expires_at < datetime.utcnow():
        if reset_entry: db.session.delete(reset_entry); db.session.commit()
        return jsonify({"msg": "Invalid or expired reset token"}), 400

    user = User.query.get(reset_entry.user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404

    try:
        user.password = bcrypt.generate_password_hash(new_pw).decode("utf-8")
        # Delete the token after successful use
        db.session.delete(reset_entry)
        db.session.commit()
        return jsonify({"msg": "Password reset successfully. Please log in."}), 200
    except Exception as ex:
        db.session.rollback()
        return jsonify({"msg": "Error: " + str(ex)}), 500


# -- DELETE /api/auth/account - delete own account ----------------------------
@auth_bp.route("/account", methods=["DELETE"])
@jwt_required()
def delete_account():
    """
    Permanently delete the logged-in user's account and all related data.
    Body: { password }  (confirmation)
    """
    try:
        uid  = int(get_jwt_identity())
        user = User.query.get(uid)
        if not user:
            return jsonify({"msg": "User not found"}), 404

        data = request.get_json() or {}
        pw   = data.get("password", "")
        if not pw or not bcrypt.check_password_hash(user.password, pw):
            return jsonify({"msg": "Incorrect password. Account not deleted."}), 401

        db.session.delete(user)
        db.session.commit()
        return jsonify({"msg": "Account deleted successfully."}), 200

    except Exception as ex:
        db.session.rollback()
        traceback.print_exc()
        return jsonify({"msg": "Delete failed: " + str(ex)}), 500

@auth_bp.route("/link-elderly", methods=["POST"])
@jwt_required()
def link_elderly():
    uid = int(get_jwt_identity())
    data = request.get_json()
    elder_email = data.get("email")
    
    parent = User.query.get(uid)
    if parent.role != "parent":
        return jsonify({"msg": "Only users with 'parent' role can link accounts"}), 403
        
    elder = User.query.filter_by(email=(elder_email or "").strip().lower(), role="elderly").first()
    if not elder:
        return jsonify({"msg": "Elderly user with this email not found"}), 404
        
    parent.linked_elderly_id = elder.id
    db.session.commit()
    return jsonify({"msg": "Successfully linked to {}".format(elder.name)}), 200

@auth_bp.route("/linked-user", methods=["GET"])
@jwt_required()
def get_linked_user():
    uid = int(get_jwt_identity())
    parent = User.query.get(uid)
    if not parent or not parent.linked_elderly_id:
        return jsonify({"user": None}), 200
        
    elder = User.query.get(parent.linked_elderly_id)
    if not elder:
        return jsonify({"user": None}), 200
        
    return jsonify({
        "user": {
            "id": elder.id,
            "name": elder.name,
            "email": elder.email,
            "location": elder.location
        }
    }), 200