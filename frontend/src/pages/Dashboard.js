/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState, useContext, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api.js";
import { AuthContext } from "../context/AuthContext.js";
import { io } from "socket.io-client";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/Dashboard.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});


var e = React.createElement;

var SERVICES = [
  { cat: "WellnessCheck", img: "https://cdn-icons-png.flaticon.com/512/3062/3062634.png", label: "AI Wellness Check", desc: "AI voice check-ins for your wellbeing.", link: "/wellnesscheck" },
  { cat: "Grocery", img: "https://cdn-icons-png.flaticon.com/512/2553/2553651.png", label: "Grocery Help", desc: "Fresh groceries delivered to your door." },
  { cat: "Medical", img: "https://cdn-icons-png.flaticon.com/512/2382/2382461.png", label: "Medical Help", desc: "Medicines and medical assistance." },
  { cat: "Tutoring", img: "https://cdn-icons-png.flaticon.com/512/3976/3976625.png", label: "Tutoring", desc: "Study support from skilled volunteers." },
  { cat: "Transport", img: "https://cdn-icons-png.flaticon.com/512/3774/3774278.png", label: "Transport", desc: "Safe rides and transportation help." },
  { cat: "Companion", img: "https://cdn-icons-png.flaticon.com/512/4128/4128349.png", label: "Companion", desc: "A friendly volunteer to keep you company and assist you." },
  { cat: "Other", img: "https://cdn-icons-png.flaticon.com/512/1156/1156949.png", label: "Other Help", desc: "Any other community help." }
];

var PLAN_COLOR = { free: "#64748b", premium: "#1a56db", gold: "#d97706" };
var PLAN_EMOJI = { free: "🆓", premium: "⭐", gold: "🏆" };
var SC = { "open": "#f59e0b", "in-progress": "#3b82f6", "delivered": "#8b5cf6", "completed": "#22c55e" };

/* ── Avatar ── */
function AvatarCircle(props) {
  var nm = props.name || "?";
  var COLS = ["#2563eb", "#7c3aed", "#059669", "#dc2626", "#d97706", "#0891b2"];
  var bg = COLS[nm.charCodeAt(0) % COLS.length];
  var ini = nm.trim().split(" ").slice(0, 2).map(function (w) { return (w[0] || "").toUpperCase(); }).join("") || "?";
  var sz = props.size || 38;
  return e("div", {
    style: {
      width: sz, height: sz, borderRadius: "50%", background: bg, color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: Math.round(sz * .38), fontWeight: 700, flexShrink: 0, userSelect: "none"
    }
  }, ini);
}

/* ── SOS Button ── */
function SOSButton() {
  var s1 = useState(false); var sending = s1[0]; var setSending = s1[1];
  var s2 = useState(false); var pulse = s2[0]; var setPulse = s2[1];
  useEffect(function () {
    var iv = setInterval(function () { setPulse(function (p) { return !p; }); }, 1000);
    return function () { clearInterval(iv); };
  }, []);
  function sendSOS() {
    if (!navigator.geolocation) { alert("Geolocation not supported."); return; }
    if (!window.confirm("🚨 Send Emergency SOS?\n\nVolunteers will see your EXACT current location on Google Maps.")) return;
    setSending(true);
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        API.post("/sos/trigger", {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          message: "Emergency! I need help immediately!"
        })
          .then(function () { alert("🚨 SOS Sent! Volunteers are being notified with your location."); })
          .catch(function () { alert("Error sending SOS. Please try again."); })
          .finally(function () { setSending(false); });
      },
      function (err) {
        setSending(false);
        alert("Could not get your location.\nError: " + (err.message || "Permission denied") + "\n\nPlease enable location access.");
      },
      { timeout: 15000, enableHighAccuracy: true, maximumAge: 0 }
    );
  }
  return e("div", { className: "sos-wrapper" },
    e("div", { className: "sos-pulse-ring" + (pulse ? " sos-pulse-active" : "") }),
    e("button", { className: "sos-float-btn", onClick: sendSOS, disabled: sending, title: "Send Emergency SOS" },
      sending
        ? e("span", { style: { fontSize: 20 } }, "⏳")
        : e("span", null,
          e("span", { className: "sos-icon" }, "🚨"),
          e("span", { className: "sos-label" }, "SOS")
        )
    )
  );
}

