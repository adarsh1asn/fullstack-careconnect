import React, { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

function Navbar() {
  var authCtx   = useContext(AuthContext);
  var navigate  = useNavigate();

  var handleLogout = function () {
    authCtx.logout();
    navigate("/login");
  };

  return React.createElement(
    "div",
    { className: "navbar" },
    React.createElement("h3", null, "CareConnect"),
    React.createElement(
      "div",
      null,
      React.createElement(Link, { to: "/dashboard" }, "Dashboard"),
      " ",
      React.createElement(Link, { to: "/request" }, "Request"),
      " ",
      React.createElement(Link, { to: "/profile" }, "Profile"),
      " ",
      React.createElement("button", { onClick: handleLogout }, "Logout")
    )
  );
}

export default Navbar;