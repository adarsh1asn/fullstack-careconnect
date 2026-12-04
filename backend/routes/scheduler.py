"""
scheduler.py - APScheduler: daily 6 AM wellness calls
Uses real Twilio if credentials are set, else simulates locally.
"""
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import atexit, json, re, os

DISTRESS_KEYWORDS = {
    "critical": ["help", "emergency", "chest pain", "fallen", "unconscious", "dying"],
    "high":     ["pain", "dizzy", "hurt", "sick", "faint", "nausea", "fever", "bleeding"],
    "medium":   ["tired", "weak", "lonely", "sad", "worried", "confused"],
    "low":      ["not feeling well", "headache", "under the weather"],
}
LEVELS = ["none", "low", "medium", "high", "critical"]

def analyse_text(text):
    text_lower = text.lower()
    urgency, detected = "none", []
    for level, keywords in DISTRESS_KEYWORDS.items():
        for kw in keywords:
            if re.search(r"\b" + re.escape(kw) + r"\b", text_lower):
                detected.append({"keyword": kw, "severity": level})
                if LEVELS.index(level) > LEVELS.index(urgency):
                    urgency = level
    return urgency, detected


def run_daily_wellness_calls(app):
    """
    Runs at 6 AM daily.
    If Twilio is configured ? triggers real outbound calls via /api/twilio/call-all.
    Otherwise ? simulates calls locally with demo transcripts.
    """
    with app.app_context():
        from extensions import db
        from models import User, WellnessLog, HelpRequest, Notification

        TWILIO_SID   = os.environ.get("TWILIO_ACCOUNT_SID",  "")
        TWILIO_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN",   "")
        TWILIO_FROM  = os.environ.get("TWILIO_PHONE_NUMBER", "")
        PUBLIC_URL   = os.environ.get("PUBLIC_BASE_URL",      "http://localhost:5000")

        users = User.query.filter(User.role.in_(["elderly","parent"])).all()
        print("[ROBOT] [Scheduler] Daily wellness run - {} users".format(len(users)))

        if TWILIO_SID and TWILIO_TOKEN and TWILIO_FROM:
            # -- REAL TWILIO MODE -----------------------------------------------
            print("[CALL] [Scheduler] Twilio mode - triggering outbound calls")
            try:
                from twilio.rest import Client
                client = Client(TWILIO_SID, TWILIO_TOKEN)
                for user in users:
                    if not user.phone:
                        print("   [WARN] {} has no phone - skipped".format(user.name))
                        continue
                    try:
                        greeting_url = "{}/api/twilio/twiml/greeting/{}".format(
                            PUBLIC_URL, user.id)
                        call = client.calls.create(
                            to    = user.phone,
                            from_ = TWILIO_FROM,
                            url   = greeting_url,
                        )
                        print("   [CALL] Called {} ({}) - SID {}".format(
                            user.name, user.phone, call.sid))
                    except Exception as ex:
                        print("   [ERROR] Call failed for {}: {}".format(user.name, ex))
                db.session.commit()
            except Exception as ex:
                print("[ERROR] [Scheduler] Twilio error:", ex)

        else:
            # -- DEMO / SIMULATION MODE -----------------------------------------
            print("[FIX] [Scheduler] Demo mode - simulating calls (Twilio not configured)")
            demo_transcripts = [
                "I'm doing fine today, feeling well and comfortable.",
                "I'm feeling a bit tired and dizzy this morning.",
                "Everything is okay, thank you for calling.",
            ]
            import random
            try:
                for i, user in enumerate(users):
                    transcript = demo_transcripts[i % len(demo_transcripts)]
                    urgency, detected = analyse_text(transcript)
                    call = WellnessLog(
                        user_id    = user.id,
                        phone      = user.phone or "",
                        status     = "completed",
                        raw_speech = transcript,
                        sentiment  = "positive" if urgency=="none" else "neutral",
                        keywords   = json.dumps(detected),
                        auto_alert = urgency in ("critical","high"),
                    )
                    db.session.add(call)
                    if urgency in ("critical","high"):
                        req = HelpRequest(
                            user_id     = user.id,
                            title       = "[ROBOT] AI Alert: Distress during scheduled wellness call",
                            category    = "Medical",
                            urgency     = urgency,
                            description = "Keywords: " + ", ".join([d["keyword"] for d in detected]),
                            status      = "open",
                        )
                        db.session.add(req)
                        db.session.flush()
                        for v in User.query.filter_by(role="volunteer").all():
                            db.session.add(Notification(
                                user_id = v.id,
                                type    = "app",
                                message = "[ROBOT] AI call: {} may need help. Urgency: {}".format(
                                    user.name, urgency)
                            ))
                db.session.commit()
                print("[OK] [Scheduler] Simulated calls logged for {} users".format(len(users)))
            except Exception as ex:
                db.session.rollback()
                print("[ERROR] [Scheduler] Error:", ex)


def init_scheduler(app):
    scheduler = BackgroundScheduler(timezone="Asia/Kolkata")
    scheduler.add_job(
        func             = lambda: run_daily_wellness_calls(app),
        trigger          = CronTrigger(hour=6, minute=0),
        id               = "daily_wellness_calls",
        replace_existing = True,
    )
    scheduler.start()
    atexit.register(lambda: scheduler.shutdown())
    print("[OK] APScheduler started - wellness calls at 6:00 AM IST")
    print("   Twilio configured:", bool(os.environ.get("TWILIO_ACCOUNT_SID")))
    return scheduler