/* ── Request Modal ── */
function RequestModal(props) {
  var CATS = ["Grocery", "Medical", "Tutoring", "Transport", "Companion", "Other"];
  var DESC = {
    Grocery: "🛒 Grocery delivery — milk, vegetables, daily essentials.",
    Medical: "💊 Medicine pickup and medical appointment help.",
    Tutoring: "📚 Study help, homework support, tutoring sessions.",
    Transport: "🚗 Safe rides and transportation assistance.",
    Companion: "🤗 A friendly volunteer to keep you company and assist you.",
    Other: "🙋 Any other kind of community assistance.",
  };

  var s1 = useState(""); var cat = s1[0]; var setCat = s1[1];
  var s3 = useState("medium"); var urg = s3[0]; var setUrg = s3[1];
  var s5 = useState(""); var err = s5[0]; var setErr = s5[1];
  var s6 = useState(""); var succ = s6[0]; var setSucc = s6[1];
  var s7 = useState(false); var loading = s7[0]; var setLoading = s7[1];
  var s8 = useState(null); var gps = s8[0]; var setGps = s8[1];
  var s9 = useState("idle"); var gpsStatus = s9[0]; var setGpsStatus = s9[1];
  const [address, setAddress] = useState("");
  const [quickDesc, setQuickDesc] = useState("");
  const [customDesc, setCustomDesc] = useState("");

  const QUICK_DESCS = {
    Grocery: ["Need milk and bread", "Basic vegetables needed", "Fruits and eggs required", "Weekly grocery list"],
    Medical: ["Need medicines from pharmacy", "Need help getting to clinic", "Doctor prescription pickup", "Checkup assistance"],
    Tutoring: ["Help with Math homework", "Reading assistance", "Language practice", "General study support"],
    Transport: ["Need ride to hospital", "Grocery store transport", "Social visit transport", "Help with walking outdoors"],
    Companion: ["Just need someone to talk to", "Play a board game", "Walk in the park", "Technology help/advice"],
    Other: ["General help requested", "House task assistance", "Mail pickup", "Gardening help"]
  };

  useEffect(function () {
    if (!props.open) return;
    setCat(props.initCat || "");
    setUrg("medium"); setErr(""); setSucc("");
    setQuickDesc(""); setCustomDesc("");
    setAddress(props.userLocation || "");
    setGps(null); setGpsStatus("getting");
    if (!navigator.geolocation) { setGpsStatus("denied"); return; }
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus("ok");
      },
      function () { setGpsStatus("denied"); },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 0 }
    );
  }, [props.open, props.initCat]);
  if (!props.open) return null;

  var gpsEl = e("div", { className: "rm-gps-row" },
    gpsStatus === "getting"
      ? e("span", { className: "rm-gps-status getting" }, "📡 Getting your location…")
      : gpsStatus === "ok"
        ? e("span", { className: "rm-gps-status ok" },
          "📍 Location captured — volunteer will see you on the map  ",
          e("a", {
            href: "https://www.google.com/maps?q=" + gps.lat + "," + gps.lng,
            target: "_blank", className: "rm-gps-link"
          }, "View ↗")
        )
        : e("span", { className: "rm-gps-status denied" },
          "⚠️ Location not available — enable browser location for best results")
  );

  function submit() {
    setErr("");
    if (!cat) { setErr("Please select a category."); return; }
    const finalTitle = cat + " Help Request";
    const finalDesc = (quickDesc + (customDesc ? " - " + customDesc : "")) || "User requested assistance.";
    if (!address.trim()) { setErr("Please enter your delivery address."); return; }

    setLoading(true);
    var payload = { title: finalTitle, category: cat, urgency: urg, description: finalDesc, delivery_address: address.trim() };
    if (gps) { payload.latitude = gps.lat; payload.longitude = gps.lng; }
    API.post("/requests/", payload)
      .then(function () {
        setSucc("✅ Request submitted! Volunteers can now see your location.");
        props.onSuccess();
        setTimeout(function () { props.onClose(); setSucc(""); }, 1800);
      })
      .catch(function (er) {
        setErr(er.response && er.response.data && er.response.data.msg ? er.response.data.msg : "Failed. Try again.");
      })
      .finally(function () { setLoading(false); });
  }

  var T = props.T || {};
  return e("div", { className: "rm-overlay", onClick: props.onClose },
    e("div", { className: "rm-box", onClick: function (ev) { ev.stopPropagation(); } },
      e("div", { className: "rm-header" },
        e("div", null,
          e("h3", { className: "rm-title" }, T.reqModalTitle || "📋 Request Help"),
          e("p", { className: "rm-sub" }, T.reqModalSub || "Choose a category and describe what you need")
        ),
        e("button", { className: "rm-close", onClick: props.onClose }, "✕")
      ),
      gpsEl,
      e("div", { className: "rm-label" }, "Category *"),
      e("div", { className: "rm-cats" },
        CATS.map(function (c) {
          var isSel = cat === c;
          var isLockedCat = props.allowedCats && !props.allowedCats.includes(c);
          return e("button", {
            key: c, type: "button",
            className: "rm-cat-btn" + (isSel ? " rm-cat-sel" : "") + ((props.isLocked && !isSel) || isLockedCat ? " rm-cat-disabled" : ""),
            disabled: props.isLocked || isLockedCat,
            onClick: function () {
              if (isLockedCat) return;
              if (!props.isLocked) setCat(c);
            }
          },
            c,
            ((props.isLocked && isSel) || isLockedCat) ? e("span", { style: { marginLeft: 6, fontSize: 10, opacity: 0.7 } }, "(Locked)") : null
          );
        })
      ),
      cat ? e("div", { className: "rm-cat-desc" }, DESC[cat]) : null,
      e("div", { className: "rm-label" }, T.urgency || "Urgency"),
      e("select", { className: "rm-select", value: urg, onChange: function (ev) { setUrg(ev.target.value); } },
        e("option", { value: "low" }, "🟢 Low — Not urgent"),
        e("option", { value: "medium" }, "🟡 Medium — Within a day"),
        e("option", { value: "high" }, "🟠 High — Within a few hours"),
        e("option", { value: "critical" }, "🔴 Critical — Immediately")
      ),
      e("div", { className: "rm-label" }, "Delivery Address *"),
      e("input", {
        className: "rm-input", value: address,
        placeholder: "e.g. 12 MG Road, Andheri West, Mumbai",
        onChange: function (ev) { setAddress(ev.target.value); }
      }),
      cat ? e("div", null,
        e("div", { className: "rm-label" }, "Select what you need (No Typing) *"),
        e("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 } },
          (QUICK_DESCS[cat] || []).map(d => e("button", {
            key: d,
            style: {
              padding: "10px", borderRadius: 8, border: "1px solid " + (quickDesc === d ? "#3b82f6" : "rgba(0,0,0,0.1)"),
              background: quickDesc === d ? "rgba(59, 130, 246, 0.1)" : "#fff",
              fontSize: 12, fontWeight: 600, color: quickDesc === d ? "#3b82f6" : "#64748b",
              cursor: "pointer", transition: "all 0.2s"
            },
            onClick: () => setQuickDesc(d)
          }, d))
        )
      ) : null,
      e("div", { className: "rm-label" }, "Additional Details (Optional)"),
      e("textarea", {
        className: "rm-textarea", rows: 10, value: customDesc,
        placeholder: "Add any specific details here (e.g. Bring 2 liters of milk, urgent pickup)...",
        onChange: function (ev) { setCustomDesc(ev.target.value); }
      }),
      err ? e("div", { className: "rm-err" }, err) : null,
      succ ? e("div", { className: "rm-succ" }, succ) : null,
      e("div", { className: "rm-actions" },
        e("button", { className: "rm-cancel", onClick: props.onClose }, T.cancel || "Cancel"),
        e("button", { className: "rm-submit", disabled: loading, onClick: submit },
          loading ? "Submitting…" : (T.submitReq || "Submit Request")
        )
      )
    )
  );
}

/* ── Rate Modal ── */
function RateModal(props) {
  var T = props.T || {};
  var s1 = useState(5); var stars = s1[0]; var setStars = s1[1];
  var s2 = useState(10); var coins = s2[0]; var setCoins = s2[1];
  if (!props.open) return null;
  return e("div", { className: "rm-overlay" },
    e("div", { className: "rm-box", style: { maxWidth: 420 } },
      e("div", { className: "rm-header" },
        e("h3", { className: "rm-title" }, T.rateTitle || "⭐ Rate the Volunteer"),
        e("button", { className: "rm-close", onClick: props.onClose }, "✕")
      ),
      e("div", { className: "rm-label" }, T.stars || "Stars (1–5)"),
      e("input", {
        type: "range", min: 1, max: 5, step: 1, value: stars,
        style: { width: "100%", accentColor: "#d97706" },
        onChange: function (ev) { setStars(Number(ev.target.value)); }
      }),
      e("div", { style: { fontSize: 20, margin: "6px 0 14px", color: "#d97706" } },
        "⭐".repeat(stars) + " " + stars + "/5"
      ),
      e("div", { className: "rm-label" }, "Award CareCoins 🪙 (0–50)"),
      e("input", {
        className: "rm-input", type: "number", min: 0, max: 50, value: coins,
        onChange: function (ev) { setCoins(Math.min(50, Math.max(0, Number(ev.target.value)))); }
      }),
      e("div", {
        style: {
          background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: 8,
          padding: "8px 12px", fontSize: 12, color: "#92400e", margin: "10px 0"
        }
      },
        "🪙 CareCoins are platform-only rewards. Volunteers can only use them inside CareConnect."
      ),
      e("div", { className: "rm-actions" },
        e("button", { className: "rm-cancel", onClick: props.onClose }, T.cancel || "Cancel"),
        e("button", { className: "rm-submit", onClick: function () { props.onSubmit(stars, coins); } },
          T.submitRate || "Submit Rating"
        )
      )
    )
  );
}

