/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api.js";
import { AuthContext } from "../context/AuthContext.js";
import { io } from "socket.io-client";



import "../styles/Volunteer.css";
var e = React.createElement;

/* ── Inject scoped CSS once ─────────────────────────────────────────────── */

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function av(name,size){
  var COLS=["#2563eb","#7c3aed","#059669","#dc2626","#d97706","#0891b2"];
  var bg=COLS[(name||"?").charCodeAt(0)%COLS.length];
  var ini=(name||"?").trim().split(" ").slice(0,2).map(function(w){return(w[0]||"").toUpperCase();}).join("")||"?";
  return e("div",{className:"vd-av",style:{width:size,height:size,background:bg,fontSize:Math.round(size*.38),fontWeight:800}},ini);
}
function catIco(cat) {
  var m = { Grocery: "🛒", Medical: "💊", Tutoring: "📚", Transport: "🚗", Companion: "🤝", Wellness: "🤖", Other: "📋" };
  return m[cat] || "📋";
}
function stt(status){
  var m={"open":"#f59e0b","in-progress":"#3b82f6","delivered":"#8b5cf6","completed":"#22c55e"};
  return e("span",{className:"vd-sbadge",style:{background:m[status]||"#94a3b8"}},status);
}
function utag(u){
  var mp={critical:{b:"#fee2e2",c:"#dc2626"},high:{b:"#ffedd5",c:"#c2410c"},medium:{b:"#fef9c3",c:"#a16207"},low:{b:"#dcfce7",c:"#16a34a"}};
  var s=mp[(u||"low").toLowerCase()]||mp.low;
  return e("span",{className:"vd-tag",style:{background:s.b,color:s.c,fontWeight:800,letterSpacing:0.5}},(u||"low").toUpperCase());
}

