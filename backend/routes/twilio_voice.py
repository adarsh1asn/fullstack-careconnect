"""
twilio_voice.py - Twilio Voice API + SpeechRecognition Integration
============================================================
Complete pipeline:
  1. Flask triggers outbound call via Twilio REST API
  2. Twilio calls user's phone and reads a wellness prompt
  3. Twilio records user's voice response (Gather/Record verb)
  4. Twilio sends recording URL to our /twilio/callback webhook
  5. We download recording ? SpeechRecognition (STT) ? NLP analysis
  6. Auto-create help request if distress detected

INSTALL:
  pip install twilio SpeechRecognition pydub requests --break-system-packages

ENV VARIABLES (.env):
  TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
  PUBLIC_BASE_URL=https://your-domain.com   (or ngrok URL for local dev)
"""

from flask import Blueprint, request, jsonify, url_for
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, WellnessLog, HelpRequest, Notification
import os, re, json, requests, tempfile, traceback

twilio_bp = Blueprint("twilio", __name__)

# -- Config from environment ---------------------------------------------------
TWILIO_ACCOUNT_SID  = os.environ.get("TWILIO_ACCOUNT_SID",  "")
TWILIO_AUTH_TOKEN   = os.environ.get("TWILIO_AUTH_TOKEN",   "")
TWILIO_PHONE_NUMBER = os.environ.get("TWILIO_PHONE_NUMBER", "")
PUBLIC_BASE_URL     = os.environ.get("PUBLIC_BASE_URL",      "http://localhost:5000")

# -- NLP keyword map -----------------------------------------------------------
DISTRESS_KEYWORDS = {
    "critical": ["help", "emergency", "can't breathe", "chest pain",
                 "fallen", "unconscious", "dying", "heart attack"],
    "high":     ["pain", "dizzy", "hurt", "sick", "faint",
                 "nausea", "fever", "bleeding", "vomiting"],
    "medium":   ["tired", "weak", "lonely", "sad", "worried",
                 "confused", "forgot", "depressed", "anxious"],
    "low":      ["not feeling well", "under the weather", "headache", "a bit off"],
}
POSITIVE_KEYWORDS = ["fine", "good", "great", "okay", "well",
                     "happy", "comfortable", "thank you", "feeling better"]
LEVELS = ["none", "low", "medium", "high", "critical"]


def analyse_transcript(text):
    """NLP: keyword detection + sentiment scoring."""
    text_lower = text.lower()
    detected   = []
    urgency    = "none"
    for level, keywords in DISTRESS_KEYWORDS.items():
        for kw in keywords:
            if re.search(r"\b" + re.escape(kw) + r"\b", text_lower):
                detected.append({"keyword": kw, "severity": level})
                if LEVELS.index(level) > LEVELS.index(urgency):
                    urgency = level
    positive_score = sum(1 for kw in POSITIVE_KEYWORDS if kw in text_lower)
    sentiment = ("positive" if positive_score >= 2 and urgency == "none"
                 else "negative" if urgency in ("critical", "high")
                 else "neutral")
    return {
        "urgency":    urgency,
        "detected":   detected,
        "sentiment":  sentiment,
        "auto_alert": urgency in ("critical", "high"),
    }


def speech_to_text(recording_url):
    """
    Download Twilio recording ? convert to WAV ? run SpeechRecognition.
    Returns transcript string or None on failure.
    """
    try:
        import speech_recognition as sr

        # Download MP3 from Twilio (authenticated)
        resp = requests.get(
            recording_url + ".mp3",
            auth=(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN),
            timeout=30,
        )
        if resp.status_code != 200:
            print("[ERROR] [STT] Failed to download recording:", resp.status_code)
            return None

        # Save to temp file
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
            f.write(resp.content)
            mp3_path = f.name

        # Convert MP3 ? WAV using pydub (needs ffmpeg)
        try:
            from pydub import AudioSegment
            wav_path = mp3_path.replace(".mp3", ".wav")
            AudioSegment.from_mp3(mp3_path).export(wav_path, format="wav")
            audio_path = wav_path
        except Exception:
            # If pydub not available, try WAV download directly
            resp2 = requests.get(
                recording_url + ".wav",
                auth=(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN),
                timeout=30,
            )
            if resp2.status_code == 200:
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f2:
                    f2.write(resp2.content)
                    audio_path = f2.name
            else:
                return None

        # Run Google SpeechRecognition (free, no API key needed)
        recognizer = sr.Recognizer()
        with sr.AudioFile(audio_path) as source:
            recognizer.adjust_for_ambient_noise(source, duration=0.3)
            audio_data = recognizer.record(source)

        transcript = recognizer.recognize_google(audio_data, language="en-IN")
        print("[OK] [STT] Transcript:", transcript)
        return transcript

    except Exception as ex:
        print("[ERROR] [STT] Error:", ex)
        return None


