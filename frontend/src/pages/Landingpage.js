/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Landing.css";

var e = React.createElement;

var WHO = [
  { icon: "👴👵", title: "Elderly Persons", desc: "Get help with groceries, medicines, and daily chores from trusted volunteers near you. No confusion, just simple help." },
  { icon: "👨‍👩‍👧", title: "Parents & Families", desc: "Need tutoring for your child or someone to help at home? Post a request and get matched in minutes." },
  { icon: "🙋", title: "Volunteers", desc: "Give back to your community. Accept help requests near you, earn CareCoins, and make a real difference." },
];

var SERVICES = [
  { icon: "🛒", title: "Grocery Delivery", desc: "A volunteer picks up your grocery list and delivers it to your door. Fresh, fast, and free.", color: "#1a56db", bg: "#dbeafe" },
  { icon: "📚", title: "Tutoring & Study Help", desc: "Skilled volunteers help your child with homework, exams, and learning — right at home.", color: "#7c3aed", bg: "#ede9fe" },
  { icon: "💊", title: "Medicine & Medical", desc: "Need medicines picked up or help getting to a clinic? A volunteer is just a request away.", color: "#0891b2", bg: "#cffafe" },
  { icon: "🤖", title: "AI Wellness Check", desc: "Our proactive AI calls you daily to check your wellbeing and alert volunteers if you're in distress.", color: "#ea580c", bg: "#fff7ed" },
  { icon: "🚨", title: "Emergency SOS", desc: "Press the SOS button and your location is instantly shared with nearby volunteers and emergency contacts.", color: "#dc2626", bg: "#fee2e2" },
];

var STEPS = [
  { num: "1", icon: "✍️", title: "Create Account", desc: "Register with your name, phone and location. Takes less than 1 minute." },
  { num: "2", icon: "📋", title: "Post a Request", desc: "Tell us what you need — groceries, tutoring, medicines, or anything else." },
  { num: "3", icon: "🔔", title: "Volunteer Accepts", desc: "A trusted volunteer nearby accepts your request and contacts you." },
  { num: "4", icon: "✅", title: "Help Arrives!", desc: "Your request is fulfilled. Rate the volunteer and earn CareCoins." },
];