/* ══════════════════════════════════════════════════════════════ */
function Dashboard() {
  var navigate = useNavigate();
  var authCtx = useContext(AuthContext);
  var menuRef = useRef(null);
  var loggedUser = authCtx.user || {};

  var [stats, setStats] = useState({ requests: 0, volunteers: 0, communities: 0 });
  var [page, setPage] = useState("home");
  var [menu, setMenu] = useState(false);
  var [unread, setUnread] = useState(0);
  var [notifs, setNotifs] = useState([]);
  var [showN, setShowN] = useState(false);
  var [history, setHistory] = useState([]);
  var [showRate, setShowRate] = useState(false);
  var [rateReqId, setRateReqId] = useState(null);
  var [sub, setSub] = useState(null);
  var [usedReqs, setUsedReqs] = useState(0);
  var [showForm, setShowForm] = useState(false);
  var [formCat, setFormCat] = useState("");
  var [formLocked, setFormLocked] = useState(false);
  var [showRules, setShowRules] = useState(false);
  var [showSettings, setShowSettings] = useState(false);
  var [notifSound, setNotifSound] = useState(function () { return localStorage.getItem("u_notif_sound") !== "off"; });
  var [language, setLanguage] = useState(function () { return localStorage.getItem("u_language") || "English"; });
  var [fontSize, setFontSize] = useState(function () { return localStorage.getItem("u_fontsize") || "Medium"; });
  var [themeMode, setThemeMode] = useState(function () { return localStorage.getItem("u_theme_mode") || "light"; });
  var [safeMode, setSafeMode] = useState(function () { return localStorage.getItem("safe_mode") === "on"; });

  var [chatOpen, setChatOpen] = useState(false);
  var [chatReqId, setChatReqId] = useState(null);
  var [chatMsgs, setChatMsgs] = useState([]);
  var [chatInput, setChatInput] = useState("");
  var [chatError, setChatError] = useState("");
  var [chatSending, setChatSending] = useState(false);
  var [liveLoc, setLiveLoc] = useState({}); // { reqId: {lat, lng} }
  var socketRef = useRef(null);
  var chatEndRef = useRef(null);
  var activeChatReqIdRef = useRef(null);

  /* Apply Safe Mode */
  useEffect(function () {
    if (safeMode) document.body.classList.add("safe-mode");
    else document.body.classList.remove("safe-mode");
    localStorage.setItem("safe_mode", safeMode ? "on" : "off");
  }, [safeMode]);

  useEffect(function () {
    if (themeMode === "dark") document.body.classList.add("theme-dark");
    else document.body.classList.remove("theme-dark");
    localStorage.setItem("u_theme_mode", themeMode);
  }, [themeMode]);

  /* ── Language translations ── */
  var LANG = {
    English: {
      home: "🏠 Home", myRequests: "📋 My Requests", help: "🙋 Help",
      subscription: "💳 Subscription", rules: "📋 User Rules", settings: "⚙️ Settings",
      logout: "🚪 Logout", availableServices: "Available Services",
      totalRequests: "Total Requests", activeVolunteers: "Active Volunteers",
      communitiesServed: "Communities Served", requestHelp: "📋 Request Help",
      myPlan: "💳 My Plan", myRequestHistory: "My Request History",
      howItWorks: "How CareConnect Works",
      reqModalTitle: "📋 Request Help", reqModalSub: "Choose a category and describe what you need",
      category: "Category *", urgency: "Urgency", address: "Delivery Address *", extraDetails: "Additional Details (Optional)",
      submitReq: "Submit Request", cancel: "Cancel",
      rateTitle: "⭐ Rate the Volunteer", stars: "Stars (1–5)", award: "Award CareCoins 🪙 (0–50)",
      submitRate: "Submit Rating", chatTitle: "💬 Chat with Volunteer"
    },
    Hindi: {
      home: "🏠 होम", myRequests: "📋 मेरी रिक्वेस्ट", help: "🙋 सहायता",
      subscription: "💳 सदस्यता", rules: "📋 नियम", settings: "⚙️ सेटिंग्स",
      logout: "🚪 लॉगआउट", availableServices: "उपलब्ध सेवाएं",
      totalRequests: "कुल रिक्वेस्ट", activeVolunteers: "सक्रिय स्वयंसेवक",
      communitiesServed: "समुदाय सेवित", requestHelp: "📋 सहायता मांगें",
      myPlan: "💳 मेरी योजना", myRequestHistory: "मेरी रिक्वेस्ट इतिहास",
      howItWorks: "CareConnect कैसे काम करता है",
      reqModalTitle: "📋 सहायता मांगें", reqModalSub: "एक श्रेणी चुनें और अपनी आवश्यकता बताएं",
      category: "श्रेणी *", urgency: "तात्कालिकता", address: "वितरण का पता *", extraDetails: "अतिरिक्त विवरण",
      submitReq: "सबमिट करें", cancel: "रद्द करें",
      rateTitle: "⭐ स्वयंसेवक को रेट करें", stars: "सितारे (1–5)", award: "केयरकॉइन्स दें 🪙",
      submitRate: "रेटिंग सबमिट करें", chatTitle: "💬 स्वयंसेवक से चैट करें"
    },
    Kannada: {
      home: "🏠 ಮನೆ", myRequests: "📋 ನನ್ನ ವಿನಂತಿಗಳು", help: "🙋 ಸಹಾಯ",
      subscription: "💳 ಚಂದಾದಾರಿಕೆ", rules: "📋 ನಿಯಮಗಳು", settings: "⚙️ ಸೆಟ್ಟಿಂಗ್ಗಳು",
      logout: "🚪 ಲಾಗ್ ಔಟ್", availableServices: "ಲಭ್ಯ ಸೇವೆಗಳು",
      totalRequests: "ಒಟ್ಟು ವಿನಂತಿಗಳು", activeVolunteers: "ಸಕ್ರಿಯ ಸ್ವಯಂಸೇವಕರು",
      communitiesServed: "ಸೇವೆ ಸಲ್ಲಿಸಿದ ಸಮುದಾಯಗಳು", requestHelp: "📋 ಸಹಾಯ ಕೇಳಿ",
      myPlan: "💳 ನನ್ನ ಯೋಜನೆ", myRequestHistory: "ನನ್ನ ವಿನಂತಿ ಇತಿಹಾಸ",
      howItWorks: "CareConnect ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
      reqModalTitle: "📋 ಸಹಾಯ ಕೇಳಿ", reqModalSub: "ವರ್ಗವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತು ವಿವರಗಳನ್ನು ನೀಡಿ",
      category: "ವರ್ಗ *", urgency: "ತುರ್ತು", address: "ವಿಳಾಸ *", extraDetails: "ಹೆಚ್ಚುವರಿ ವಿವರಗಳು",
      submitReq: "ಸಲ್ಲಿಸಿ", cancel: "ರದ್ದು",
      rateTitle: "⭐ ರೇಟ್ ಮಾಡಿ", stars: "ನಕ್ಷತ್ರಗಳು (1–5)", award: "ಕೇರ್‌ಕಾಯಿನ್ಸ್",
      submitRate: "ಸಲ್ಲಿಸಿ", chatTitle: "💬 ಸ್ವಯಂಸೇವಕರೊಂದಿಗೆ ಚಾಟ್ ಮಾಡಿ"
    },
    Tamil: {
      home: "🏠 முகப்பு", myRequests: "📋 என் கோரிக்கைகள்", help: "🙋 உதவி",
      subscription: "💳 சந்தா", rules: "📋 விதிகள்", settings: "⚙️ அமைப்புகள்",
      logout: "🚪 வெளியேறு", availableServices: "கிடைக்கும் சேவைகள்",
      totalRequests: "மொத்த கோரிக்கைகள்", activeVolunteers: "செயலில் உள்ள தன்னார்வலர்கள்",
      communitiesServed: "சேவை செய்த சமூகங்கள்", requestHelp: "📋 உதவி கேளுங்கள்",
      myPlan: "💳 என் திட்டம்", myRequestHistory: "என் கோரிக்கை வரலாறு",
      howItWorks: "CareConnect எப்படி வேலை செய்கிறது",
      reqModalTitle: "📋 உதவி கேளுங்கள்", reqModalSub: "பிரிவு மற்றும் விவரங்களை உள்ளிடவும்",
      category: "பிரிவு *", urgency: "அவசரம்", address: "முகவரி *", extraDetails: "கூடுதல் விவரம்",
      submitReq: "சமர்ப்பி", cancel: "ரத்து",
      rateTitle: "⭐ மதிப்பிடுங்கள்", stars: "நட்சத்திரங்கள்", award: "கேர்காயின்ஸ்",
      submitRate: "சமர்ப்பி", chatTitle: "💬 தன்னார்வலருடன் அரட்டை"
    },
  };
  var T = LANG[language] || LANG.English;

  /* Apply font size to document root */
  useEffect(function () {
    var sizeMap = { Small: "13px", Medium: "15px", Large: "17px" };
    document.documentElement.style.fontSize = sizeMap[fontSize] || "15px";
    return function () { document.documentElement.style.fontSize = ""; };
  }, [fontSize]);

  /* close menu on outside click */
  useEffect(function () {
    function h(ev) { if (menuRef.current && !menuRef.current.contains(ev.target)) setMenu(false); }
    document.addEventListener("mousedown", h);
    return function () { document.removeEventListener("mousedown", h); };
  }, []);

  function load() {
    API.get("/requests/history").then(function (r) { setHistory(r.data || []); }).catch(function () { });
    API.get("/requests/").then(function (r) {
      setStats(function (p) { return Object.assign({}, p, { requests: (r.data || []).length }); });
    }).catch(function () { });
    API.get("/volunteer/count").then(function (r) {
      setStats(function (p) { return Object.assign({}, p, { volunteers: (r.data || {}).count || 0 }); });
    }).catch(function () { });
    API.get("/requests/notifications/unread").then(function (r) {
      setUnread((r.data || {}).count || 0);
    }).catch(function () { });
    // Fetch CareCoin balance (volunteers only; else stays 0)
    API.get("/carecoins/balance").then(function (r) { }).catch(function () { });
    API.get("/subscription/my?t=" + Date.now()).then(function (r) {
      setSub(r.data);
      API.get("/requests/history").then(function (hr) {
        var now = new Date();
        var cnt = (hr.data || []).filter(function (req) {
          var d = new Date(req.created_at);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }).length;
        setUsedReqs(cnt);
        // Approximate communities served from distinct locations in history
        var locs = new Set((hr.data || []).filter(function (r) { return r.delivery_address; }).map(function (r) { return r.delivery_address.split(",").slice(-1)[0].trim(); }));
        setStats(function (p) { return Object.assign({}, p, { communities: Math.max(1, locs.size) }); });
      }).catch(function () { });
    }).catch(function () { });
  }

  const prevUnread = useRef(0);
  useEffect(function () {
    if (window.Notification && Notification.permission !== "granted" && Notification.permission !== "denied") {
      Notification.requestPermission();
    }
    load();
    /* Poll every 5 s for unread badge; full reload every 15 s */
    var iv1 = setInterval(function () {
      API.get("/requests/notifications/unread").then(function (r) {
        var c = (r.data || {}).count || 0;
        if (c > prevUnread.current && prevUnread.current >= 0 && window.Notification && Notification.permission === "granted") {
          let nInfo = new Notification("CareConnect", { body: "You have " + (c - prevUnread.current) + " new notification(s)." });
          nInfo.onclick = function () { window.focus(); setShowN(true); setPage("history"); nInfo.close(); };
        }
        prevUnread.current = c;
        setUnread(c);
      }).catch(function () { });
    }, 5000);
    var iv2 = setInterval(function () {
      API.get("/requests/history").then(function (r) { setHistory(r.data || []); }).catch(function () { });
    }, 15000);

    /* SOCKET.IO INIT */
    const proto = window.location.protocol;
    const host = window.location.hostname;
    // Assuming backend runs on port 5000 in dev
    const serverUrl = `${proto}//${host}:5000`;
    socketRef.current = io(serverUrl);

    socketRef.current.on("receive_message", (msg) => {
      appendChatMessage(msg);
    });

    socketRef.current.on("location_update", (data) => {
      setLiveLoc((prev) => ({ ...prev, [data.req_id]: { lat: data.lat, lng: data.lng } }));
    });

    return function () { clearInterval(iv1); clearInterval(iv2); socketRef.current.disconnect(); };
  }, []);

  useEffect(function () {
    if (!chatOpen || !chatReqId) return;
    var reqId = chatReqId;
    var interval = setInterval(function () {
      API.get("/requests/" + reqId + "/messages").then(function (r) {
        if (String(activeChatReqIdRef.current) !== String(reqId)) return;
        setChatMsgs(function (prev) {
          var messages = Array.isArray(r.data) ? r.data.slice() : [];
          prev.forEach(function (item) {
            if (!messages.some(function (message) { return String(message.id) === String(item.id); })) {
              messages.push(item);
            }
          });
          return messages;
        });
      }).catch(function (err) {
        if (String(activeChatReqIdRef.current) !== String(reqId)) return;
        var msg = err.response && err.response.data && err.response.data.msg;
        setChatError(msg || "Could not refresh messages. Please try again.");
      });
    }, 4000);
    return function () { clearInterval(interval); };
  }, [chatOpen, chatReqId]);

  function appendChatMessage(msg) {
    if (String(msg.req_id) !== String(activeChatReqIdRef.current)) return;
    setChatMsgs(function (prev) {
      if (prev.some(function (item) { return String(item.id) === String(msg.id); })) return prev;
      return [...prev, msg];
    });
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }

  function closeChat() {
    var reqId = activeChatReqIdRef.current;
    activeChatReqIdRef.current = null;
    setChatOpen(false);
    if (reqId && socketRef.current) {
      socketRef.current.emit("leave_request_room", { req_id: reqId });
    }
  }

  function openChat(reqId) {
    activeChatReqIdRef.current = reqId;
    setChatReqId(reqId);
    setChatMsgs([]);
    setChatError("");
    setChatOpen(true);
    if (socketRef.current) socketRef.current.emit("join_request_room", { req_id: reqId });
    API.get("/requests/" + reqId + "/messages").then(r => {
      if (String(activeChatReqIdRef.current) !== String(reqId)) return;
      setChatMsgs(function (prev) {
        var messages = Array.isArray(r.data) ? r.data.slice() : [];
        prev.forEach(function (item) {
          if (!messages.some(function (message) { return String(message.id) === String(item.id); })) {
            messages.push(item);
          }
        });
        return messages;
      });
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }).catch(function (err) {
      if (String(activeChatReqIdRef.current) !== String(reqId)) return;
      var msg = err.response && err.response.data && err.response.data.msg;
      setChatError(msg || "Could not load messages. Please try again.");
    });
  }

  function sendChatMessage() {
    var message = chatInput.trim();
    if (!message || !chatReqId || chatSending) return;
    var reqId = chatReqId;
    setChatSending(true);
    setChatError("");
    API.post("/requests/" + reqId + "/messages", { message: message })
      .then(function (r) {
        if (String(activeChatReqIdRef.current) !== String(reqId)) return;
        appendChatMessage(r.data);
        setChatInput("");
      })
      .catch(function (err) {
        if (String(activeChatReqIdRef.current) !== String(reqId)) return;
        var msg = err.response && err.response.data && err.response.data.msg;
        setChatError(msg || "Message could not be sent. Please try again.");
      })
      .finally(function () { setChatSending(false); });
  }

  function logout() { authCtx.logout(); navigate("/login"); }

  function openN() {
    API.get("/requests/notifications").then(function (r) {
      setNotifs(r.data || []); setUnread(0); setShowN(true);
    }).catch(function () { });
  }

  function confirmD(id) {
    API.put("/requests/confirm/" + id)
      .then(function () { load(); alert("Delivery confirmed! You can now rate the volunteer."); })
      .catch(function (er) { alert(er.response && er.response.data ? er.response.data.msg : "Error"); });
  }

  function doRate(stars, coins) {
    API.put("/requests/rate/" + rateReqId, { rating: stars, carecoins: coins })
      .then(function () { setShowRate(false); setRateReqId(null); load(); alert("Thank you for rating! 🎉"); })
      .catch(function (er) { alert(er.response && er.response.data ? er.response.data.msg : "Error"); });
  }

  function openForm(cat) {
    if (sub) {
      var planName = sub.plan || "free";
      var allowedByPlan = {
        free: ["Grocery", "Medical"],
        premium: ["Grocery", "Medical", "Tutoring", "Transport", "Companion", "Other"],
        gold: ["Grocery", "Medical", "Tutoring", "Transport", "Companion", "Other"],
      };
      var allowed = allowedByPlan[planName] || ["Grocery", "Medical"];
      if (cat && !allowed.includes(cat)) {
        alert("🔒 " + cat + " is not available on your " + planName + " plan.\nUpgrade to unlock all categories.");
        navigate("/subscription"); return;
      }
      var reqLimit = sub.features ? sub.features.requests_per_month : 3;
      if (reqLimit < 9999 && usedReqs >= reqLimit) {
        alert("🔒 You have used all " + reqLimit + " requests this month.\nUpgrade for more.");
        navigate("/subscription"); return;
      }
    }
    setFormCat(cat || "");
    setFormLocked(!!cat);
    setShowForm(true);
  }

  var planName = sub ? (sub.plan || "free") : "free";
  var reqLimit = sub && sub.features ? sub.features.requests_per_month : 3;
  var usedPct = reqLimit >= 9999 ? 100 : Math.min(100, Math.round((usedReqs / reqLimit) * 100));
  var barColor = usedPct >= 90 ? "#dc2626" : usedPct >= 60 ? "#d97706" : "#16a34a";
  var allowedCats = planName === "free" ? ["Grocery", "Medical"] : ["Grocery", "Medical", "Tutoring", "Transport", "Companion", "Other"];

  /* ── TOPBAR ── */
  var menuEl = menu ? e("div", { className: "float-menu" },
    e("div", { className: "menu-prof-card" },
      e(AvatarCircle, { name: loggedUser.name || "User", size: 42 }),
      e("div", { style: { display: "flex", flexDirection: "column", minWidth: 0 } },
        e("div", { className: "menu-prof-name" }, loggedUser.name || "User"),
        loggedUser.email ? e("div", { className: "menu-prof-meta" }, "📧 " + loggedUser.email) : null,
        loggedUser.phone ? e("div", { className: "menu-prof-meta" }, "📞 " + loggedUser.phone) : null,
        loggedUser.location ? e("div", { className: "menu-prof-meta" }, "📍 " + loggedUser.location) : null
      )
    ),
    e("button", { className: "float-menu-item" + (page === "home" ? " fmi-active" : ""), onClick: function () { setPage("home"); setMenu(false); } }, T.home),
    e("button", { className: "float-menu-item", onClick: function () { setMenu(false); navigate("/profile"); } }, T.myProfile || "👤 My Profile"),
    e("button", { className: "float-menu-item" + (page === "history" ? " fmi-active" : ""), onClick: function () { setPage("history"); setMenu(false); load(); } }, T.myRequests),
    e("button", { className: "float-menu-item" + (page === "help" ? " fmi-active" : ""), onClick: function () { setPage("help"); setMenu(false); } }, T.help),
    e("button", { className: "float-menu-item", onClick: function () { setMenu(false); navigate("/subscription"); } }, T.subscription),
    e("div", { className: "fmi-divider" }),
    e("button", { className: "float-menu-item", onClick: function () { setMenu(false); setShowRules(true); } }, T.rules),
    e("button", { className: "float-menu-item", onClick: function () { setMenu(false); setShowSettings(true); } }, T.settings),
    e("button", { className: "float-menu-item fmi-logout", onClick: logout }, T.logout)
  ) : null;

  var topbar = e("div", { className: "dash-topbar" },
    e("div", { className: "topbar-left", ref: menuRef },
      e("button", {
        className: "dash-menu-btn" + (menu ? " is-open" : ""),
        onClick: function () { setMenu(function (p) { return !p; }); }
      },
        e("span", { className: "dash-hamburger" }, e("span"), e("span"), e("span"))
      ),
      menuEl
    ),
    e("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 2 } },
      e("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
        e("button", {
          style: {
            background: "rgba(255,255,255,0.25)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff",
            borderRadius: 8, padding: "6px 12px", cursor: "pointer",
            fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", gap: 6,
            transition: "all 0.2s"
          },
          onClick: function () { navigate("/"); }
        }, "🏠 Home"),
        e("span", { className: "dash-topbar-title" }, "🤝 CareConnect")
      ),

      loggedUser.name ? e("span", { style: { fontSize: 13, color: "#ffffff", fontWeight: 700, letterSpacing: "0.2px" } }, "👤 " + loggedUser.name) : null
    ),
    e("div", { className: "topbar-right" },
      sub ? e("div", {
        className: "sub-pill",
        style: {
          background: (PLAN_COLOR[planName] || "#64748b") + "22",
          color: PLAN_COLOR[planName] || "#64748b",
          border: "1.5px solid " + (PLAN_COLOR[planName] || "#64748b") + "44"
        },
        onClick: function () { navigate("/subscription"); }, title: "Manage Subscription"
      }, (PLAN_EMOJI[planName] || "🆓") + " " + (planName.charAt(0).toUpperCase() + planName.slice(1))) : null,
      e("button", {
        className: "notif-btn",
        style: {
          border: "1.5px solid rgba(255,255,255,0.3)",
          borderRadius: 8,
          padding: "4px 8px",
          color: "#fff",
          background: "rgba(255,255,255,0.1)",
          fontSize: 12,
          marginRight: 8,
          cursor: "pointer",
          fontWeight: 700
        },
        onClick: function () { navigate("/wellnesscheck"); }
      }, "🤖 Wellness"),
      e("button", { className: "notif-btn", onClick: openN }, "🔔",
        unread > 0 ? e("span", { className: "notif-badge" }, unread) : null
      )
    )
  );

  function dismissNotif(id) {
    API.delete("/requests/notifications/" + id).then(function () {
      setNotifs(function (prev) { return prev.filter(function (n) { return n.id !== id; }); });
    }).catch(function (e) { console.error("Failed to dismiss", e); });
  }

  /* ── NOTIFICATION PANEL ── */
  var notifPanel = showN ? e("div", { className: "notif-overlay", onClick: function () { setShowN(false); } },
    e("div", { className: "notif-panel", onClick: function (ev) { ev.stopPropagation(); } },
      e("div", { className: "notif-header" },
        e("h3", null, "🔔 Notifications"),
        e("button", { onClick: function () { setShowN(false); } }, "✕")
      ),
      notifs.length === 0
        ? e("p", { className: "notif-empty" }, "No notifications yet.")
        : notifs.map(function (n) {
          return e("div", { key: n.id, className: "notif-item" + (n.is_read ? "" : " unread"), style: { cursor: "pointer" }, onClick: function () { setShowN(false); setPage("history"); dismissNotif(n.id); } },
            e("div", { className: "notif-icon" }, "🔔"),
            e("div", { className: "notif-content" },
              e("p", { className: "notif-text" }, n.message),
              e("span", { className: "notif-time" }, new Date(n.sent_at).toLocaleString())
            ),
            e("label", { className: "notif-check-wrapper", title: "Mark as read", onClick: function (ev) { ev.stopPropagation(); } },
              e("input", { type: "checkbox", className: "notif-checkbox", onChange: function () { dismissNotif(n.id); } }),
              e("span", { className: "notif-checkmark" })
            )
          );
        })
    )
  ) : null;

  /* ── CHAT MODAL ── */
  var chatModal = chatOpen ? e("div", { className: "rm-overlay", onClick: closeChat },
    e("div", { className: "rm-box", style: { display: "flex", flexDirection: "column", height: "80vh", maxWidth: 500, padding: 0 }, onClick: (ev) => ev.stopPropagation() },
      e("div", { className: "rm-header", style: { padding: "16px 20px", borderBottom: "1px solid #e2e8f0" } },
        e("h3", { className: "rm-title" }, T.chatTitle || "💬 Chat with Volunteer"),
        e("button", { className: "rm-close", onClick: closeChat }, "✕")
      ),
      e("div", { style: { flex: 1, overflowY: "auto", padding: 20, background: "#f8fafc", display: "flex", flexDirection: "column", gap: 12 } },
        chatError ? e("div", { style: { color: "#b91c1c", background: "#fef2f2", padding: 10, borderRadius: 8 } }, chatError) : null,
        chatMsgs.length === 0 ? e("p", { style: { color: "#94a3b8", textAlign: "center", margin: "auto" } }, "No messages yet. Say hello!") : null,
        chatMsgs.map((m, i) => {
          const isMe = String(m.sender_id) === String(loggedUser.id);
          return e("div", { key: i, style: { alignSelf: isMe ? "flex-end" : "flex-start", maxWidth: "80%" } },
            e("div", { style: { fontSize: 11, color: "#64748b", marginBottom: 2, textAlign: isMe ? "right" : "left" } }, isMe ? "You" : m.sender_name),
            e("div", { style: { background: isMe ? "#1d4ed8" : "#fff", color: isMe ? "#fff" : "#1e293b", padding: "10px 14px", borderRadius: "16px", borderBottomRightRadius: isMe ? 0 : 16, borderBottomLeftRadius: isMe ? 16 : 0, boxShadow: "0 2px 4px rgba(0,0,0,0.05)" } }, m.message)
          );
        }),
        e("div", { ref: chatEndRef })
      ),
      e("div", { style: { padding: 16, background: "#fff", borderTop: "1px solid #e2e8f0", display: "flex", gap: 10 } },
        e("input", { className: "rm-input", style: { margin: 0, flex: 1 }, placeholder: "Type a message...", value: chatInput, maxLength: 2000, onChange: (ev) => setChatInput(ev.target.value), onKeyDown: (ev) => { if (ev.key === "Enter" && !chatSending) sendChatMessage(); } }),
        e("button", { className: "dash-btn-primary", style: { padding: "0 20px", width: "auto" }, disabled: chatSending || !chatInput.trim(), onClick: sendChatMessage }, chatSending ? "Sending…" : "Send")
      )
    )
  ) : null;

  /* ── SUB BANNER ── */
  var subBanner = sub ? e("div", { className: "sub-banner" },
    e("div", { className: "sub-banner-left" },
      e("span", { className: "sub-banner-emoji" }, PLAN_EMOJI[planName] || "🆓"),
      e("div", null,
        e("div", { className: "sub-banner-plan", style: { color: PLAN_COLOR[planName] } },
          (planName.charAt(0).toUpperCase() + planName.slice(1)) + " Plan"
        ),
        e("div", { className: "sub-banner-usage" },
          reqLimit >= 9999 ? "Unlimited requests" : usedReqs + " / " + reqLimit + " requests used this month"
        )
      )
    ),
    e("div", { className: "sub-banner-right" },
      reqLimit < 9999 ? e("div", { className: "sub-progress-wrap" },
        e("div", { className: "sub-progress-bar" },
          e("div", { className: "sub-progress-fill", style: { width: usedPct + "%", background: barColor } })
        )
      ) : null,
      e("button", { className: "sub-upgrade-btn", onClick: function () { navigate("/subscription"); } },
        planName === "gold" ? "💳 Manage Plan" : "⬆️ Upgrade Plan"
      )
    )
  ) : null;

  /* ════════════════════════════════════════════════════════
     HOME PAGE — landing page with hero + services + stats
  ════════════════════════════════════════════════════════ */
  var homePage = e("div", { className: "page-content" },
    subBanner,

    /* ── IMPACT HERO ── */
    e("div", { className: "dash-hero" },
      e("div", { className: "dash-hero-text" },
        e("h1", { className: "dash-hero-h1" },
          "Welcome to Your ",
          e("span", { className: "dash-hero-name" }, "Care Connect"),
          ", ", (loggedUser.name || "Friend"), "!"
        ),
        e("p", { className: "dash-hero-sub" },
          "Connecting you with a compassionate community. Request help, track your impact, and stay well with CareConnect."
        ),
        e("div", { className: "dash-hero-btns" },
          e("button", { className: "dash-btn-primary", onClick: function () { openForm(""); } },
            "➕ " + T.requestHelp
          ),
          e("button", { className: "dash-btn-secondary", onClick: function () { navigate("/wellnesscheck"); } },
            "🌿 AI Wellness Check"
          ),
          e("button", {
            className: "dash-btn-green",
            onClick: function () { navigate("/vitals"); }
          }, "📊 Log Health Vitals"
          ),
          loggedUser.role === "parent" ? e("button", {
            className: "dash-btn-secondary",
            style: { background: "rgba(59, 130, 246, 0.1)", color: "#2563eb", border: "1px solid #2563eb33" },
            onClick: function () { navigate("/family"); }
          }, "👨‍👩‍👧 Family Portal"
          ) : null
        )
      ),
      e("div", { className: "dash-hero-img" },
        e("img", { src: "/heart_transparent.png", alt: "care" })
      )
    ),

    /* ── QUICK STATS OVERVIEW ── */
    e("div", { className: "dash-stats" },
      e("div", { className: "dash-stat glass-animate delay-1" },
        e("div", { className: "dash-stat-ico" }, "📊"),
        e("div", { className: "dash-stat-val" }, stats.requests),
        e("div", { className: "dash-stat-lbl" }, "Help Requests")
      ),
      e("div", { className: "dash-stat glass-animate delay-2" },
        e("div", { className: "dash-stat-ico" }, "🤝"),
        e("div", { className: "dash-stat-val" }, stats.volunteers),
        e("div", { className: "dash-stat-lbl" }, "Active Angels")
      ),
      e("div", { className: "dash-stat glass-animate delay-3" },
        e("div", { className: "dash-stat-ico" }, "🏘️"),
        e("div", { className: "dash-stat-val" }, stats.communities || 0),
        e("div", { className: "dash-stat-lbl" }, "Neighborhoods")
      )
    ),

    /* ── SERVICE CENTER ── */
    e("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 } },
      e("h2", { className: "section-title", style: { margin: 0 } }, "Explore Services"),
      e("button", {
        style: { background: "transparent", border: "none", color: "#1a56db", fontWeight: 700, fontSize: 13, cursor: "pointer" },
        onClick: function () { setPage("help"); }
      }, "How it works →")
    ),

    e("div", { className: "services" },
      SERVICES.map(function (svc, idx) {
        if (svc.link) {
          return e(Link, { to: svc.link, key: svc.cat, className: "service-card glass-card glass-animate", style: { animationDelay: (0.1 + idx * 0.05) + "s" } },
            e("img", { src: svc.img, alt: svc.label }),
            e("h3", null, svc.label),
            e("p", null, svc.desc)
          );
        }
        var locked = !allowedCats.includes(svc.cat);
        return e("div", {
          key: svc.cat,
          className: "service-card glass-card glass-animate" + (locked ? " service-card-locked" : ""),
          style: { animationDelay: (0.1 + idx * 0.05) + "s" },
          onClick: function () { openForm(svc.cat); }
        },
          locked ? e("div", { className: "service-lock-badge" }, "🔒 Premium") : null,
          e("img", { src: svc.img, alt: svc.label }),
          e("h3", null, svc.label),
          e("p", null, svc.desc)
        );
      })
    ),

    /* ── COMMUNITY PULSE (NEW) ── */
    e("div", { className: "glass-panel", style: { borderRadius: 24, padding: "24px 32px", display: "flex", alignItems: "center", gap: 24, marginTop: 40 } },
      e("div", {
        style: {
          width: 60, height: 60, borderRadius: "50%", background: "rgba(34, 197, 94, 0.1)",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, animation: "pulse 2s infinite"
        }
      }, "✨"),
      e("div", { style: { flex: 1 } },
        e("h3", { style: { fontSize: 16, fontWeight: 800, color: "#0f172a", marginBottom: 4 } }, "Community Impact"),
        e("p", { style: { fontSize: 14, color: "#64748b", margin: 0 } },
          "Over ", e("b", { style: { color: "#16a34a" } }, (stats.requests + 120)), " hours of care provided in your area this month. You're part of something big!"
        )
      ),
      e("button", {
        style: { background: "#1a56db", color: "#fff", border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 700, fontSize: 13, cursor: "pointer" },
        onClick: function () { setPage("history"); }
      }, "See Activity")
    )
  );

  /* ════════════════════════════════════════════════════════
     HISTORY PAGE — no live tracking, just status + actions
  ════════════════════════════════════════════════════════ */
  var histPage = e("div", { className: "page-content" },
    subBanner,
    e("button", { className: "pg-back-btn", onClick: function () { setPage("home"); } },
      "← Back to Home"
    ),
    e("h2", { className: "section-title" }, T.myRequestHistory),
    history.length === 0
      ? e("p", { className: "empty-msg" }, "No requests yet. Click a service card to get started!")
      : e("div", { className: "history-list" },
        history.map(function (r) {
          return e("div", { key: r.id, className: "history-card" },

            /* Title + status badge */
            e("div", { className: "history-header" },
              e("h4", null, r.title),
              e("span", { className: "status-badge", style: { background: SC[r.status] || "#999" } }, r.status)
            ),

            /* Category + urgency */
            e("p", null,
              e("b", null, "Category: "), r.category,
              "   |   ",
              e("b", null, "Urgency: "), r.urgency
            ),

            /* Volunteer name (no tracking card — just plain text) */
            r.volunteer_name
              ? e("p", null, e("b", null, "Volunteer: "), r.volunteer_name)
              : null,

            /* Rating display */
            r.rating
              ? e("p", null,
                "⭐".repeat(Math.round(r.rating)),
                "  🪙 ", (r.carecoins || 0), " CareCoins awarded"
              )
              : null,

            /* Confirm delivery button */
            r.status === "delivered"
              ? e("button", {
                className: "btn-confirm",
                onClick: function () { confirmD(r.id); }
              }, "✅ Confirm — Product Delivered")
              : null,

            /* Live Tracker / Chat for In-Progress */
            r.status === "in-progress" ? e("div", { style: { display: "flex", gap: 10, marginTop: 12, flexDirection: "column" } },
              e("button", { className: "dash-btn-secondary", style: { width: "100%", padding: "10px" }, onClick: () => openChat(r.id) }, "💬 Chat with Volunteer"),
              liveLoc[r.id] ? e("div", { style: { width: "100%", height: 200, borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", zIndex: 0 } },
                e(MapContainer, { center: [liveLoc[r.id].lat, liveLoc[r.id].lng], zoom: 16, style: { height: "100%", width: "100%", zIndex: 0 } },
                  e(TileLayer, { url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: "© OpenStreetMap" }),
                  e(Marker, { position: [liveLoc[r.id].lat, liveLoc[r.id].lng] },
                    e(Popup, null, "Volunteer Live Location")
                  )
                )
              ) : e("div", { style: { fontSize: 13, color: "#64748b", background: "#f1f5f9", padding: 8, borderRadius: 8, textAlign: "center" } }, "📍 Waiting for live location...")
            ) : null,

            /* Rate volunteer button */
            r.status === "completed" && !r.rating
              ? e("button", {
                className: "btn-rate",
                onClick: function () { setRateReqId(r.id); setShowRate(true); }
              }, "⭐ Rate Volunteer")
              : null,

            e("span", { className: "history-date" }, new Date(r.created_at).toLocaleDateString())
          );
        })
      )
  );

  /* ── HELP PAGE (ENHANCED) ── */
  var helpPage = e("div", { className: "page-content" },
    e("button", { className: "pg-back-btn", onClick: function () { setPage("home"); } },
      "← Back to Home"
    ),
    e("h1", { className: "section-title", style: { fontSize: 28, marginBottom: 8 } }, "Welcome to CareConnect"),
    e("p", { style: { color: "#64748b", marginBottom: 32 } }, "Your guide to getting the help you need, when you need it."),

    e("div", { className: "help-grid", style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24, marginBottom: 40 } },

      /* Quick Start Guide */
      e("div", { className: "glass-panel", style: { padding: 28, borderRadius: 24 } },
        e("h3", { style: { fontSize: 18, fontWeight: 800, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 } }, "🚀 Quick Start Guide"),
        e("div", { style: { display: "flex", flexDirection: "column", gap: 20 } },
          [
            { t: "1. Pick a Service", d: "Click any card like 'Medical' or 'Grocery' on your home screen." },
            { t: "2. Describe Needs", d: "Tell us exactly what you need. Mention time, items, or specific instructions." },
            { t: "3. Match with Help", d: "A local volunteer will accept your request. You'll see their name and profile instantly." },
            { t: "4. Confirm & Rate", d: "Once help arrives, confirm delivery to complete the request and reward your helper." }
          ].map(function (s) {
            return e("div", { key: s.t, style: { display: "flex", gap: 16 } },
              e("div", { style: { width: 24, height: 24, borderRadius: "50%", background: "#1a56db", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, flexShrink: 0 } }, s.t.split(".")[0]),
              e("div", null,
                e("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, s.t.split(".")[1]),
                e("p", { style: { fontSize: 13, color: "#64748b", margin: 0 } }, s.d)
              )
            );
          })
        )
      ),

      /* Software Features */
      e("div", { className: "glass-panel", style: { padding: 28, borderRadius: 24 } },
        e("h3", { style: { fontSize: 18, fontWeight: 800, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 } }, "🛡️ Safety & Features"),
        e("div", { style: { display: "flex", flexDirection: "column", gap: 20 } },
          [
            { i: "🚨", t: "Emergency SOS", d: "The red button on the bottom right is for emergencies only. It alerts all nearby volunteers instantly." },
            { i: "🤖", t: "AI Wellness", d: "Our AI can call you to check if you're feeling okay. It detects distress and creates alerts automatically." },
            { i: "🪙", t: "CareCoins", d: "Reward volunteers with coins! It costs you nothing extra but helps them grow in the community." },
            { i: "📍", t: "GPS Support", d: "Always enable location services so volunteers don't get lost finding your home." }
          ].map(function (f) {
            return e("div", { key: f.t, style: { display: "flex", gap: 16 } },
              e("div", { style: { fontSize: 24, flexShrink: 0 } }, f.i),
              e("div", null,
                e("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, f.t),
                e("p", { style: { fontSize: 13, color: "#64748b", margin: 0 } }, f.d)
              )
            );
          })
        )
      )
    ),

    e("div", { className: "helpline-card" },
      e("h3", null, "📞 Still Need Help?"),
      e("p", null, "Our support team is available 24/7 to guide you through the software."),
      e("div", { className: "helpline-number" }, "1800-CARE-123"),
      e("p", null, "📧 support@careconnect.in")
    )
  );

  /* ── USER RULES PANEL ── */
  var USER_RULES = [
    { ico: "🤝", t: "Be Respectful", d: "Treat volunteers with respect and courtesy. They are community members giving their time to help you." },
    { ico: "✅", t: "Be Honest in Requests", d: "Only submit genuine requests. Do not misuse the platform for non-essential services or to waste volunteer time." },
    { ico: "📍", t: "Share Accurate Location", d: "Provide your correct address and enable GPS so volunteers can reach you without confusion or delays." },
    { ico: "⏰", t: "Be Available", d: "When a volunteer accepts your request, be present and reachable. Confirm delivery promptly through the app." },
    { ico: "⭐", t: "Rate Fairly", d: "Give honest star ratings and CareCoins after service. Fair ratings help maintain quality and motivate volunteers." },
    { ico: "🚨", t: "Use SOS Responsibly", d: "The SOS button is for genuine emergencies only. Misuse wastes emergency response capacity for others in real need." },
    { ico: "🔒", t: "Protect Your Account", d: "Never share your login credentials. Log out on shared devices. Report suspicious activity immediately." },
  ];
  var rulesPanel = showRules ? e("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 600, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 } },
    e("div", { style: { background: "#fff", borderRadius: 20, width: "100%", maxWidth: 500, maxHeight: "88vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,.25)" } },
      e("div", { style: { background: "linear-gradient(135deg,#0d1f3c,#1a56db)", padding: "20px 24px", borderRadius: "20px 20px 0 0", flexShrink: 0 } },
        e("div", { style: { fontSize: 26, marginBottom: 4 } }, "📋"),
        e("h2", { style: { fontSize: 18, fontWeight: 800, color: "#fff", margin: 0 } }, "User Rules & Guidelines"),
        e("p", { style: { fontSize: 12, color: "rgba(255,255,255,.75)", margin: "4px 0 0" } }, "CareConnect platform guidelines for users")
      ),
      e("div", { style: { overflowY: "auto", padding: "16px 24px", flex: 1 } },
        USER_RULES.map(function (r, i) {
          return e("div", { key: i, style: { display: "flex", gap: 12, padding: "11px 0", borderBottom: i < USER_RULES.length - 1 ? "1px solid #f1f5f9" : "none" } },
            e("div", { style: { fontSize: 20, flexShrink: 0, width: 28, textAlign: "center" } }, r.ico),
            e("div", null,
              e("div", { style: { fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 3 } }, r.t),
              e("p", { style: { fontSize: 12, color: "#64748b", lineHeight: 1.5, margin: 0 } }, r.d)
            )
          );
        })
      ),
      e("div", { style: { padding: "14px 24px", borderTop: "1px solid #f1f5f9", flexShrink: 0 } },
        e("button", {
          style: { width: "100%", padding: 11, border: "none", borderRadius: 10, background: "#1a56db", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" },
          onClick: function () { setShowRules(false); }
        }, "✅ Got it — Close")
      )
    )
  ) : null;

  /* ── USER SETTINGS PANEL ── */
  var settingsPanel = showSettings ? e("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 600, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 } },
    e("div", { style: { background: themeMode === "dark" ? "#0f172a" : "#fff", borderRadius: 20, width: "100%", maxWidth: 440, maxHeight: "88vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,.25)", border: themeMode === "dark" ? "1px solid rgba(148, 163, 184, 0.2)" : "none" } },
      /* Header */
      e("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px", borderBottom: themeMode === "dark" ? "1px solid rgba(148, 163, 184, 0.2)" : "1px solid #f1f5f9", flexShrink: 0 } },
        e("h2", { style: { fontSize: 17, fontWeight: 800, color: themeMode === "dark" ? "#f8fafc" : "#0f172a", margin: 0 } }, T.settings),
        e("button", { style: { background: "none", border: "none", fontSize: 20, color: themeMode === "dark" ? "#cbd5e1" : "#94a3b8", cursor: "pointer" }, onClick: function () { setShowSettings(false); } }, "✕")
      ),
      e("div", { style: { overflowY: "auto", padding: "16px 22px", flex: 1, display: "flex", flexDirection: "column", gap: 20, color: themeMode === "dark" ? "#e2e8f0" : "#0f172a" } },

        /* Profile section */
        e("div", { className: "stg-section" },
          e("div", { className: "stg-label" }, "👤 Account"),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Name"),
            e("span", { className: "stg-row-val" }, loggedUser.name || "—")
          ),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Email"),
            e("span", { className: "stg-row-val" }, loggedUser.email || "—")
          ),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Phone"),
            e("span", { className: "stg-row-val" }, loggedUser.phone || "Not set")
          ),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Location"),
            e("span", { className: "stg-row-val" }, loggedUser.location || "Not set")
          )
        ),

        /* Notifications */
        e("div", { className: "stg-section" },
          e("div", { className: "stg-label" }, "🔔 Notifications"),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Notification Sound"),
            e("label", { className: "stg-toggle" },
              e("input", {
                type: "checkbox", checked: notifSound, onChange: function (ev) {
                  setNotifSound(ev.target.checked);
                  localStorage.setItem("u_notif_sound", ev.target.checked ? "on" : "off");
                }
              }),
              e("span", { className: "stg-toggle-track" })
            )
          )
        ),

        /* Display */
        e("div", { className: "stg-section" },
          e("div", { className: "stg-label" }, "🎨 Display"),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Theme"),
            e("label", { className: "stg-toggle" },
              e("input", {
                type: "checkbox", checked: themeMode === "dark", onChange: function (ev) {
                  setThemeMode(ev.target.checked ? "dark" : "light");
                }
              }),
              e("span", { className: "stg-toggle-track" })
            )
          ),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Font Size"),
            e("select", {
              className: "stg-select", value: fontSize, onChange: function (ev) {
                setFontSize(ev.target.value);
                localStorage.setItem("u_fontsize", ev.target.value);
              }
            },
              e("option", { value: "Small" }, "Small"),
              e("option", { value: "Medium" }, "Medium"),
              e("option", { value: "Large" }, "Large")
            )
          ),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Language"),
            e("select", {
              className: "stg-select", value: language, onChange: function (ev) {
                setLanguage(ev.target.value);
                localStorage.setItem("u_language", ev.target.value);
              }
            },
              e("option", { value: "English" }, "English"),
              e("option", { value: "Hindi" }, "हिंदी"),
              e("option", { value: "Kannada" }, "ಕನ್ನಡ"),
              e("option", { value: "Tamil" }, "தமிழ்")
            )
          ),

          /* Performance section */
          e("div", { className: "stg-section" },
            e("div", { className: "stg-label" }, "⚡ Performance"),
            e("div", { className: "stg-row" },
              e("div", null,
                e("span", { className: "stg-row-title" }, "Safe Mode (Reduce Blur)"),
                e("div", { style: { fontSize: 11, color: themeMode === "dark" ? "#94a3b8" : "#64748b" } }, "Recommended for older devices")
              ),
              e("label", { className: "stg-toggle" },
                e("input", {
                  type: "checkbox", checked: safeMode, onChange: function (ev) {
                    setSafeMode(ev.target.checked);
                  }
                }),
                e("span", { className: "stg-toggle-track" })
              )
            )
          )
        ),

        /* Subscription */
        e("div", { className: "stg-section" },
          e("div", { className: "stg-label" }, T.subscription),
          e("div", { className: "stg-row" },
            e("span", { className: "stg-row-title" }, "Current Plan"),
            e("span", { className: "stg-row-val", style: { color: "#1a56db", fontWeight: 700 } }, planName.charAt(0).toUpperCase() + planName.slice(1))
          ),
          e("button", { className: "stg-btn-primary", onClick: function () { setShowSettings(false); navigate("/subscription"); } },
            "Manage Subscription →"
          )
        ),

        /* Danger zone */
        e("div", { className: "stg-section stg-danger" },
          e("div", { className: "stg-label" }, "⚠️ Account"),
          e("button", { className: "stg-btn-danger", onClick: function () { setShowSettings(false); logout(); } },
            "🚪 Logout from CareConnect"
          )
        )
      )
    )
  ) : null;

  /* ── RENDER ── */
  return e("div", { className: "app-shell" },
    chatModal,
    rulesPanel,
    settingsPanel,
    notifPanel,
    e(RateModal, { open: showRate, T: T, onClose: function () { setShowRate(false); }, onSubmit: doRate }),
    e(RequestModal, { open: showForm, T: T, initCat: formCat, isLocked: formLocked, userLocation: loggedUser.location || "", onClose: function () { setShowForm(false); }, onSuccess: load }),
    topbar,
    e("div", { className: "app-body" },
      page === "home" ? homePage :
        page === "history" ? histPage :
          helpPage
    ),
    e(SOSButton, null)
  );
}

export default Dashboard;