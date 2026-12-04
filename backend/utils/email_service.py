import smtplib
import os
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)


def send_email(to: str, subject: str, body: str, html: str = None) -> bool:
    sender   = os.getenv("EMAIL_USER", "").strip()
    password = os.getenv("EMAIL_PASS", "").strip()

    if not sender or not password or sender == "your_gmail@gmail.com":
        print("[EMAIL] WARNING: EMAIL_USER / EMAIL_PASS not configured in .env -- skipping send.")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = f"CareConnect <{sender}>"
    msg["To"]      = to

    msg.attach(MIMEText(body, "plain"))
    if html:
        msg.attach(MIMEText(html, "html"))

    try:
        print("[EMAIL] Connecting to smtp.gmail.com:587 -> sending to " + to + " ...")
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(sender, password)
            server.sendmail(sender, to, msg.as_string())
        print("[EMAIL] OK - Sent to " + to + " | subject: " + subject)
        return True
    except smtplib.SMTPAuthenticationError:
        print("[EMAIL] ERROR: SMTP Authentication failed -- check EMAIL_USER and EMAIL_PASS in .env")
        print("[EMAIL]   Make sure you use a Gmail App Password, NOT your normal Gmail password.")
        print("[EMAIL]   Generate one at: https://myaccount.google.com/apppasswords")
        return False
    except Exception as e:
        print("[EMAIL] ERROR: Failed to send to " + to + ": " + type(e).__name__ + ": " + str(e))
        return False


def send_verification_email(to: str, name: str, token: str) -> bool:
    """
    Send an account email-verification link.

    The link points to the React frontend /verify-email?token=<token>.
    FRONTEND_URL is read from the environment (defaults to http://localhost:3000).
    """
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
    verify_link  = f"{frontend_url}/verify-email?token={token}"

    subject = "✅ Verify Your CareConnect Email"

    plain = (
        f"Hi {name},\n\n"
        f"Thank you for registering with CareConnect!\n\n"
        f"Please verify your email address by clicking the link below:\n"
        f"{verify_link}\n\n"
        f"This link expires in 24 hours.\n\n"
        f"If you did not create this account, please ignore this email.\n\n"
        f"— The CareConnect Team"
    )

    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:20px;">
      <div style="max-width:520px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.1);">
        <div style="background:linear-gradient(135deg,#6c63ff,#48cae4);padding:32px 24px;text-align:center;">
          <span style="font-size:40px;">🤝</span>
          <h1 style="color:#fff;margin:8px 0 0;font-size:22px;letter-spacing:1px;">CareConnect</h1>
        </div>
        <div style="padding:32px 24px;">
          <h2 style="color:#333;margin-top:0;">Hi {name}, welcome aboard! 👋</h2>
          <p style="color:#555;line-height:1.6;">
            Thanks for creating your CareConnect account. Please confirm your email
            address by clicking the button below — your account will be activated instantly.
          </p>
          <div style="text-align:center;margin:32px 0;">
            <a href="{verify_link}"
               style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#6c63ff,#48cae4);
                      color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;font-size:16px;">
              ✅ Verify My Email
            </a>
          </div>
          <p style="color:#888;font-size:13px;line-height:1.5;">
            Or copy and paste this URL into your browser:<br>
            <a href="{verify_link}" style="color:#6c63ff;word-break:break-all;">{verify_link}</a>
          </p>
          <p style="color:#aaa;font-size:12px;margin-top:24px;">
            This link expires in <strong>24 hours</strong>. If you didn't register with CareConnect, you can safely ignore this email.
          </p>
        </div>
        <div style="background:#f9f9f9;padding:16px 24px;text-align:center;">
          <p style="color:#bbb;font-size:11px;margin:0;">© 2025 CareConnect · All rights reserved</p>
        </div>
      </div>
    </body>
    </html>
    """

    return send_email(to, subject, plain, html)


def send_registration_welcome_email(to: str, name: str, role: str) -> bool:
    """
    Send a 'Welcome to CareConnect' confirmation email right after registration.
    """
    role_labels = {
        "elderly":   "User (Elderly)",
        "parent":    "Parent / Family Member",
        "volunteer": "Volunteer",
        "admin":     "Administrator",
    }
    role_display = role_labels.get(role, role.capitalize())

    subject = "Welcome to CareConnect!"

    plain = (
        "Hi " + name + ",\n\n"
        "You have successfully registered to CareConnect!\n\n"
        "Account details:\n"
        "  Name : " + name + "\n"
        "  Email: " + to + "\n"
        "  Role : " + role_display + "\n\n"
        "Please verify your email using the link we sent you to activate your account.\n\n"
        "If you have any questions, reply to this email and we will be happy to help.\n\n"
        "Warm regards,\n"
        "The CareConnect Team"
    )

    html = """
    <!DOCTYPE html>
    <html>
    <body style="font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:20px;">
      <div style="max-width:520px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.1);">
        <div style="background:linear-gradient(135deg,#6c63ff,#48cae4);padding:32px 24px;text-align:center;">
          <span style="font-size:48px;">&#129309;</span>
          <h1 style="color:#fff;margin:10px 0 0;font-size:24px;letter-spacing:1px;">CareConnect</h1>
          <p style="color:rgba(255,255,255,0.85);margin:6px 0 0;font-size:14px;">Connecting Care, Building Community</p>
        </div>
        <div style="padding:32px 24px;">
          <h2 style="color:#333;margin-top:0;font-size:20px;">Welcome aboard, """ + name + """! &#127881;</h2>
          <p style="color:#555;line-height:1.7;font-size:15px;">
            You have successfully registered to <strong>CareConnect</strong>.
            We are thrilled to have you as part of our community.
          </p>
          <div style="background:#f8f7ff;border:1px solid #e0deff;border-radius:10px;padding:18px 20px;margin:20px 0;">
            <p style="margin:0 0 8px;font-size:13px;color:#888;text-transform:uppercase;letter-spacing:0.5px;">Your Account Details</p>
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <tr><td style="padding:5px 0;color:#777;width:70px;">Name</td><td style="padding:5px 0;color:#333;font-weight:600;">""" + name + """</td></tr>
              <tr><td style="padding:5px 0;color:#777;">Email</td><td style="padding:5px 0;color:#333;font-weight:600;">""" + to + """</td></tr>
              <tr><td style="padding:5px 0;color:#777;">Role</td><td style="padding:5px 0;color:#6c63ff;font-weight:700;">""" + role_display + """</td></tr>
            </table>
          </div>
          <p style="color:#555;line-height:1.7;font-size:14px;">
            <strong>Next step:</strong> Check your inbox for a separate verification email and click the link to activate your account.
          </p>
          <div style="text-align:center;margin:28px 0 16px;">
            <p style="color:#aaa;font-size:13px;margin:0;">Need help? Just reply to this email.</p>
          </div>
        </div>
        <div style="background:#f9f9f9;padding:16px 24px;text-align:center;border-top:1px solid #eee;">
          <p style="color:#bbb;font-size:11px;margin:0;">&#169; 2025 CareConnect &middot; All rights reserved</p>
        </div>
      </div>
    </body>
    </html>
    """

    return send_email(to, subject, plain, html)