function LandingPage() {
  var navigate = useNavigate();
  var navRef = useRef(null);

  useEffect(function () {
    function onScroll() {
      if (navRef.current) {
        if (window.scrollY > 10) navRef.current.classList.add("lp-scrolled");
        else navRef.current.classList.remove("lp-scrolled");
      }
    }
    window.addEventListener("scroll", onScroll);
    return function () { window.removeEventListener("scroll", onScroll); };
  }, []);

  return e("div", { className: "lp-root" },

    // ── NAVBAR ───────────────────────────────────────────────────────────────
    e("nav", { className: "lp-nav", ref: navRef },
      e("div", { className: "lp-nav-inner" },
        e("div", { className: "lp-brand" },
          e("span", { className: "lp-brand-icon" }, "🤝"),
          e("span", { className: "lp-brand-name" }, "CareConnect")
        ),
        e("div", { className: "lp-nav-btns" },
          e("button", {
            className: "lp-nav-login",
            onClick: function () { navigate("/login"); }
          }, "Login"),
          e("button", {
            className: "lp-nav-register",
            onClick: function () { navigate("/register"); }
          }, "Register Free")
        )
      )
    ),

    // ── HERO ─────────────────────────────────────────────────────────────────
    e("section", { className: "lp-hero" },
      e("div", { className: "lp-hero-inner" },
        e("div", { className: "lp-hero-tag" },
          "🌟 Trusted by 10+ Families Across India"
        ),
        e("h1", { className: "lp-hero-title" },
          "Connecting Those Who ", e("span", { className: "lp-hero-accent" }, "Need Care"),
          e("br"),
          "With Those Who ", e("span", { className: "lp-hero-accent" }, "Care")
        ),
        e("h2", { className: "lp-hero-mission" }, "Help is Just One Tap Away"),
        e("p", { className: "lp-hero-sub" },
          "CareConnect brings caring volunteers to your doorstep — for groceries, medicines, tutoring, and emergencies. Simple. Fast. Trusted."
        ),
        e("div", { className: "lp-hero-btns" },
          e("button", {
            className: "lp-hero-btn-main",
            onClick: function () { navigate("/register"); }
          }, "🙋 I Need Help"),
          e("button", {
            className: "lp-hero-btn-vol",
            onClick: function () { navigate("/register"); }
          }, "🤝 I Want to Volunteer")
        ),
        e("div", { className: "lp-hero-admin-row" },
          e("span", null, "Administrator? "),
          e("button", {
            className: "lp-hero-admin-btn",
            onClick: function () { navigate("/admin/login"); }
          }, "Go to Admin Portal →")
        )
      )
    ),

    // ── WHO IS IT FOR ────────────────────────────────────────────────────────
    e("section", { className: "lp-section lp-section-light" },
      e("div", { className: "lp-section-inner" },
        e("div", { className: "lp-section-header" },
          e("span", { className: "lp-tag" }, "Who It's For"),
          e("h2", null, "Made For ", e("span", null, "Every Family")),
          e("p", null, "Whether you're elderly, a busy parent, or a caring volunteer — CareConnect is built for you.")
        ),
        e("div", { className: "lp-who-grid" },
          WHO.map(function (w, i) {
            return e("div", { key: i, className: "lp-who-card" },
              e("div", { className: "lp-who-icon" }, w.icon),
              e("h3", null, w.title),
              e("p", null, w.desc)
            );
          })
        )
      )
    ),

    // ── SERVICES ─────────────────────────────────────────────────────────────
    e("section", { className: "lp-section lp-section-white" },
      e("div", { className: "lp-section-inner" },
        e("div", { className: "lp-section-header" },
          e("span", { className: "lp-tag" }, "Our Services"),
          e("h2", null, "What We ", e("span", null, "Help With")),
          e("p", null, "From everyday needs to emergencies — we've got you covered.")
        ),
        e("div", { className: "lp-services-grid" },
          SERVICES.map(function (s, i) {
            return e("div", {
              key: i,
              className: "lp-service-card",
              style: { borderLeftColor: s.color }
            },
              e("div", { className: "lp-service-icon", style: { background: s.bg } }, s.icon),
              e("div", null,
                e("h3", null, s.title),
                e("p", null, s.desc)
              )
            );
          })
        )
      )
    ),

    // ── HOW IT WORKS ─────────────────────────────────────────────────────────
    e("section", { className: "lp-section lp-section-light" },
      e("div", { className: "lp-section-inner" },
        e("div", { className: "lp-section-header" },
          e("span", { className: "lp-tag" }, "How It Works"),
          e("h2", null, "4 Simple ", e("span", null, "Steps")),
          e("p", null, "Getting help has never been easier. Follow these simple steps.")
        ),
        e("div", { className: "lp-steps-grid" },
          STEPS.map(function (s, i) {
            return e("div", { key: i, className: "lp-step-card" },
              e("div", { className: "lp-step-num" }, s.num),
              e("div", { className: "lp-step-icon" }, s.icon),
              e("h3", null, s.title),
              e("p", null, s.desc)
            );
          })
        )
      )
    ),

    // ── SOS BANNER ───────────────────────────────────────────────────────────
    e("section", { className: "lp-sos-banner" },
      e("div", { className: "lp-sos-inner" },
        e("h2", null, "🚨 Emergency? Use SOS Alert"),
        e("p", null, "One tap sends your location to nearby volunteers and your emergency contacts. Available 24/7, completely free."),
        e("button", {
          className: "lp-sos-btn",
          onClick: function () { navigate("/login"); }
        }, "🚨 Send SOS Alert Now")
      )
    ),

    // ── PORTALS ──────────────────────────────────────────────────────────────
    e("section", { className: "lp-section lp-section-white" },
      e("div", { className: "lp-section-inner" },
        e("div", { className: "lp-section-header" },
          e("span", { className: "lp-tag" }, "Get Started Today"),
          e("h2", null, "Choose Your ", e("span", null, "Login")),
          e("p", null, "Pick your role and get started in seconds.")
        ),
        e("div", { className: "lp-portals-grid" },

          // User / Volunteer card
          e("div", { className: "lp-portal-card lp-portal-user" },
            e("span", { className: "lp-portal-icon" }, "👤"),
            e("h3", null, "Users & Volunteers"),
            e("p", null, "Request help or sign up to volunteer. Free to join, easy to use."),
            e("div", { className: "lp-portal-btns" },
              e("button", {
                className: "lp-portal-btn-solid",
                onClick: function () { navigate("/login"); }
              }, "Login"),
              e("button", {
                className: "lp-portal-btn-outline",
                onClick: function () { navigate("/register"); }
              }, "Register")
            )
          ),

          // Admin card
          e("div", { className: "lp-portal-card lp-portal-admin" },
            e("span", { className: "lp-portal-icon" }, "🛡️"),
            e("h3", null, "Administrator"),
            e("p", null, "Manage requests, volunteers, and monitor live SOS alerts."),
            e("div", { className: "lp-portal-btns" },
              e("button", {
                className: "lp-portal-btn-admin",
                onClick: function () { navigate("/admin/login"); }
              }, "Admin Portal →")
            )
          )
        )
      )
    ),

    // ── FOOTER ───────────────────────────────────────────────────────────────
    e("footer", { className: "lp-footer" },
      e("div", { className: "lp-footer-inner" },
        e("div", { className: "lp-footer-brand" },
          e("div", { className: "lp-brand" },
            e("span", { className: "lp-brand-icon" }, "🤝"),
            e("span", { className: "lp-brand-name lp-brand-light" }, "CareConnect")
          ),
          e("p", null, "Bringing communities together through care and compassion.")
        ),
        e("div", { className: "lp-footer-links" },
          e("div", { className: "lp-footer-col" },
            e("h4", null, "Platform"),
            e("a", { onClick: function () { navigate("/login"); } }, "User Login"),
            e("a", { onClick: function () { navigate("/register"); } }, "Register"),
            e("a", { onClick: function () { navigate("/admin/login"); } }, "Admin Portal")
          ),
          e("div", { className: "lp-footer-col" },
            e("h4", null, "Support"),
            e("a", { href: "#" }, "Help Center"),
            e("a", { href: "#" }, "Contact Us"),
            e("a", { href: "#" }, "1800-CARE-123")
          )
        )
      ),
      e("div", { className: "lp-footer-bottom" },
        "© 2025 CareConnect. Built with ❤️ for communities."
      )
    )
  );
}

export default LandingPage;