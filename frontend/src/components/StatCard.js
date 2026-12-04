import React from "react";

function StatCard({ title, value, icon }) {
  return React.createElement(
    "div",
    { className: "stat-card" },
    React.createElement("div", { className: "icon" }, icon),
    React.createElement(
      "div",
      null,
      React.createElement("h4", null, title),
      React.createElement("h2", null, value)
    )
  );
}

export default StatCard;