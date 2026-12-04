import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

function VolunteerSidebar() {
  var authCtx  = useContext(AuthContext);
  var navigate = useNavigate();

  var handleLogout = function () {
    authCtx.logout();
    navigate("/login");
  };

  var e = React.createElement;

  return e(
    "div",
    { className: "sidebar" },
    e(
      "div",
      { className: "menu" },
      e("h2", { className: "logo" }, "CareConnect"),
      e("button", { onClick: function () { navigate("/volunteer"); } }, "🏠 Dashboard"),
      e("button", { onClick: function () { navigate("/volunteer"); } }, "📋 Requests"),
      e("button", { onClick: function () { navigate("/volunteer"); } }, "🚨 SOS Alerts"),
      e("button", { onClick: function () { navigate("/profile"); } },   "👤 Profile")
    ),
    e("button", { className: "logout", onClick: handleLogout }, "🚪 Logout")
  );
}

export default VolunteerSidebar;