/* ══════════════════════════════════════════════════════════════════════════ */
function VolunteerDashboard(){
  // Normalize category for flexible matching
  function normalizeCategory(cat) {
    if (!cat) return "Other";
    var c = cat.toLowerCase();
    if (c.includes("wellness")) return "Wellness";
    if (c.includes("medical")) return "Medical";
    if (c.includes("grocery")) return "Grocery";
    if (c.includes("tutor")) return "Tutoring";
    if (c.includes("transport")) return "Transport";
    if (c.includes("clean")) return "Cleaning";
    if (c.includes("companion")) return "Companion";
    return "Other";
  }

  // Render CareCoinWallet card at the top of the dashboard
  // Place this before the rest of the dashboard content
  // Render CareCoinWallet card inline in the main return instead of assigning to unused variable
  // ...existing code...
  // CareCoinWallet card for volunteer dashboard
  function impactHero() {
    var name = (profile && profile.name) || "Friend";
    return e("div", { className: "vd-cc-hero" },
      e("div", { className: "vd-cc-hero-glow" }),
      e("h1", { className: "vd-cc-hero-title" }, "Hello, " + name + "! 👋"),
      e("p", { className: "vd-cc-hero-sub" }, "You're making a real difference in your community. Ready to help someone today?"),
      e("div", { className: "vd-cc-impact-row" },
        e("div", { className: "vd-cc-impact-item" },
          e("div", { style: { fontSize: 24 } }, "✅"),
          e("div", null,
            e("div", { className: "vd-cc-impact-val" }, perf.completed_tasks),
            e("div", { className: "vd-cc-impact-lbl" }, "Tasks Completed")
          )
        ),
        e("div", { className: "vd-cc-impact-item", style: { cursor: "pointer" }, onClick: function() { navigate("/carecoinwallet"); } },
          e("div", { style: { fontSize: 24 } }, "🪙"),
          e("div", null,
            e("div", { className: "vd-cc-impact-val" }, perf.carecoins),
            e("div", { className: "vd-cc-impact-lbl" }, "CareCoins Earned")
          )
        ),
        e("div", { className: "vd-cc-impact-item" },
          e("div", { style: { fontSize: 24 } }, "⭐"),
          e("div", null,
            e("div", { className: "vd-cc-impact-val" }, perf.rating || "5.0"),
            e("div", { className: "vd-cc-impact-lbl" }, "Volunteer Rating")
          )
        )
      )
    );
  }
  var authCtx=useContext(AuthContext);
  var navigate=useNavigate();
  var menuRef=useRef(null);

  var [pending,   setPending]   = useState([]);
  // Ensure all standard categories are available in the filter (persistent options)
  var allCategories = ["All", "Grocery", "Medical", "Tutoring", "Transport", "Companion", "Other", "Wellness"];
  // Include any additional normalized categories from requests (for future-proofing)
  Array.from(new Set(pending.map(function(r){ return normalizeCategory(r.category); }))).forEach(function(c){
    if(c && c !== "All" && !allCategories.includes(c)) allCategories.push(c);
  });
  var [myTasks,   setMyTasks]   = useState([]);
  var [sos,       setSos]       = useState([]);
  var [perf,      setPerf]      = useState({rating:0,completed_tasks:0,carecoins:0});
  var [profile,   setProfile]   = useState(null);
  var [notifs,    setNotifs]    = useState([]);
  var [unread,    setUnread]    = useState(0);
  var [sub,       setSub]       = useState(null);
  var [tab,       setTab]       = useState("home");
  var [menuOpen,  setMenuOpen]  = useState(false);
  var [showN,     setShowN]     = useState(false);
  var [loading,   setLoading]   = useState(true);
  var [toast,     setToast]     = useState("");
  var [upgLoading,setUpgLoading]= useState(false);
  /* Filter state */
  var [filterCat,     setFilterCat]     = useState("All");
  var [filterUrg,     setFilterUrg]     = useState("All");
  /* rulesAccepted stored in localStorage — no state needed */
  var [showVolRules,   setShowVolRules]   = useState(false);
  var [showVolSettings,setShowVolSettings]= useState(false);
  var [volNotifSound,  setVolNotifSound]  = useState(function(){ return localStorage.getItem("v_notif_sound")!=="off"; });
  var [volLanguage,    setVolLanguage]    = useState(function(){ return localStorage.getItem("v_language")||"English"; });
  var [volFontSize,    setVolFontSize]    = useState(function(){ return localStorage.getItem("v_fontsize")||"Medium"; });
  var [volThemeMode,   setVolThemeMode]   = useState(function(){ return localStorage.getItem("v_theme_mode") || "light"; });
  var [volSafeMode,    setVolSafeMode]    = useState(function(){ return localStorage.getItem("safe_mode") === "on"; });

  var [chatOpen, setChatOpen] = useState(false);
  var [chatReqId, setChatReqId] = useState(null);
  var [chatMsgs, setChatMsgs] = useState([]);
  var [chatInput, setChatInput] = useState("");
  var [chatError, setChatError] = useState("");
  var [chatSending, setChatSending] = useState(false);
  var socketRef = useRef(null);
  var chatEndRef = useRef(null);
  var activeChatReqIdRef = useRef(null);

  /* Apply Safe Mode */
  useEffect(function(){
    if(volSafeMode) document.body.classList.add("safe-mode");
    else document.body.classList.remove("safe-mode");
    localStorage.setItem("safe_mode", volSafeMode ? "on" : "off");
  },[volSafeMode]);

  useEffect(function(){
    if (volThemeMode === "dark") document.body.classList.add("theme-dark");
    else document.body.classList.remove("theme-dark");
    localStorage.setItem("v_theme_mode", volThemeMode);
  }, [volThemeMode]);

  /* ── Full volunteer translations ── */
  var VLANG = {
    English:{
      home:"🏠 Home", history:"📋 History", howItWorks:"🙋 How It Works",
      subscription:"💳 Subscription", profile:"👤 My Profile",
      rules:"📋 Volunteer Rules", settings:"⚙️ Settings", logout:"🚪 Logout",
      pendingRequests:"📋 Pending Requests", myTasks:"📌 My Tasks",
      emergencyAlerts:"Emergency Alerts", noOpenRequests:"✅ No open requests right now.",
      noMatchFilter:"No requests match your filter.",
      noActiveTasks:"No active tasks. Accept a request to start helping.",
      loading:"Loading…", notifications:"🔔 Notifications", noNotifs:"No notifications yet.",
      rating:"Rating", completed:"Completed", carecoins:"CareCoins", pending:"Pending",
      allCategories:"📂 All Categories", allUrgency:"⚡ All Urgency",
      critical:"🔴 Critical", high:"🟠 High", medium:"🟡 Medium", low:"🟢 Low",
      clear:"✕ Clear", accept:"✅ Accept", reject:"✖ Reject",
      openInMaps:"🗺️ Open in Google Maps", navigateMaps:"🗺️ Navigate in Google Maps",
      locationNotShared:"📍 Location not shared by user",
      deliverTo:"Deliver to:", markDelivered:"📦 Mark as Delivered",
      waitingConfirm:"⏳ Waiting for User Confirmation",
      unknownUser:"Unknown User", unknown:"Unknown",
      volunteerPortal:"💛 Volunteer Portal", chatTitle:"💬 Chat with User"
    },
    Hindi:{
      home:"🏠 होम", history:"📋 इतिहास", howItWorks:"🙋 कैसे काम करता है",
      subscription:"💳 सदस्यता", profile:"👤 मेरी प्रोफ़ाइल",
      rules:"📋 नियम", settings:"⚙️ सेटिंग्स", logout:"🚪 लॉगआउट",
      pendingRequests:"📋 लंबित रिक्वेस्ट", myTasks:"📌 मेरे कार्य",
      emergencyAlerts:"आपातकालीन अलर्ट", noOpenRequests:"✅ अभी कोई खुली रिक्वेस्ट नहीं।",
      noMatchFilter:"कोई रिक्वेस्ट फ़िल्टर से मेल नहीं खाती।",
      noActiveTasks:"कोई सक्रिय कार्य नहीं। मदद शुरू करने के लिए एक रिक्वेस्ट स्वीकार करें।",
      loading:"लोड हो रहा है…", notifications:"🔔 सूचनाएं", noNotifs:"अभी कोई सूचना नहीं।",
      rating:"रेटिंग", completed:"पूर्ण", carecoins:"केयरकॉइन्स", pending:"लंबित",
      allCategories:"📂 सभी श्रेणियां", allUrgency:"⚡ सभी तात्कालिकता",
      critical:"🔴 गंभीर", high:"🟠 उच्च", medium:"🟡 मध्यम", low:"🟢 कम",
      clear:"✕ साफ करें", accept:"✅ स्वीकार करें", reject:"✖ अस्वीकार करें",
      openInMaps:"🗺️ Google Maps में खोलें", navigateMaps:"🗺️ Google Maps में नेविगेट करें",
      locationNotShared:"📍 उपयोगकर्ता ने स्थान साझा नहीं किया",
      deliverTo:"यहाँ डिलीवर करें:", markDelivered:"📦 डिलीवर हो गया",
      waitingConfirm:"⏳ उपयोगकर्ता की पुष्टि का इंतजार",
      unknownUser:"अज्ञात उपयोगकर्ता", unknown:"अज्ञात",
      volunteerPortal:"💛 स्वयंसेवक पोर्टल", chatTitle:"💬 उपयोगकर्ता से चैट करें"
    },
    Kannada:{
      home:"🏠 ಮನೆ", history:"📋 ಇತಿಹಾಸ", howItWorks:"🙋 ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
      subscription:"💳 ಚಂದಾದಾರಿಕೆ", profile:"👤 ನನ್ನ ಪ್ರೊಫೈಲ್",
      rules:"📋 ನಿಯಮಗಳು", settings:"⚙️ ಸೆಟ್ಟಿಂಗ್ಗಳು", logout:"🚪 ಲಾಗ್ ಔಟ್",
      pendingRequests:"📋 ಬಾಕಿ ವಿನಂತಿಗಳು", myTasks:"📌 ನನ್ನ ಕಾರ್ಯಗಳು",
      emergencyAlerts:"ತುರ್ತು ಎಚ್ಚರಿಕೆಗಳು", noOpenRequests:"✅ ಈಗ ಯಾವುದೇ ತೆರೆದ ವಿನಂತಿಗಳಿಲ್ಲ.",
      noMatchFilter:"ಯಾವುದೇ ವಿನಂತಿ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.",
      noActiveTasks:"ಸಕ್ರಿಯ ಕಾರ್ಯಗಳಿಲ್ಲ. ಸಹಾಯ ಪ್ರಾರಂಭಿಸಲು ವಿನಂತಿ ಸ್ವೀಕರಿಸಿ.",
      loading:"ಲೋಡ್ ಆಗುತ್ತಿದೆ…", notifications:"🔔 ಅಧಿಸೂಚನೆಗಳು", noNotifs:"ಇನ್ನು ಅಧಿಸೂಚನೆಗಳಿಲ್ಲ.",
      rating:"ರೇಟಿಂಗ್", completed:"ಪೂರ್ಣ", carecoins:"ಕೇರ್‌ಕಾಯಿನ್ಸ್", pending:"ಬಾಕಿ",
      allCategories:"📂 ಎಲ್ಲ ವರ್ಗಗಳು", allUrgency:"⚡ ಎಲ್ಲ ತುರ್ತು",
      critical:"🔴 ತುರ್ತು", high:"🟠 ಹೆಚ್ಚು", medium:"🟡 ಮಧ್ಯಮ", low:"🟢 ಕಡಿಮೆ",
      clear:"✕ ತೆರವು", accept:"✅ ಸ್ವೀಕರಿಸಿ", reject:"✖ ನಿರಾಕರಿಸಿ",
      openInMaps:"🗺️ Google Maps ನಲ್ಲಿ ತೆರೆಯಿರಿ", navigateMaps:"🗺️ Google Maps ನಲ್ಲಿ ನ್ಯಾವಿಗೇಟ್ ಮಾಡಿ",
      locationNotShared:"📍 ಬಳಕೆದಾರರು ಸ್ಥಳ ಹಂಚಿಕೊಂಡಿಲ್ಲ",
      deliverTo:"ಇಲ್ಲಿ ತಲುಪಿಸಿ:", markDelivered:"📦 ತಲುಪಿಸಲಾಗಿದೆ",
      waitingConfirm:"⏳ ಬಳಕೆದಾರರ ದೃಢೀಕರಣಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ",
      unknownUser:"ಅಜ್ಞಾತ ಬಳಕೆದಾರ", unknown:"ಅಜ್ಞಾತ",
      volunteerPortal:"💛 ಸ್ವಯಂಸೇವಕ ಪೋರ್ಟಲ್", chatTitle:"💬 ಬಳಕೆದಾರರೊಂದಿಗೆ ಚಾಟ್ ಮಾಡಿ"
    },
    Tamil:{
      home:"🏠 முகப்பு", history:"📋 வரலாறு", howItWorks:"🙋 எப்படி வேலை செய்கிறது",
      subscription:"💳 சந்தா", profile:"👤 என் சுயவிவரம்",
      rules:"📋 விதிகள்", settings:"⚙️ அமைப்புகள்", logout:"🚪 வெளியேறு",
      pendingRequests:"📋 நிலுவை கோரிக்கைகள்", myTasks:"📌 என் பணிகள்",
      emergencyAlerts:"அவசர எச்சரிக்கைகள்", noOpenRequests:"✅ இப்போது திறந்த கோரிக்கைகள் இல்லை.",
      noMatchFilter:"எந்த கோரிக்கையும் வடிகட்டியுடன் பொருந்தவில்லை.",
      noActiveTasks:"செயலில் பணிகள் இல்லை. உதவ ஒரு கோரிக்கையை ஏற்றுக்கொள்ளுங்கள்.",
      loading:"ஏற்றுகிறது…", notifications:"🔔 அறிவிப்புகள்", noNotifs:"இன்னும் அறிவிப்புகள் இல்லை.",
      rating:"மதிப்பீடு", completed:"முடிந்தது", carecoins:"கேர்காயின்ஸ்", pending:"நிலுவை",
      allCategories:"📂 அனைத்து வகைகள்", allUrgency:"⚡ அனைத்து அவசரம்",
      critical:"🔴 அவசரம்", high:"🟠 அதிகம்", medium:"🟡 நடுத்தரம்", low:"🟢 குறைவு",
      clear:"✕ அழி", accept:"✅ ஏற்றுக்கொள்", reject:"✖ நிராகரி",
      openInMaps:"🗺️ Google Maps இல் திற", navigateMaps:"🗺️ Google Maps இல் செல்",
      locationNotShared:"📍 பயனர் இடத்தை பகிரவில்லை",
      deliverTo:"இங்கு வழங்கு:", markDelivered:"📦 வழங்கப்பட்டது",
      waitingConfirm:"⏳ பயனர் உறுதிப்படுத்தலுக்காக காத்திருக்கிறது",
      unknownUser:"அறியாத பயனர்", unknown:"அறியாத",
      volunteerPortal:"💛 தன்னார்வலர் போர்டல்", chatTitle:"💬 பயனருடன் அரட்டை"
    },
  };
  var VT = VLANG[volLanguage] || VLANG.English;
  var [showRules,     setShowRules]     = useState(function(){
    return localStorage.getItem("vol_rules_accepted") !== "yes";
  });
  var [rulesChecked,  setRulesChecked]  = useState(false);

  /* close menu on outside click */
  useEffect(function(){
    function h(ev){if(menuRef.current&&!menuRef.current.contains(ev.target))setMenuOpen(false);}
    document.addEventListener("mousedown",h);
    return function(){document.removeEventListener("mousedown",h);};
  },[]);

  /* Apply font size */
  useEffect(function(){
    var sizeMap={Small:"13px",Medium:"15px",Large:"17px"};
    document.documentElement.style.fontSize=sizeMap[volFontSize]||"15px";
    return function(){document.documentElement.style.fontSize="";};
  },[volFontSize]);

  function loadAll(){
    // Insert CareCoinWallet card at the top of the main container
    // Find the main container div and insert careCoinSection at the top
    // Example:
    // return e("div", { className: "vd-main" },
    //   careCoinSection,
    //   ...rest of dashboard...
    // );
    var stored = null;
    try { stored = JSON.parse(localStorage.getItem("user")||"null"); } catch(_){}
    if (!stored || stored.role !== "volunteer") { setLoading(false); return; }
    setLoading(true);
    Promise.allSettled([
      API.get("/volunteer/requests"),
      API.get("/volunteer/my-tasks"),
      API.get("/volunteer/sos"),
      API.get("/volunteer/performance"),
      API.get("/volunteer/profile"),
      API.get("/volunteer/notifications/unread"),
      API.get("/subscription/my"),
    ]).then(function(r){
      function v(x,fb){return x.status==="fulfilled"?(x.value.data||fb):fb;}
      setPending(v(r[0],[]));setMyTasks(v(r[1],[]));setSos(v(r[2],[]));
      setPerf(v(r[3],{rating:0,completed_tasks:0,carecoins:0}));
      setProfile(v(r[4],null));
      setUnread((v(r[5],{count:0})).count||0);
      setSub(v(r[6],{plan:"free",features:{tasks_per_month:5}}));
    }).finally(function(){setLoading(false);});
  }
  useEffect(function(){
    if (window.Notification && Notification.permission !== "granted" && Notification.permission !== "denied") {
      Notification.requestPermission();
    }
    loadAll();
    /* Fast poll: check unread count every 5 s → instant bell update + toast + Push Notif */
    var prevUnread = 0;
    var ivFast = setInterval(function(){
      var s=null; try{s=JSON.parse(localStorage.getItem("user")||"null");}catch(_){}
      if(!s||s.role!=="volunteer") return;
      API.get("/volunteer/notifications/unread").then(function(r){
        var cnt = (r.data||{}).count || 0;
        if(cnt > prevUnread && prevUnread >= 0){
          toast_("🔔 "+cnt+" new notification"+(cnt>1?"s":"")+"! Tap the bell to view.");
          if (window.Notification && Notification.permission === "granted") {
            let nInfo = new Notification("CareConnect Volunteer", { body: "You have " + (cnt - prevUnread) + " new notification(s)." });
            nInfo.onclick = function() { window.focus(); setShowN(true); nInfo.close(); };
          }
        }
        prevUnread = cnt;
        setUnread(cnt);
      }).catch(function(){});
    }, 5000);
    /* Full data reload every 15 s so cards update too */
    var ivFull = setInterval(function(){ loadAll(); }, 15000);

    /* SOCKET.IO INIT */
    const proto = window.location.protocol;
    const host = window.location.hostname;
    const serverUrl = `${proto}//${host}:5000`; 
    socketRef.current = io(serverUrl);

    socketRef.current.on("receive_message", (msg) => {
      appendChatMessage(msg);
    });

    /* Live Location broadcast */
    var geoWatchId = null;
    if (navigator.geolocation) {
      geoWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!socketRef.current) return;
          // check if we have any active tasks
          setMyTasks((prevT) => {
            var activeIds = prevT.filter(t => t.status==="in-progress").map(t => t.id);
            activeIds.forEach(id => {
               socketRef.current.emit("update_location", {
                 req_id: id, lat: pos.coords.latitude, lng: pos.coords.longitude
               });
            });
            return prevT;
          });
        },
        console.error,
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }

    return function(){ 
      clearInterval(ivFast); clearInterval(ivFull); 
      if(geoWatchId) navigator.geolocation.clearWatch(geoWatchId);
      socketRef.current.disconnect(); 
    };
  },[]);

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

  function openN(){API.get("/volunteer/notifications").then(function(r){setNotifs(r.data||[]);setUnread(0);setShowN(true);}).catch(function(){});}
  function dismissNotif(id) {
    API.delete("/volunteer/notifications/" + id).then(function() {
      setNotifs(function(prev) { return prev.filter(function(n) { return n.id !== id; }); });
    }).catch(function(e) { console.error("Failed to dismiss", e); });
  }
  function toast_(m){setToast(m);setTimeout(function(){setToast("");},3200);}
  function goTab(t){setTab(t);setMenuOpen(false);}
  function logout(){authCtx.logout();navigate("/login");}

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

  function accept(id){
    API.put("/volunteer/accept/"+id)
      .then(function(){toast_("✅ Accepted! User notified.");loadAll();})
      .catch(function(er){toast_("❌ "+(er.response&&er.response.data?er.response.data.msg:"Error accepting"));});
  }
  function reject(id){
    API.put("/volunteer/reject/"+id)
      .then(function(){toast_("Request rejected.");loadAll();})
      .catch(function(er){toast_("❌ "+(er.response&&er.response.data?er.response.data.msg:"Error rejecting"));});
  }
  function deliver(id){
    API.put("/volunteer/delivered/"+id)
      .then(function(){toast_("📦 Marked delivered! Waiting for user confirmation.");loadAll();})
      .catch(function(er){toast_("❌ "+(er.response&&er.response.data?er.response.data.msg:"Error"));});
  }
  function upgradePlan(plan){
    setUpgLoading(true);
    API.post("/subscription/upgrade",{plan:plan})
      .then(function(r){setSub(r.data);toast_("🎉 Upgraded to "+plan+" plan!");})
      .catch(function(){toast_("❌ Upgrade failed");})
      .finally(function(){setUpgLoading(false);});
  }

  var active    = myTasks.filter(function(t){return t.status==="in-progress";});
  var delivered = myTasks.filter(function(t){return t.status==="delivered";});
  var history   = myTasks.filter(function(t){return t.status==="completed";});
  var currPlan  = sub?(sub.plan||"free"):"free";

  // Apply filters to pending
  var filteredPending = pending.filter(function(r){
    var normCat = normalizeCategory(r.category);
    var catOk = filterCat === "All" || normCat === filterCat;
    var urgOk = filterUrg === "All" || r.urgency === filterUrg;
    return catOk && urgOk;
  });

  /* ── TOPBAR ─────────────────────────────────────────────────────────────── */
  var MENU_ITEMS=[{k:"home",l:VT.home},{k:"history",l:VT.history},{k:"help",l:VT.howItWorks},{k:"subscription",l:VT.subscription}];
  var EXTRA_ITEMS=[{k:"profile",l:VT.profile,fn:function(){setMenuOpen(false);navigate("/profile");}},{k:"rules",l:VT.rules,fn:function(){setShowVolRules(true);setMenuOpen(false);}},{k:"settings",l:VT.settings,fn:function(){setShowVolSettings(true);setMenuOpen(false);}}];

  var topbar=e("header",{className:"vd-top"},
    e("div",{className:"vd-top-left",ref:menuRef},
      e("button",{className:"vd-hbg"+(menuOpen?" open":""),onClick:function(){setMenuOpen(function(p){return!p;})}},
        e("span"),e("span"),e("span")
      ),
      menuOpen?e("div",{className:"vd-menu"},
        /* Profile mini card at top */
        profile?e("div",{className:"vd-prof-mini"},
          av(profile.name||"V",38),
          e("div",null,
            e("div",{className:"vd-prof-mini-name"},profile.name||"Volunteer"),
            profile.phone?e("div",{className:"vd-prof-mini-meta"},"📞 ",profile.phone):null,
            profile.location?e("div",{className:"vd-prof-mini-meta"},"📍 ",profile.location):null
          )
        ):null,
        MENU_ITEMS.map(function(m){return e("button",{key:m.k,className:"vd-mi"+(tab===m.k?" act":""),onClick:function(){goTab(m.k);}},m.l);}),
        e("div",{style:{height:1,background:"#f1f5f9",margin:"2px 0"}}),
        EXTRA_ITEMS.map(function(m){return e("button",{key:m.k,className:"vd-mi",onClick:m.fn},m.l);}),
        e("button",{className:"vd-mi lo",onClick:logout},VT.logout)
      ):null
    ),
    e("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
      e("button", {
        style: { 
          background: "rgba(255,255,255,0.15)", border: "none", color: "#fff",
          borderRadius: 8, padding: "4px 8px", cursor: "pointer", 
          fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 4
        },
        onClick: function() { navigate("/"); }
      }, "🏠 Home"),
      e("span",{className:"vd-top-title"},VT.volunteerPortal)
    ),

    e("button",{className:"vd-bell",onClick:openN},"🔔",unread>0?e("span",{className:"vd-badge"},unread):null)
  );

  /* ── NOTIFICATION PANEL ─────────────────────────────────────────────────── */
  var notifPanel=showN?e("div",{className:"vd-nov",onClick:function(){setShowN(false);}},
    e("div",{className:"vd-np",onClick:function(ev){ev.stopPropagation();}},
      e("div",{className:"vd-nph"},e("h3",null,VT.notifications),e("button",{onClick:function(){setShowN(false);}},"✕")),
      notifs.length===0?e("p",{className:"vd-empty",style:{padding:20}},VT.noNotifs)
        :notifs.map(function(n){
            return e("div",{key:n.id,className:"notif-item"+(n.is_read?"":" unread"), style:{cursor:"pointer"}, onClick:function(){ setShowN(false); if(n.message&&n.message.includes("New")){goTab("home");}else{goTab("history");} dismissNotif(n.id); } },
              e("div", { className: "notif-icon" }, "🔔"),
              e("div", { className: "notif-content" },
                e("p", { className: "notif-text" }, n.message),
                e("span", { className: "notif-time" }, new Date(n.sent_at).toLocaleString())
              ),
              e("label", { className: "notif-check-wrapper", title: "Mark as read", onClick: function(ev) { ev.stopPropagation(); } },
                e("input", { type: "checkbox", className: "notif-checkbox", onChange: function() { dismissNotif(n.id); } }),
                e("span", { className: "notif-checkmark" })
              )
            );
          })
    )
  ):null;

  /* ── REQUEST CARD (Pending) ─────────────────────────────────────────────── */
  function reqCard(r){
    var normCat = normalizeCategory(r.category);
    var requesterName = r.requester || r.requester_name || r.requester_email || VT.unknownUser;
    
    return e("div",{key:r.id,className:"vd-card vd-cc-card"},
      e("div",{className:"vd-card-user"},
        av(requesterName, 42),
        e("div",null,
          e("div",{className:"vd-uname",style:{fontSize:15,fontWeight:800}},requesterName),
          e("div",{className:"vd-cc-cat-tag",style:{marginTop:4}},
            e("span",null,catIco(normCat)),
            e("span",null,normCat)
          )
        ),
        r.urgency==="critical" ? e("div",{className:"vd-cc-priority-blink",style:{marginLeft:"auto",fontSize:20}},"🚨") : null
      ),
      e("div",{className:"vd-ctitle",style:{fontSize:16,fontWeight:700,marginTop:12,marginBottom:8}},r.title||"Request #"+r.id),
      e("p",{className:"vd-cdesc",style:{fontSize:13,lineHeight:1.5,color:"#475569",marginBottom:12}},r.description),
      e("div",{className:"vd-tags",style:{marginBottom:14}},
        utag(r.urgency)
      ),
      e("div",{className:"vd-cc-btn-group"},
        e("button",{className:"vd-btn acc",style:{padding:"10px",fontSize:13,fontWeight:800},onClick:function(){accept(r.id);}},VT.accept),
        e("button",{className:"vd-btn rej",style:{padding:"10px",fontSize:13,fontWeight:700},onClick:function(){reject(r.id);}},VT.reject)
      )
    );
  }

  /* ── ACTIVE TASK CARD ───────────────────────────────────────────────────── */
  function taskCard(t){
    var mapsUrl = t.maps_url || (t.latitude&&t.longitude
      ? "https://www.google.com/maps?q="+t.latitude+","+t.longitude
      : null);
    var requesterName = t.requester || t.requester_name || t.requester_email || VT.unknown;
    var requesterPhone = t.requester_phone || t.phone || "Not provided";
    var requesterLoc = t.requester_loc || t.location || "";
    var isAuto = t.source === "wellness" || t.source === "twilio";
    var normCat = normalizeCategory(t.category);
    
    return e("div",{key:t.id,className:"vd-card vd-cc-card"},
      e("div",{className:"vd-card-user"},
        av(requesterName, 42),
        e("div",null,
          e("div",{className:"vd-uname",style:{fontSize:15,fontWeight:800}},requesterName),
          e("div",{style:{marginTop:4}},stt(t.status))
        ),
        e("div",{className:"vd-cc-cat-tag",style:{marginLeft:"auto"}},
          e("span",null,catIco(normCat))
        )
      ),
      e("div",{className:"vd-ctitle",style:{fontSize:16,fontWeight:700,marginTop:12,marginBottom:8}},t.title||"Task #"+t.id),
      t.description ? e("p",{className:"vd-cdesc",style:{fontSize:13,lineHeight:1.5,color:"#334155",marginBottom:12,padding:"10px",background:"#f8fafc",borderRadius:"8px",border:"1px solid #e2e8f0"}},
        e("strong", {style:{display:"block",marginBottom:4,color:"#0f172a"}}, "Order Details:"), t.description) : null,
      e("div",{style:{marginBottom:12}},
        requesterPhone?e("div",{className:"vd-info-row",style:{fontSize:13,color:"#475569"}},"📞 "+requesterPhone):null,
        requesterLoc ?e("div",{className:"vd-info-row",style:{fontSize:13,color:"#475569",marginTop:4}},"📍 "+requesterLoc):null,
        t.delivery_address ? e("div",{className:"vd-info-row",style:{fontSize:13,color:"#475569",marginTop:4}},"🏠 "+VT.deliverTo+" "+t.delivery_address):null
      ),
      mapsUrl
        ? e("div",{className:"vd-loc-row",style:{background:"#f8fafc",padding:10,borderRadius:10,marginBottom:12,display:"flex",alignItems:"center",justifyContent:"space-between"}},
            e("span",{style:{fontSize:12,fontWeight:600,color:"#64748b"}},"📍 User Location"),
            e("button",{className:"vd-maps-btn",
              style:{padding:"5px 12px",fontSize:11,borderRadius:6},
              onClick:function(ev){ev.stopPropagation();window.open(mapsUrl,"_blank");}},
              VT.navigateMaps)
          )
        : null,
      isAuto
        ? e("div",{className:"vd-auto-tag",style:{textAlign:"center",padding:8,background:"#f0f9ff",color:"#0369a1",borderRadius:8,fontSize:12,fontWeight:700}},"⚡ Auto-complete (Wellness/Twilio)")
        : e("div", {style:{display:"flex",gap:10,marginTop:8}},
            e("button",{className:"vd-btn",style:{flex:1,padding:12,fontSize:14,background:"#0f172a",fontWeight:800,color:"#fff"},onClick:function(){openChat(t.id);}},"💬 "+VT.chatTitle),
            e("button",{className:"vd-btn del",style:{flex:1,padding:12,fontSize:14,fontWeight:800},onClick:function(){deliver(t.id);}},VT.markDelivered)
          )
    );
  }

  /* ── DELIVERED (waiting for user) ──────────────────────────────────────── */
  function waitCard(t){
    return e("div",{key:t.id,className:"vd-wait-card"},
      e("div",{className:"vd-wait-title"},VT.waitingConfirm),
      e("div",{style:{fontSize:13,color:"#334155",marginBottom:3}},t.title||"Task #"+t.id),
      e("div",{style:{fontSize:12,color:"#64748b"}},"User: ",t.requester||VT.unknown),
      t.requester_phone?e("div",{style:{fontSize:12,color:"#64748b"}},"📞 ",t.requester_phone):null
    );
  }

  /* ══════════════════ HOME TAB ════════════════════════════════════════════ */
  var homeTab = e("div", null,
    impactHero(),
    /* STATS */
    e("div", { className: "vd-stats" },
      e("div", { className: "vd-sc vd-glass glass-animate delay-1" }, 
        e("div", { className: "vd-sc-ico", style: { color: "#3b82f6" } }, "📋"), 
        e("div", { className: "vd-sc-lbl" }, VT.pending), 
        e("div", { className: "vd-sc-val", style: { color: "#1d4ed8" } }, pending.length)
      ),
      e("div", { className: "vd-sc vd-glass glass-animate delay-2" }, 
        e("div", { className: "vd-sc-ico", style: { color: "#2563eb" } }, "📌"), 
        e("div", { className: "vd-sc-lbl" }, VT.myTasks), 
        e("div", { className: "vd-sc-val", style: { color: "#2563eb" } }, myTasks.length)
      ),
      e("div", { className: "vd-sc vd-glass glass-animate delay-3" }, 
        e("div", { className: "vd-sc-ico", style: { color: "#16a34a" } }, "🏆"), 
        e("div", { className: "vd-sc-lbl" }, VT.completed), 
        e("div", { className: "vd-sc-val", style: { color: "#16a34a" } }, perf.completed_tasks)
      )
    ),
    /* TWO COL */
    e("div", { className: "vd-grid" },
      /* LEFT — Pending */
      e("div", { className: "vd-panel" },
        e("div", { className: "vd-ph" }, VT.pendingRequests, e("span", { className: "vd-pbadge" }, filteredPending.length + "/" + pending.length)),
        /* Filter bar */
        e("div", { className: "vd-filter-bar" },
          e("select", { className: "vd-filter-sel", value: filterCat, onChange: function (ev) { setFilterCat(ev.target.value); } },
            allCategories.map(function (c) {
              return e("option", { key: c, value: c }, c);
            })
          ),
          e("select", { className: "vd-filter-sel", value: filterUrg, onChange: function (ev) { setFilterUrg(ev.target.value); } },
            e("option", { value: "All" }, VT.allUrgency),
            e("option", { value: "critical" }, VT.critical),
            e("option", { value: "high" }, VT.high),
            e("option", { value: "medium" }, VT.medium),
            e("option", { value: "low" }, VT.low)
          ),
          (filterCat !== "All" || filterUrg !== "All")
            ? e("button", { className: "vd-filter-clear", onClick: function () { setFilterCat("All"); setFilterUrg("All"); } }, VT.clear)
            : null
        ),
        loading ? e("p", { className: "vd-empty" }, VT.loading)
          : filteredPending.length === 0
            ? e("p", { className: "vd-empty" },
              pending.length > 0
                ? VT.noMatchFilter
                : VT.noOpenRequests)
            : e("div", { className: "vd-scroll" }, filteredPending.map(function (r) {
                // Highlight wellness check requests
                var normCat = normalizeCategory(r.category);
                var isWellness = normCat === "Wellness" || (r.title && r.title.toLowerCase().includes("wellness check"));
                return e("div", { key: r.id, style: isWellness ? { border: "2px solid #d97706", boxShadow: "0 0 8px #fde68a" } : undefined }, reqCard(r));
              }))
      ),
      /* RIGHT — Active + Waiting */
      e("div", { className: "vd-panel" },
        e("div", { className: "vd-ph" }, VT.myTasks, e("span", { className: "vd-pbadge" }, active.length + delivered.length)),
        loading ? e("p", { className: "vd-empty" }, VT.loading)
          : (active.length === 0 && delivered.length === 0) ? e("p", { className: "vd-empty" }, VT.noActiveTasks)
            : e("div", { className: "vd-scroll" },
              delivered.map(waitCard),
              active.map(taskCard)
            )
      )
    ),
    /* SOS */
    sos.length > 0 ? e("div", { className: "vd-sos" },
      e("div", { className: "vd-sos-hdr" }, e("span", { className: "vd-dot" }), VT.emergencyAlerts + " (" + sos.length + ")"),
      sos.map(function (a) {
        var mapsUrl = a.latitude && a.longitude ? "https://www.google.com/maps?q=" + a.latitude + "," + a.longitude : null;
        return e("div", { key: a.id, className: "vd-sos-item" },
          e("div", { className: "vd-sos-msg" }, a.message || "Emergency! I need help!"),
          e("div", { className: "vd-sos-row" }, "👤 ", a.user_name || VT.unknown),
          a.user_phone ? e("div", { className: "vd-sos-row" }, "📞 ", a.user_phone) : null,
          (a.latitude && a.longitude) ? e("div", { className: "vd-sos-row" }, "📍 Lat: ", parseFloat(a.latitude).toFixed(5), " Lng: ", parseFloat(a.longitude).toFixed(5)) : e("div", { className: "vd-sos-row" }, "📍 Location not available"),
          e("div", { className: "vd-sos-row" }, "🕐 ", new Date(a.created_at).toLocaleTimeString()),
          mapsUrl ? e("button", { className: "vd-sos-map-btn", onClick: function () { window.open(mapsUrl, "_blank"); } }, "🗺️ View on Google Maps") : null
        );
      })
    ) : null
  );

  /* ══════════════════ HISTORY TAB ═════════════════════════════════════════ */
  var histTab=e("div",null,
    e("button",{className:"vd-back-btn",onClick:function(){goTab("home");}},"← Back to Home"),
    e("h2",{className:"vd-htitle"},"📋 My Volunteer History"),
    history.length===0?e("p",{className:"vd-empty"},"No completed tasks yet.")
      :e("div",{className:"vd-hlist"},
          history.map(function(t){
            return e("div",{key:t.id,className:"vd-hcard"},
              e("div",{className:"vd-hcard-top"},
                e("div",{style:{display:"flex",alignItems:"center",gap:10}},
                  av(t.requester||"?",40),
                  e("div",null,
                    e("div",{style:{fontSize:14,fontWeight:700,color:"#1e293b"}},t.requester||VT.unknown),
                    e("div",{style:{fontSize:12,color:"#64748b"}},t.category||"")
                  )
                ),
                stt(t.status)
              ),
              e("div",{style:{fontSize:14,fontWeight:600,color:"#1e293b",margin:"8px 0 6px"}},t.title||"Task #"+t.id),
              t.rating
                ?e("div",{style:{fontSize:13,color:"#d97706",fontWeight:600}},"⭐".repeat(Math.round(t.rating))+" "+t.rating+"/5  |  🪙 "+(t.carecoins||0)+" CareCoins earned")
                :e("div",{style:{fontSize:12,color:"#94a3b8"}},"⏳ Awaiting user rating"),
              e("div",{style:{fontSize:11,color:"#94a3b8",marginTop:6}},new Date(t.created_at).toLocaleDateString())
            );
          })
        )
  );

  /* ══════════════════ HELP TAB ════════════════════════════════════════════ */
  var helpTab=e("div",null,
    e("button",{className:"vd-back-btn",onClick:function(){goTab("home");}},"← Back to Home"),
    e("h2",{className:"vd-htitle"},"How Volunteering Works"),
    e("div",{className:"vd-steps"},
      [{n:"1",h:"View Pending Requests",p:"All open user requests appear in Home → Pending Requests panel."},
       {n:"2",h:"Accept a Request",p:"Click Accept. The user is instantly notified you are helping them."},
       {n:"3",h:"Complete the Task",p:"Help the user. Click Mark Delivered when you have finished."},
       {n:"4",h:"User Confirms & Rates",p:"User confirms delivery, then gives you ⭐ stars and 🪙 CareCoins."},
      ].map(function(s,i,a){
        return e("div",{key:i,className:"vd-step",style:i===a.length-1?{borderBottom:"none"}:{}},
          e("div",{className:"vd-stepn"},s.n),
          e("div",null,e("div",{className:"vd-steph"},s.h),e("p",{className:"vd-stepp"},s.p))
        );
      })
    ),
    e("div",{className:"vd-helpline"},
      e("h3",{style:{fontSize:18,marginBottom:8}},"📞 Volunteer Support"),
      e("div",{className:"vd-hlnum"},"1800-CARE-123"),
      e("p",{style:{fontSize:13,opacity:.9}},"📧 volunteer@careconnect.in")
    )
  );

  /* ══════════════════ SUBSCRIPTION TAB ════════════════════════════════════ */
  var SUB_PLANS=[
    {id:"free",   icon:"🆓",name:"Free",   price:0,  tasks:"5 tasks/month",  coins:"No bonus"},
    {id:"premium",icon:"⭐",name:"Premium",price:199,tasks:"30 tasks/month", coins:"+20 CareCoins/mo",popular:true},
    {id:"gold",   icon:"🥇",name:"Gold",   price:499,tasks:"Unlimited",       coins:"+50 CareCoins/mo"},
  ];
  
  var currentPlanObj = SUB_PLANS.find(function(p){return p.id===currPlan;})||SUB_PLANS[0];
  
  var subTab=e("div",null,
    e("button",{className:"vd-back-btn",onClick:function(){goTab("home");}},"← Back to Home"),
    
    // Current plan banner
    e("div",{className:"vd-sub-banner"},
      e("div",{className:"vd-sub-banner-left"},
        e("div",{className:"vd-sub-banner-icon"},currentPlanObj.icon),
        e("div",{className:"vd-sub-banner-text"},
          e("h3",null,currentPlanObj.name),
          e("p",null,"Your current subscription plan")
        )
      ),
      e("div",{className:"vd-sub-banner-right"},
        e("div",{className:"vd-sub-banner-price"},"₹"+currentPlanObj.price),
        e("div",{className:"vd-sub-banner-subtext"},
          sub && sub.expires_at
            ? "Expires " + new Date(sub.expires_at).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })
            : currentPlanObj.id === "free" ? "No expiry" : "Active plan"
        )
      )
    ),
    
    // Section title
    e("div",{className:"vd-sub-title"},"Choose Your Plan"),
    
    // Info banner
    e("div",{className:"vd-sub-info-banner"},
      e("strong",null,"ℹ️ All accounts start on the Free plan automatically. Upgrade below to unlock more features.")
    ),
    
    // Plan cards
    e("div",{className:"vd-sub-grid"},
      SUB_PLANS.map(function(pl){
        var isCurr=currPlan===pl.id;
        return e("div",{key:pl.id,className:"vd-sub-card"+(isCurr?" curr":"")+(pl.popular&&!isCurr?" vd-sub-card-pop":"")},
          isCurr?e("div",{className:"vd-sub-tag vd-sub-tag-current"},"✓ Current"):pl.popular?e("div",{className:"vd-sub-tag vd-sub-tag-pop"},"🌟 Most Popular"):null,
          e("div",{className:"vd-sub-header"},
            e("div",{className:"vd-sub-icon"},pl.icon),
            e("div",{className:"vd-sub-name"},pl.name),
            pl.id!=="free"?e("div",{className:"vd-sub-subtext"},"Recommended"):null
          ),
          e("div",{className:"vd-sub-price-row"},
            pl.price===0?null:e("div",null,e("div",{className:"vd-sub-price-sym"},"₹"),e("div",{className:"vd-sub-price"},pl.price))
          ),
          e("ul",{className:"vd-sub-feat"},
            e("li",null,pl.tasks),
            e("li",null,"SOS Emergency Alerts"),
            e("li",{className:pl.coins.startsWith("+")?"":"disabled"},null,pl.coins),
            e("li",{className:pl.id!=="free"?"":"disabled"},null,"Priority task access")
          ),
          e("button",{className:"vd-sub-btn"+(isCurr?" curr":pl.id==="free"?" vd-sub-btn-free":pl.id==="premium"?" vd-sub-btn-premium":" vd-sub-btn-gold"),disabled:isCurr||upgLoading,
            onClick:function(){if(!isCurr)upgradePlan(pl.id);}},
            isCurr?"✓ Current Plan":upgLoading?"Processing…":"Get "+pl.name)
        );
      })
    ),
    
    // Comparison table
    e("div",{style:{marginTop:48}},
      e("h3",{style:{fontSize:18,fontWeight:800,color:"#0d1f3c",textAlign:"center",marginBottom:28}},"📊 Full Feature Comparison"),
      e("table",{className:"vd-sub-table"},
        e("thead",null,
          e("tr",null,
            e("th",null,"Feature"),
            e("th",null,"🆓 Free"),
            e("th",null,"⭐ Premium"),
            e("th",null,"🥇 Gold")
          )
        ),
        e("tbody",null,
          e("tr",null,
            e("td",null,"Monthly Requests"),
            e("td",{className:"feat-num"},"5"),
            e("td",{className:"feat-num"},"30"),
            e("td",{className:"feat-num"},"Unlimited")
          ),
          e("tr",null,
            e("td",null,"Service Categories"),
            e("td",{className:"feat-num"},"3"),
            e("td",{className:"feat-num"},"7"),
            e("td",{className:"feat-num"},"7")
          ),
          e("tr",null,
            e("td",null,"SOS Contacts"),
            e("td",{className:"feat-yes"},"✓"),
            e("td",{className:"feat-yes"},"✓"),
            e("td",{className:"feat-yes"},"✓")
          ),
          e("tr",null,
            e("td",null,"Priority Matching"),
            e("td",{className:"feat-no"},"✗"),
            e("td",{className:"feat-yes"},"✓"),
            e("td",{className:"feat-yes"},"✓ Highest")
          ),
          e("tr",null,
            e("td",null,"Tutoring & Transport"),
            e("td",{className:"feat-no"},"✗"),
            e("td",{className:"feat-yes"},"✓"),
            e("td",{className:"feat-yes"},"✓")
          ),
          e("tr",null,
            e("td",null,"CareCoins/Month"),
            e("td",{className:"feat-num"},"0"),
            e("td",{className:"feat-num"},"+20"),
            e("td",{className:"feat-num"},"+50")
          ),
          e("tr",null,
            e("td",null,"Dedicated Support"),
            e("td",{className:"feat-no"},"✗"),
            e("td",{className:"feat-no"},"✗"),
            e("td",{className:"feat-yes"},"✓")
          )
        )
      )
    ),
    
    // FAQ section
    e("div",{className:"vd-sub-faq"},
      e("h3",{className:"vd-sub-faq-title"},"❓ Frequently Asked Questions"),
      e("div",{className:"vd-sub-faq-grid"},
        e("div",{className:"vd-sub-faq-item"},
          e("div",{className:"vd-sub-faq-q"},"📋 Is Free really free?"),
          e("div",{className:"vd-sub-faq-a"},"Yes! Always free. You get 5 requests/month on Grocery, Medical and Companion services. Upgrade for more.")
        ),
        e("div",{className:"vd-sub-faq-item"},
          e("div",{className:"vd-sub-faq-q"},"🔄 Is payment recurring?"),
          e("div",{className:"vd-sub-faq-a"},"This is a demo project. No real payment is processed — everything is simulated for testing.")
        ),
        e("div",{className:"vd-sub-faq-item"},
          e("div",{className:"vd-sub-faq-q"},"📅 Can I downgrade?"),
          e("div",{className:"vd-sub-faq-a"},"Yes, downgrade anytime. Benefits continue until the billing period ends. You'll auto-downgrade to Free when it expires.")
        ),
        e("div",{className:"vd-sub-faq-item"},
          e("div",{className:"vd-sub-faq-q"},"⏰ When does my plan expire?"),
          e("div",{className:"vd-sub-faq-a"},"Paid plans last 30 days. You'll receive auto-downgrades when it expires to Free plan automatically.")
        )
      )
    ),
    
    e("p",{style:{fontSize:13,color:"#64748b",textAlign:"center",marginTop:8}},
      "🪙 CareCoins earned here can only be redeemed on the CareConnect platform.")
  );

  /* ══════════════════ PROFILE TAB ══════════════════════════════════════════ */
  var profTab=profile?e("div",null,
    e("button",{className:"vd-back-btn",onClick:function(){goTab("home");}},"← Back to Home"),
    e("h2",{className:"vd-htitle"},"👤 My Profile"),
    e("div",{className:"vd-prof-page"},
      e("div",{className:"vd-prof-hdr"},
        av(profile.name||"V",64),
        e("div",null,
          e("div",{style:{fontSize:20,fontWeight:700,color:"#1e293b",marginBottom:6}},profile.name||""),
          e("div",{style:{fontSize:14,color:"#64748b",marginBottom:4}},"📧 "+profile.email),
          profile.phone?   e("div",{style:{fontSize:14,color:"#64748b",marginBottom:4}},"📞 "+profile.phone):null,
          profile.location?e("div",{style:{fontSize:14,color:"#64748b"}},"📍 "+profile.location):null
        )
      ),
      e("div",{className:"vd-prof-stats"},
        e("div",{className:"vd-ps"},e("div",{className:"vd-psv",style:{color:"#d97706"}},perf.rating+"/5"),e("div",{className:"vd-psl"},VT.rating)),
        e("div",{className:"vd-ps"},e("div",{className:"vd-psv",style:{color:"#16a34a"}},perf.completed_tasks),e("div",{className:"vd-psl"},VT.completed)),
        e("div",{className:"vd-ps",style:{borderRight:"none"}},e("div",{className:"vd-psv",style:{color:"#ea580c"}},perf.carecoins),e("div",{className:"vd-psl"},"CareCoins 🪙"))
      )
    )
  ):e("p",{className:"vd-empty",style:{padding:40}},"Loading profile…");

  /* ── VOLUNTEER RULES SIDE PANEL ── */
  var VOL_RULES_LIST = [
    {ico:"🙏",t:"Be Respectful & Polite",d:"Always greet users respectfully. Use courteous language. Elderly users may need extra patience and care."},
    {ico:"👔",t:"Wear Your Badge/Uniform",d:"Always carry your CareConnect volunteer ID or wear your badge when on duty. This builds trust with users."},
    {ico:"⏰",t:"Be On Time",d:"Arrive on time for every accepted task. If delayed, notify the user immediately through the app."},
    {ico:"🔒",t:"Maintain Confidentiality",d:"Never share user personal details, addresses, or health information with anyone outside the platform."},
    {ico:"📱",t:"Update App Status Promptly",d:"Mark tasks Delivered immediately after completion — not before. Accurate updates are critical for users."},
    {ico:"🚫",t:"Zero Misconduct Policy",d:"Harassment, theft, or dishonesty results in immediate permanent ban. No exceptions."},
    {ico:"🏥",t:"Prioritise Emergencies",d:"Always respond to SOS and Critical requests first. In life-threatening situations call 112 immediately."},
    {ico:"🤝",t:"Complete Accepted Tasks",d:"Once you accept a request, complete it. Abandoning tasks without reason hurts your rating and the user."},
    {ico:"💰",t:"No Cash Transactions",d:"Never accept or request cash payment from users. CareCoins are the only reward on this platform."},
    {ico:"📷",t:"Respect Privacy",d:"Do not photograph or film users or their homes without explicit consent. Privacy is non-negotiable."},
  ];
  const sUserId = JSON.parse(localStorage.getItem("user")||"{}").id;
  /* ── CHAT MODAL ── */
  var chatModalUI = chatOpen ? e("div",{ className:"vd-nov", onClick:closeChat },
    e("div",{ className:"vd-np", style:{display:"flex", flexDirection:"column", height:"80vh", maxWidth: 500, padding:0, cursor:"default"}, onClick:(ev)=>ev.stopPropagation() },
      e("div",{ className:"vd-nph", style:{padding:"16px 20px", borderBottom:"1px solid #e2e8f0"} },
        e("h3", { style:{fontSize:18, fontWeight:800} }, VT.chatTitle || "💬 Chat with User"),
        e("button",{ onClick:closeChat },"✕")
      ),
      e("div",{ style:{ flex:1, overflowY:"auto", padding:20, background:"#f8fafc", display:"flex", flexDirection:"column", gap:12 } },
        chatError ? e("div", { style: { color: "#b91c1c", background: "#fef2f2", padding: 10, borderRadius: 8 } }, chatError) : null,
        chatMsgs.length === 0 ? e("p", {style:{color:"#94a3b8", textAlign:"center", margin:"auto"}}, "No messages yet. Say hello!") : null,
        chatMsgs.map((m, i) => {
          const isMe = String(m.sender_id) === String(sUserId);
          return e("div", { key: i, style: { alignSelf: isMe ? "flex-end" : "flex-start", maxWidth:"80%" } },
            e("div", { style: { fontSize:11, color:"#64748b", marginBottom:2, textAlign: isMe ? "right" : "left" } }, isMe ? "You" : m.sender_name),
            e("div", { style: { background: isMe ? "#1d4ed8" : "#fff", color: isMe ? "#fff" : "#1e293b", padding:"10px 14px", borderRadius:"16px", borderBottomRightRadius: isMe? 0:16, borderBottomLeftRadius: isMe? 16:0, boxShadow:"0 2px 4px rgba(0,0,0,0.05)" } }, m.message)
          );
        }),
        e("div", { ref: chatEndRef })
      ),
      e("div",{ style:{ padding:16, background:"#fff", borderTop:"1px solid #e2e8f0", display:"flex", gap:10 } },
        e("input",{ className:"rm-input", style:{margin:0, flex:1, padding:"12px 16px", border:"1px solid #cbd5e1", borderRadius:8}, placeholder:"Type a message...", value:chatInput, maxLength:2000, onChange:(ev)=>setChatInput(ev.target.value), onKeyDown:(ev)=>{ if(ev.key==="Enter" && !chatSending) sendChatMessage(); } }),
        e("button",{ className:"vd-btn acc", style:{padding:"0 20px"}, disabled:chatSending || !chatInput.trim(), onClick:sendChatMessage }, chatSending ? "Sending…" : "Send")
      )
    )
  ) : null;

  var volRulesPanel = showVolRules ? e("div",{style:{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:600,display:"flex",alignItems:"center",justifyContent:"center",padding:16}},
    e("div",{style:{background:"#fff",borderRadius:20,width:"100%",maxWidth:520,maxHeight:"90vh",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,.25)"}},
      e("div",{style:{background:"linear-gradient(135deg,#1e3a8a,#2563eb)",padding:"20px 24px",borderRadius:"20px 20px 0 0",flexShrink:0}},
        e("div",{style:{fontSize:26,marginBottom:4}},"📋"),
        e("h2",{style:{fontSize:18,fontWeight:800,color:"#fff",margin:0}},"Volunteer Code of Conduct"),
        e("p",{style:{fontSize:12,color:"rgba(255,255,255,.75)",margin:"4px 0 0"}},"Rules every CareConnect volunteer must follow at all times")
      ),
      e("div",{style:{overflowY:"auto",padding:"14px 22px",flex:1}},
        VOL_RULES_LIST.map(function(r,i){
          return e("div",{key:i,style:{display:"flex",gap:12,padding:"10px 0",borderBottom:i<VOL_RULES_LIST.length-1?"1px solid #f1f5f9":"none"}},
            e("div",{style:{fontSize:18,flexShrink:0,width:26,textAlign:"center",marginTop:1}},r.ico),
            e("div",null,
              e("div",{style:{fontSize:13,fontWeight:700,color:"#0f172a",marginBottom:2}},r.t),
              e("p",{style:{fontSize:12,color:"#64748b",lineHeight:1.5,margin:0}},r.d)
            )
          );
        })
      ),
      e("div",{style:{padding:"14px 22px",borderTop:"1px solid #f1f5f9",flexShrink:0}},
        e("button",{style:{width:"100%",padding:11,border:"none",borderRadius:10,background:"#2563eb",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"'Segoe UI',system-ui,sans-serif"},
          onClick:function(){setShowVolRules(false);}
        },"✅ Understood — Close")
      )
    )
  ) : null;

  /* ── VOLUNTEER SETTINGS PANEL ── */
  var volSettingsPanel = showVolSettings ? e("div",{style:{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:600,display:"flex",alignItems:"center",justifyContent:"center",padding:16}},
    e("div",{style:{background:volThemeMode === "dark" ? "#0f172a" : "#fff",borderRadius:20,width:"100%",maxWidth:420,maxHeight:"88vh",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,.25)",border:volThemeMode === "dark" ? "1px solid rgba(148, 163, 184, 0.2)" : "none"}},
      e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"18px 22px",borderBottom:volThemeMode === "dark" ? "1px solid rgba(148, 163, 184, 0.2)" : "1px solid #f1f5f9",flexShrink:0}},
        e("h2",{style:{fontSize:17,fontWeight:800,color:volThemeMode === "dark" ? "#f8fafc" : "#0f172a",margin:0}},"⚙️ Volunteer Settings"),
        e("button",{style:{background:"none",border:"none",fontSize:20,color:volThemeMode === "dark" ? "#cbd5e1" : "#94a3b8",cursor:"pointer"},onClick:function(){setShowVolSettings(false);}},"✕")
      ),
      e("div",{style:{overflowY:"auto",padding:"16px 22px",flex:1,display:"flex",flexDirection:"column",gap:18,color:volThemeMode === "dark" ? "#e2e8f0" : "#0f172a"}},

        /* Profile */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},"👤 My Profile"),
          profile?[
            e("div",{key:"n",className:"stg-row"},e("span",{className:"stg-row-title"},"Name"),e("span",{className:"stg-row-val"},profile.name)),
            e("div",{key:"e",className:"stg-row"},e("span",{className:"stg-row-title"},"Email"),e("span",{className:"stg-row-val"},profile.email)),
            e("div",{key:"p",className:"stg-row"},e("span",{className:"stg-row-title"},"Phone"),e("span",{className:"stg-row-val"},profile.phone||"Not set")),
            e("div",{key:"l",className:"stg-row"},e("span",{className:"stg-row-title"},"Location"),e("span",{className:"stg-row-val"},profile.location||"Not set")),
          ]:e("p",{style:{fontSize:13,color:"#94a3b8"}},VT.loading)
        ),

        /* Performance */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},"📊 Performance"),
          e("div",{className:"stg-row"},e("span",{className:"stg-row-title"},VT.rating),e("span",{className:"stg-row-val",style:{color:"#d97706",fontWeight:700}},"⭐ "+perf.rating+"/5")),
          e("div",{className:"stg-row"},e("span",{className:"stg-row-title"},"Tasks Done"),e("span",{className:"stg-row-val",style:{color:"#16a34a",fontWeight:700}},perf.completed_tasks)),
          e("div",{className:"stg-row"},e("span",{className:"stg-row-title"},VT.carecoins),e("span",{className:"stg-row-val",style:{color:"#ea580c",fontWeight:700}},"🪙 "+perf.carecoins))
        ),

        /* Notifications */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},VT.notifications),
          e("div",{className:"stg-row"},
            e("span",{className:"stg-row-title"},"Notification Sound"),
            e("label",{className:"stg-toggle"},
              e("input",{type:"checkbox",checked:volNotifSound,onChange:function(ev){
                setVolNotifSound(ev.target.checked);
                localStorage.setItem("v_notif_sound",ev.target.checked?"on":"off");
              }}),
              e("span",{className:"stg-toggle-track"})
            )
          )
        ),

        /* Display */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},"🎨 Display"),
          e("div",{className:"stg-row"},
            e("span",{className:"stg-row-title"},"Theme"),
            e("label",{className:"stg-toggle"},
              e("input",{type:"checkbox",checked:volThemeMode === "dark",onChange:function(ev){
                setVolThemeMode(ev.target.checked ? "dark" : "light");
              }}),
              e("span",{className:"stg-toggle-track"})
            )
          ),
          e("div",{className:"stg-row"},
            e("span",{className:"stg-row-title"},"Font Size"),
            e("select",{className:"stg-select",value:volFontSize,onChange:function(ev){
              setVolFontSize(ev.target.value);
              localStorage.setItem("v_fontsize",ev.target.value);
            }},
              e("option",{value:"Small"},"Small"),
              e("option",{value:"Medium"},"Medium"),
              e("option",{value:"Large"},"Large")
            )
          )
        ),

        /* Performance section */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},"⚡ Performance"),
          e("div",{className:"stg-row"},
            e("div",null,
              e("span",{className:"stg-row-title"},"Safe Mode (Reduce Blur)"),
              e("div",{style:{fontSize:11,color:"#64748b"}},"Recommended for older devices")
            ),
            e("label",{className:"stg-toggle"},
              e("input",{type:"checkbox",checked:volSafeMode,onChange:function(ev){
                setVolSafeMode(ev.target.checked);
              }}),
              e("span",{className:"stg-toggle-track"})
            )
          )
        ),

        /* Language */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},"🌐 Language"),
          e("div",{className:"stg-row"},
            e("span",{className:"stg-row-title"},"App Language"),
            e("select",{className:"stg-select",value:volLanguage,onChange:function(ev){
              setVolLanguage(ev.target.value);
              localStorage.setItem("v_language",ev.target.value);
            }},
              e("option",{value:"English"},"English"),
              e("option",{value:"Hindi"},"हिंदी"),
              e("option",{value:"Kannada"},"ಕನ್ನಡ"),
              e("option",{value:"Tamil"},"தமிழ்")
            )
          )
        ),

        /* Rules reminder */
        e("div",{className:"stg-section"},
          e("div",{className:"stg-label"},"📋 Code of Conduct"),
          e("button",{className:"stg-btn-primary",onClick:function(){setShowVolSettings(false);setShowVolRules(true);}},
            "View Volunteer Rules →"
          )
        ),

        /* Danger zone */
        e("div",{className:"stg-section stg-danger"},
          e("div",{className:"stg-label"},"⚠️ Account"),
          e("button",{className:"stg-btn-secondary",style:{marginBottom:8},onClick:function(){
            localStorage.removeItem("vol_rules_accepted");
            setShowVolSettings(false);
            setShowVolRules(true);
            toast_("Rules acceptance cleared. Please re-read and accept.");
          }},"🔄 Re-read & Accept Rules"),
          e("button",{className:"stg-btn-danger",onClick:function(){setShowVolSettings(false);logout();}},
            "🚪 Logout from CareConnect"
          )
        )
      )
    )
  ) : null;

  /* ══════════════════ VOLUNTEER RULES MODAL ══════════════════════════════ */
  var RULES = [
    { ico:"🙏", title:"Be Respectful & Polite",       desc:"Always greet users with a smile. Use respectful language at all times. Treat every person with dignity regardless of their age, background, or condition." },
    { ico:"👔", title:"Wear Your CareConnect Uniform", desc:"Always wear your CareConnect volunteer badge or ID when on duty. Dress neatly and professionally to build trust with users." },
    { ico:"⏰", title:"Be Punctual",                   desc:"Arrive on time for every task. If you are delayed, notify the user immediately through the app. Reliability is critical for elderly users." },
    { ico:"🔒", title:"Maintain Privacy & Confidentiality", desc:"Never share user personal information, address, or health details with anyone. What you learn during service stays private." },
    { ico:"🚫", title:"Zero Tolerance for Misconduct",  desc:"Any form of harassment, theft, or dishonest behaviour results in immediate permanent ban. We have a zero-tolerance policy." },
    { ico:"📱", title:"Keep the App Updated",           desc:"Mark tasks as Delivered through the app immediately after completion. Never mark delivered unless the task is truly done." },
    { ico:"🏥", title:"Prioritise Emergencies",         desc:"Always respond to SOS and Critical urgency requests first. In a life-threatening situation, call emergency services (112) immediately." },
    { ico:"🤝", title:"Complete What You Accept",       desc:"Once you accept a request, see it through to completion. Abandoning tasks without valid reason negatively affects your rating." },
  ];

  var rulesModal = showRules ? e("div",{style:{
    position:"fixed",inset:0,background:"rgba(0,0,0,.6)",zIndex:1000,
    display:"flex",alignItems:"center",justifyContent:"center",padding:16
  }},
    e("div",{style:{
      background:"#fff",borderRadius:20,width:"100%",maxWidth:560,
      maxHeight:"90vh",display:"flex",flexDirection:"column",
      boxShadow:"0 20px 60px rgba(0,0,0,.3)",overflow:"hidden"
    }},
      /* Header */
      e("div",{style:{
        background:"linear-gradient(135deg,#1e3a8a,#2563eb)",
        padding:"22px 24px",flexShrink:0
      }},
        e("div",{style:{fontSize:28,marginBottom:6}},"📋"),
        e("h2",{style:{fontSize:20,fontWeight:800,color:"#fff",margin:0}},"Volunteer Code of Conduct"),
        e("p",{style:{fontSize:13,color:"rgba(255,255,255,.8)",marginTop:4,marginBottom:0}},
          "Please read and accept all rules before joining CareConnect as a volunteer."
        )
      ),
      /* Rules list */
      e("div",{style:{overflowY:"auto",padding:"18px 24px",flex:1}},
        RULES.map(function(r,i){
          return e("div",{key:i,style:{
            display:"flex",gap:12,padding:"12px 0",
            borderBottom: i < RULES.length-1 ? "1px solid #f1f5f9" : "none"
          }},
            e("div",{style:{fontSize:22,flexShrink:0,width:32,textAlign:"center"}}),
            e("div",null,
              e("div",{style:{
                display:"flex",alignItems:"center",gap:6,
                fontSize:14,fontWeight:700,color:"#0f172a",marginBottom:3
              }},
                e("span",null,r.ico),
                e("span",null,r.title)
              ),
              e("p",{style:{fontSize:12,color:"#64748b",lineHeight:1.5,margin:0}},r.desc)
            )
          );
        }),
        /* Checkbox */
        e("div",{style:{
          marginTop:16,padding:14,background:"#f0fdf4",
          border:"1.5px solid #bbf7d0",borderRadius:12,
          display:"flex",alignItems:"flex-start",gap:10
        }},
          e("input",{
            type:"checkbox",id:"rules-cb",
            checked:rulesChecked,
            onChange:function(ev){setRulesChecked(ev.target.checked);},
            style:{width:18,height:18,marginTop:2,cursor:"pointer",accentColor:"#16a34a",flexShrink:0}
          }),
          e("label",{htmlFor:"rules-cb",style:{fontSize:13,color:"#15803d",fontWeight:600,cursor:"pointer",lineHeight:1.5}},
            "I have read and agree to follow all CareConnect Volunteer Rules and Code of Conduct. I understand that violations may result in suspension or permanent removal."
          )
        )
      ),
      /* Footer buttons */
      e("div",{style:{
        padding:"14px 24px",borderTop:"1px solid #f1f5f9",
        display:"flex",gap:10,flexShrink:0,background:"#fafafa"
      }},
        e("button",{
          style:{
            flex:1,padding:"11px",border:"1.5px solid #e2e8f0",borderRadius:10,
            background:"#f8fafc",color:"#374151",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"
          },
          onClick:function(){
            authCtx.logout();
            navigate("/login");
          }
        },"Decline & Exit"),
        e("button",{
          disabled:!rulesChecked,
          style:{
            flex:2,padding:"11px",border:"none",borderRadius:10,
            background:rulesChecked?"linear-gradient(135deg,#16a34a,#15803d)":"#cbd5e1",
            color:"#fff",fontSize:14,fontWeight:800,cursor:rulesChecked?"pointer":"not-allowed",
            fontFamily:"inherit",transition:"background .2s"
          },
          onClick:function(){
            if(!rulesChecked) return;
            localStorage.setItem("vol_rules_accepted","yes");
            setShowRules(false);
          }
        }, rulesChecked ? "✅ I Accept — Enter Dashboard" : "Please check the box above")
      )
    )
  ) : null;

  /* ══════════════════ RENDER ══════════════════════════════════════════════ */
  return e("div",{className:"vd"},
    chatModalUI,
    volRulesPanel,
    volSettingsPanel,
    rulesModal,
    notifPanel,
    toast?e("div",{className:"vd-toast"},toast):null,
    topbar,
    e("div",{className:"vd-body"},
      tab==="home"         ?homeTab :
      tab==="history"      ?histTab :
      tab==="help"         ?helpTab :
      tab==="subscription" ?subTab  :
      profTab
    )
  );
}

export default VolunteerDashboard;