def save_call_result(user_id, transcript, analysis):
    """Persist WellnessLog + optional HelpRequest to DB."""
    call = WellnessLog(
        user_id    = user_id,
        phone      = "",           # phone not available in this context
        status     = "completed",
        raw_speech = transcript,
        sentiment  = analysis["sentiment"],
        keywords   = json.dumps(analysis["detected"]),
        auto_alert = analysis["auto_alert"],
    )
    db.session.add(call)
    db.session.flush()

    if analysis["auto_alert"]:
        user = User.query.get(user_id)
        req  = HelpRequest(
            user_id     = user_id,
            title       = "[ROBOT] AI Voice Alert: Distress detected in wellness call",
            category    = "Medical",
            urgency     = analysis["urgency"],
            description = "Twilio AI call detected keywords: {}. Transcript: {}".format(
                ", ".join([d["keyword"] for d in analysis["detected"]]),
                transcript[:300],
            ),
            status = "open",
        )
        db.session.add(req)
        db.session.flush()

        for v in User.query.filter_by(role="volunteer").all():
            db.session.add(Notification(
                user_id = v.id,
                type    = "app",
                message = (
                    "[ROBOT] AI Call Alert: {} is in distress! "
                    "Urgency: {}. Keywords: {}."
                ).format(
                    user.name if user else "A user",
                    analysis["urgency"],
                    ", ".join([d["keyword"] for d in analysis["detected"]]),
                ),
            ))
    db.session.commit()
    return call.id


# ??????????????????????????????????????????????????????????????????????????????
# TWILIO TWIML WEBHOOKS
# ??????????????????????????????????????????????????????????????????????????????

@twilio_bp.route("/twiml/greeting/<int:user_id>", methods=["POST", "GET"])
def twiml_greeting(user_id):
    """
    Twilio calls this URL when the outbound call is answered.
    Returns TwiML that speaks a greeting and records the user's response.
    """
    user = User.query.get(user_id)
    name = user.name.split()[0] if user else "there"

    callback_url = "{}/api/twilio/callback/{}".format(PUBLIC_BASE_URL, user_id)
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="en-IN">
    Hello {name}! This is CareConnect, your daily wellness check.
    How are you feeling today? Please speak after the beep.
    You can tell me if you have any pain, dizziness, or need any help.
  </Say>
  <Record
    action="{callback}"
    method="POST"
    maxLength="30"
    playBeep="true"
    trim="trim-silence"
    transcribe="false"
  />
  <Say voice="Polly.Aditi" language="en-IN">
    We did not receive a response. Please call us back if you need help.
    Stay safe, {name}. Goodbye!
  </Say>
</Response>""".format(name=name, callback=callback_url)

    return twiml, 200, {"Content-Type": "text/xml"}


@twilio_bp.route("/callback/<int:user_id>", methods=["POST"])
def twilio_callback(user_id):
    """
    Twilio sends recording details here after user speaks.
    We download the audio, run STT, then NLP analysis.
    """
    recording_url = request.form.get("RecordingUrl", "")
    call_status   = request.form.get("CallStatus", "")
    recording_sid = request.form.get("RecordingSid", "")

    print("[CALL] [Twilio Callback] user_id={} status={} recording={}".format(
        user_id, call_status, recording_sid))

    if not recording_url:
        print("[WARN] [Twilio Callback] No recording URL received")
        return "", 204

    transcript = speech_to_text(recording_url)

    if not transcript:
        transcript = "[Audio received but could not be transcribed]"
        analysis   = {"urgency": "none", "detected": [], "sentiment": "neutral", "auto_alert": False}
    else:
        analysis = analyse_transcript(transcript)

    try:
        call_id = save_call_result(user_id, transcript, analysis)
        print("[OK] [Twilio Callback] Saved call_id={} urgency={}".format(
            call_id, analysis["urgency"]))
    except Exception as ex:
        traceback.print_exc()

    # Respond with TwiML to hang up gracefully
    twiml = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="en-IN">
    Thank you for your response. Stay safe. Goodbye!
  </Say>
  <Hangup/>
</Response>"""
    return twiml, 200, {"Content-Type": "text/xml"}


# ??????????????????????????????????????????????????????????????????????????????
# REST ENDPOINTS
# ??????????????????????????????????????????????????????????????????????????????

