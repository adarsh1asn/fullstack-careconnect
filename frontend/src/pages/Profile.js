import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";

var e = React.createElement;

function Profile() {
  var authCtx  = useContext(AuthContext);
  var ctxUser  = authCtx.user;
  var navigate = useNavigate();

  var [profile,  setProfile]  = useState(null);
  var [editing,  setEditing]  = useState(false);
  var [name,     setName]     = useState("");
  var [phone,    setPhone]    = useState("");
  var [location, setLocation] = useState("");
  var [saving,   setSaving]   = useState(false);

  // Change-password state
  var [showPw,   setShowPw]   = useState(false);
  var [curPw,    setCurPw]    = useState("");
  var [newPw,    setNewPw]    = useState("");
  var [confPw,   setConfPw]   = useState("");
  var [pwSaving, setPwSaving] = useState(false);

  var [error,    setError]    = useState("");
  var [success,  setSuccess]  = useState("");

  // Determine where back button should go based on role
  var backPath = ctxUser && ctxUser.role === "volunteer" ? "/volunteer" : "/dashboard";

  useEffect(function () {
    if (ctxUser) {
      setProfile(ctxUser);
      setName(ctxUser.name || "");
      setPhone(ctxUser.phone || "");
      setLocation(ctxUser.location || "");
    }
    API.get("/auth/me")
      .then(function (res) {
        setProfile(res.data);
        setName(res.data.name || "");
        setPhone(res.data.phone || "");
        setLocation(res.data.location || "");
      })
      .catch(function () { setError("Failed to load profile."); });
  }, []);  // eslint-disable-line

  function saveProfile(ev) {
    ev.preventDefault();
    if (!name.trim()) { setError("Name cannot be empty."); return; }
    setSaving(true); setError(""); setSuccess("");
    API.put("/auth/profile", { name: name.trim(), phone: phone.trim(), location: location.trim() })
      .then(function (res) {
        setProfile(res.data);
        authCtx.updateUser(res.data);  // refresh AuthContext + localStorage
        setEditing(false);
        setSuccess("✅ Profile updated successfully!");
        setTimeout(function() { setSuccess(""); }, 3000);
      })
      .catch(function (er) {
        setError(er.response && er.response.data ? er.response.data.msg : "Update failed.");
      })
      .finally(function () { setSaving(false); });
  }

  function changePassword(ev) {
    ev.preventDefault();
    if (newPw.length < 6)     { setError("New password must be at least 6 characters."); return; }
    if (newPw !== confPw)     { setError("Passwords do not match."); return; }
    setPwSaving(true); setError(""); setSuccess("");
    API.put("/auth/change-password", { current_password: curPw, new_password: newPw })
      .then(function (res) {
        setSuccess("✅ " + res.data.msg);
        setShowPw(false); setCurPw(""); setNewPw(""); setConfPw("");
        setTimeout(function() { setSuccess(""); }, 3000);
      })
      .catch(function (er) {
        setError(er.response && er.response.data ? er.response.data.msg : "Password change failed.");
      })
      .finally(function () { setPwSaving(false); });
  }

  function deleteAccount() {
    var pw = window.prompt("⚠️ This will permanently delete your account.\n\nEnter your password to confirm:");
    if (!pw) return;
    API.delete("/auth/account", { data: { password: pw } })
      .then(function () {
        alert("Account deleted. Goodbye!");
        authCtx.logout();
        navigate("/");
      })
      .catch(function (er) {
        alert(er.response && er.response.data ? er.response.data.msg : "Delete failed.");
      });
  }

  if (!profile) {
    return e("div", { className: "profile-page" },
      e("div", { className: "profile-back-bar" },
        e("button", { className: "profile-back-btn", onClick: function () { navigate(backPath); } }, "← Back")
      ),
      e("div", { className: "container" }, e("p", { style: { color: "#64748b", margin: 20, textAlign: "center" } }, "Loading…"))
    );
  }

  var ROLE_COLOR = { elderly: "#1a56db", parent: "#16a34a", volunteer: "#7c3aed" };
  var roleColor  = ROLE_COLOR[profile.role] || "#64748b";
  var selectedProfile = {
    name: profile.name || "Sanket Hallur",
    role: profile.role || "Volunteer",
    email: profile.email || "sanket314@gmail.com",
    phone: profile.phone || "9482279530",
    location: profile.location || "Bagalkot"
  };

  var inputStyle = {
    width: "100%", padding: "11px 14px", border: "1.5px solid #e2e8f0",
    borderRadius: 10, fontSize: 14, fontFamily: "inherit", outline: "none",
    boxSizing: "border-box",
  };
  var labelStyle = { fontSize: 11, fontWeight: 700, color: "#94a3b8",
    textTransform: "uppercase", letterSpacing: ".5px", display: "block", marginBottom: 5 };

  return e("div", { className: "profile-page" },

    /* ── Back bar ── */
    e("div", { className: "profile-back-bar" },
      e("button", { className: "profile-back-btn", onClick: function () { navigate(backPath); } }, "← Back")
    ),

    /* ── Profile card ── */
    e("div", { className: "profile-card glass-animate" },

      /* Avatar */
      e("div", { className: "profile-avatar", style: { background: roleColor } },
        (profile.name || "?")[0].toUpperCase()
      ),

      e("h2", { className: "profile-name" }, selectedProfile.name),

      e("span", {
        className: "profile-role-badge",
        style: { background: roleColor + "18", color: roleColor, border: "1.5px solid " + roleColor + "44" }
      }, selectedProfile.role),

      /* Alert messages */
      error   ? e("div", { style: { width: "100%", background: "#fef2f2", border: "1px solid #fca5a5",
        color: "#dc2626", borderRadius: 8, padding: "10px 14px", fontSize: 13 } }, error) : null,
      success ? e("div", { style: { width: "100%", background: "#f0fdf4", border: "1px solid #86efac",
        color: "#16a34a", borderRadius: 8, padding: "10px 14px", fontSize: 13 } }, success) : null,

      /* ── VIEW MODE ── */
      !editing
        ? e("div", { style: { width: "100%" } },
            e("div", { className: "profile-info-grid" },
              [
                { icon: "✉️", label: "Email",    value: selectedProfile.email },
                { icon: "📞", label: "Phone",    value: selectedProfile.phone },
                { icon: "📍", label: "Location", value: selectedProfile.location },
              ].map(function (row) {
                return e("div", { key: row.label, className: "profile-info-row" },
                  e("span", { className: "profile-info-icon" }, row.icon),
                  e("div", null,
                    e("div", { className: "profile-info-label" }, row.label),
                    e("div", { className: "profile-info-value" }, row.value)
                  )
                );
              })
            ),
            e("button", {
              id: "profile-edit-btn",
              onClick: function() { setEditing(true); setError(""); setSuccess(""); },
              style: { width: "100%", padding: "12px", marginTop: 16, background: "#1a56db",
                color: "#fff", border: "none", borderRadius: 10, fontSize: 14,
                fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }
            }, "✏️ Edit Profile")
          )
        : null,

      /* ── EDIT MODE ── */
      editing
        ? e("form", { onSubmit: saveProfile, style: { width: "100%" } },
            e("div", { style: { marginBottom: 14 } },
              e("label", { style: labelStyle }, "Full Name *"),
              e("input", { id: "profile-name", type: "text", style: inputStyle, value: name,
                placeholder: "Your name",
                onChange: function(ev) { setName(ev.target.value); setError(""); } })
            ),
            e("div", { style: { marginBottom: 14 } },
              e("label", { style: labelStyle }, "Phone"),
              e("input", { id: "profile-phone", type: "tel", style: inputStyle, value: phone,
                placeholder: "+91 9876543210",
                onChange: function(ev) { setPhone(ev.target.value); } })
            ),
            e("div", { style: { marginBottom: 20 } },
              e("label", { style: labelStyle }, "Location"),
              e("input", { id: "profile-location", type: "text", style: inputStyle, value: location,
                placeholder: "City, State",
                onChange: function(ev) { setLocation(ev.target.value); } })
            ),
            e("div", { style: { display: "flex", gap: 10 } },
              e("button", {
                id: "profile-cancel-btn",
                type: "button",
                onClick: function() { setEditing(false); setError(""); },
                style: { flex: 1, padding: 12, background: "#f1f5f9", color: "#475569",
                  border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14,
                  fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }
              }, "Cancel"),
              e("button", {
                id: "profile-save-btn",
                type: "submit",
                disabled: saving,
                style: { flex: 1, padding: 12, background: "#1a56db", color: "#fff",
                  border: "none", borderRadius: 10, fontSize: 14,
                  fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }
              }, saving ? "Saving…" : "💾 Save Changes")
            )
          )
        : null,

      /* ── Change Password section ── */
      e("div", { style: { width: "100%", marginTop: 16 } },
        e("button", {
          id: "profile-changepw-toggle",
          type: "button",
          onClick: function() { setShowPw(function(p){ return !p; }); setError(""); },
          style: { width: "100%", padding: "11px", background: "#f8fafc",
            border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14,
            fontWeight: 700, cursor: "pointer", color: "#475569", fontFamily: "inherit" }
        }, showPw ? "▲ Hide Password Change" : "🔐 Change Password"),

        showPw
          ? e("form", { onSubmit: changePassword,
              style: { marginTop: 14, display: "flex", flexDirection: "column", gap: 12 } },
              e("div", null,
                e("label", { style: labelStyle }, "Current Password"),
                e("input", { type: "password", style: inputStyle, value: curPw,
                  placeholder: "Current password",
                  onChange: function(ev) { setCurPw(ev.target.value); setError(""); } })
              ),
              e("div", null,
                e("label", { style: labelStyle }, "New Password"),
                e("input", { type: "password", style: inputStyle, value: newPw,
                  placeholder: "Min. 6 characters",
                  onChange: function(ev) { setNewPw(ev.target.value); setError(""); } })
              ),
              e("div", null,
                e("label", { style: labelStyle }, "Confirm New Password"),
                e("input", { type: "password", style: inputStyle, value: confPw,
                  placeholder: "Repeat new password",
                  onChange: function(ev) { setConfPw(ev.target.value); setError(""); } })
              ),
              e("button", {
                id: "profile-pw-save-btn",
                type: "submit", disabled: pwSaving,
                style: { padding: 12, background: "#0d1f3c", color: "#fff",
                  border: "none", borderRadius: 10, fontSize: 14,
                  fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }
              }, pwSaving ? "Saving…" : "🔐 Update Password")
            )
          : null
      ),

      /* ── Danger zone ── */
      e("div", { style: { width: "100%", marginTop: 20, padding: 16,
        background: "#fff5f5", border: "1.5px solid #fecaca", borderRadius: 12 } },
        e("div", { style: { fontSize: 13, fontWeight: 700, color: "#dc2626", marginBottom: 6 } },
          "⚠️ Danger Zone"
        ),
        e("p", { style: { fontSize: 12, color: "#64748b", margin: "0 0 10px" } },
          "Permanently delete your account and all your data. This cannot be undone."
        ),
        e("button", {
          id: "profile-delete-btn",
          type: "button",
          onClick: deleteAccount,
          style: { padding: "10px 18px", background: "#dc2626", color: "#fff",
            border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700,
            cursor: "pointer", fontFamily: "inherit" }
        }, "🗑️ Delete My Account")
      )
    ),

    /* ── Scoped styles ── */
    e("style", null, `
      .profile-page {
        min-height: 100vh;
        background: transparent;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 0 20px 60px;
        font-family: var(--font-main);
        color: var(--text-main);
      }
      .profile-back-bar { width: 100%; max-width: 520px; padding: 24px 0 0; }
      .profile-back-btn {
        background: #fff;
        border: 1.5px solid #e2e8f0;
        color: #374151; padding: 9px 20px; border-radius: 10px;
        font-size: 14px; font-weight: 700; cursor: pointer;
        transition: all 0.2s; font-family: inherit;
        box-shadow: 0 1px 2px rgba(0,0,0,0.05);
      }
      .profile-back-btn:hover { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; transform: translateX(-3px); box-shadow: 0 2px 4px rgba(0,0,0,0.08); }
      
      .profile-card {
        background: linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(241,245,249,0.95) 100%);
        backdrop-filter: var(--glass-blur);
        -webkit-backdrop-filter: var(--glass-blur);
        border-radius: 28px; padding: 40px 32px;
        width: 100%; max-width: 520px; margin-top: 20px;
        box-shadow: 0 18px 38px rgba(15,23,42,0.08);
        border: 1px solid var(--glass-border);
        display: flex; flex-direction: column;
        align-items: center; gap: 16px;
      }
      .profile-avatar {
        width: 84px; height: 84px; border-radius: 50%; color: #fff;
        display: flex; align-items: center; justify-content: center;
        font-size: 32px; font-weight: 800;
        box-shadow: 0 8px 24px rgba(0,0,0,0.15); margin-bottom: 4px;
        border: 3px solid #fff;
      }
      .profile-name { font-size: 26px; font-weight: 800; color: #1e3a8a; text-align: center; letter-spacing: -0.5px; }
      .profile-role-badge {
        font-size: 11px; font-weight: 800; padding: 5px 16px;
        border-radius: 20px; text-transform: uppercase; margin-bottom: 8px;
        letter-spacing: 0.8px;
      }
      .profile-info-grid { width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
      .profile-info-row {
        display: flex; align-items: center; gap: 16px;
        background: rgba(255,255,255,0.52); border: 1px solid var(--glass-border);
        border-radius: 14px; padding: 14px 20px;
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.3);
      }
      .profile-info-icon { font-size: 20px; flex-shrink: 0; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.05)); }
      .profile-info-label { font-size: 10px; font-weight: 800; color: #64748b;
        text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 3px; }
      .profile-info-value { font-size: 15px; font-weight: 700; color: #0f172a; }

      body.theme-dark .profile-page { background: #020817; }
      body.theme-dark .profile-back-btn {
        background: rgba(15,23,42,0.82);
        border-color: rgba(148,163,184,0.24);
        color: #e2e8f0;
        box-shadow: 0 10px 24px rgba(2,6,23,0.32);
      }
      body.theme-dark .profile-card {
        background: linear-gradient(135deg, rgba(15,23,42,0.96) 0%, rgba(15,23,42,0.9) 100%);
        border-color: rgba(148,163,184,0.2);
        box-shadow: 0 24px 42px rgba(2,6,23,0.5);
      }
      body.theme-dark .profile-name { color: #f8fafc; }
      body.theme-dark .profile-info-row {
        background: rgba(15,23,42,0.7);
        border-color: rgba(148,163,184,0.2);
      }
      body.theme-dark .profile-info-label { color: #93c5fd; }
      body.theme-dark .profile-info-value { color: #f8fafc; }
      body.theme-dark .profile-role-badge {
        background: rgba(168,85,247,0.14);
        border-color: rgba(192,132,252,0.3);
      }
    `)
  );
}

export default Profile;