@twilio_bp.route("/call/<int:user_id>", methods=["POST"])
@jwt_required()
def trigger_call(user_id):
    """
    Admin/system triggers an outbound Twilio call to a specific user.
    POST /api/twilio/call/<user_id>
    """
    if not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN:
        # Demo mode - simulate the call without Twilio
        return jsonify({
            "msg":     "Demo mode - Twilio not configured",
            "status":  "simulated",
            "note":    "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER in .env",
        }), 200

    user = User.query.get(user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404
    if not user.phone:
        return jsonify({"msg": "User has no phone number registered"}), 400

    try:
        from twilio.rest import Client
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

        greeting_url = "{}/api/twilio/twiml/greeting/{}".format(
            PUBLIC_BASE_URL, user_id)

        call = client.calls.create(
            to   = user.phone,
            from_= TWILIO_PHONE_NUMBER,
            url  = greeting_url,
        )
        print("[CALL] [Twilio] Call initiated SID={} to={}".format(call.sid, user.phone))
        return jsonify({
            "msg":      "Call initiated",
            "call_sid": call.sid,
            "to":       user.phone,
            "status":   call.status,
        }), 200

    except Exception as ex:
        traceback.print_exc()
        return jsonify({"msg": "Twilio error: " + str(ex)}), 500


@twilio_bp.route("/call-all", methods=["POST"])
@jwt_required()
def call_all_elderly():
    """
    Trigger wellness calls to ALL elderly/parent users.
    POST /api/twilio/call-all
    Used by APScheduler daily at 6 AM.
    """
    if not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN:
        return jsonify({
            "msg":    "Demo mode - Twilio not configured. Set credentials in .env",
            "status": "simulated",
        }), 200

    try:
        from twilio.rest import Client
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

        users   = User.query.filter(User.role.in_(["elderly", "parent"])).all()
        results = []

        for user in users:
            if not user.phone:
                results.append({"user": user.name, "status": "skipped - no phone"})
                continue
            try:
                greeting_url = "{}/api/twilio/twiml/greeting/{}".format(
                    PUBLIC_BASE_URL, user.id)
                call = client.calls.create(
                    to    = user.phone,
                    from_ = TWILIO_PHONE_NUMBER,
                    url   = greeting_url,
                )
                results.append({
                    "user":     user.name,
                    "phone":    user.phone,
                    "call_sid": call.sid,
                    "status":   call.status,
                })
            except Exception as ex:
                results.append({"user": user.name, "status": "error: " + str(ex)})

        return jsonify({"calls": results, "total": len(results)}), 200

    except Exception as ex:
        traceback.print_exc()
        return jsonify({"msg": "Error: " + str(ex)}), 500


@twilio_bp.route("/stt-test", methods=["POST"])
@jwt_required()
def stt_test():
    """
    Test Speech-to-Text pipeline with a recording URL.
    POST /api/twilio/stt-test
    Body: { "recording_url": "https://api.twilio.com/2010-04-01/Accounts/.../Recordings/..." }
    """
    data          = request.get_json() or {}
    recording_url = data.get("recording_url", "")
    uid           = int(get_jwt_identity())

    if not recording_url:
        return jsonify({"msg": "recording_url is required"}), 400

    transcript = speech_to_text(recording_url)
    if not transcript:
        return jsonify({"msg": "Could not transcribe audio",
                        "hint": "Check ffmpeg is installed and Twilio credentials are correct"}), 400

    analysis = analyse_transcript(transcript)
    call_id  = save_call_result(uid, transcript, analysis)

    return jsonify({
        "transcript": transcript,
        "analysis":   analysis,
        "call_id":    call_id,
    }), 200


@twilio_bp.route("/status", methods=["GET"])
@jwt_required()
def twilio_status():
    """Check if Twilio is configured correctly."""
    configured = bool(TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER)
    result = {
        "configured":   configured,
        "account_sid":  TWILIO_ACCOUNT_SID[:8]+"..." if TWILIO_ACCOUNT_SID else "NOT SET",
        "phone_number": TWILIO_PHONE_NUMBER or "NOT SET",
        "public_url":   PUBLIC_BASE_URL,
        "mode":         "live" if configured else "demo",
        "install_cmd":  "pip install twilio SpeechRecognition pydub requests",
        "env_vars_needed": [
            "TWILIO_ACCOUNT_SID",
            "TWILIO_AUTH_TOKEN",
            "TWILIO_PHONE_NUMBER",
            "PUBLIC_BASE_URL (ngrok URL for local dev)",
        ],
    }
    if configured:
        try:
            from twilio.rest import Client
            Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN).api.accounts(TWILIO_ACCOUNT_SID).fetch()
            result["connection"] = "[OK] Twilio connection successful"
        except Exception as ex:
            result["connection"] = "[ERROR] " + str(ex)
    return jsonify(result), 200