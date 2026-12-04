// src/pages/CareCoinWallet.js
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "../styles/CareCoinWallet.css";

var e = React.createElement;

// ── Fallback rewards shown even if API is down ────────────────────────────
var FALLBACK_REWARDS = [
  {
    id: "plan_upgrade_1mo",
    title: "1-Month Premium Upgrade",
    description: "Unlock all 6 service categories and priority matching for 1 month",
    cost: 50,
    icon: "🌟",
    category: "Subscription",
  },
  {
    id: "grocery_voucher",
    title: "₹100 Grocery Voucher",
    description: "Redeem for a ₹100 discount voucher at partner grocery stores",
    cost: 30,
    icon: "🛒",
    category: "Voucher",
  },
  {
    id: "medical_voucher",
    title: "₹200 Medical Care Voucher",
    description: "Redeem for a ₹200 discount on eligible partner pharmacy purchases",
    cost: 45,
    icon: "🩺",
    category: "Healthcare",
  },
  {
    id: "transport_voucher",
    title: "₹100 Transport Voucher",
    description: "Redeem for a ₹100 discount on eligible local rides",
    cost: 25,
    icon: "🚕",
    category: "Transport",
  },
  {
    id: "care_package",
    title: "Community Care Package",
    description: "Claim an essentials package through CareConnect community partners",
    cost: 75,
    icon: "🎁",
    category: "Community",
  },
  {
    id: "priority_request",
    title: "Priority Request Token",
    description: "Your next help request gets bumped to the top of the volunteer queue",
    cost: 15,
    icon: "⚡",
    category: "Service",
  },
  {
    id: "wellness_check",
    title: "AI Wellness Check Session",
    description: "One free AI-powered voice wellness check call",
    cost: 10,
    icon: "🤖",
    category: "AI Feature",
  },
  {
    id: "donate_community",
    title: "Donate to Community Fund",
    description: "Donate your CareCoins to help fund services for elderly users",
    cost: 5,
    icon: "❤️",
    category: "Donation",
  },
];

var REWARD_IMAGES = {
  plan_upgrade_1mo: "premium.svg",
  grocery_voucher: "grocery.svg",
  medical_voucher: "medical.svg",
  transport_voucher: "transport.svg",
  care_package: "care-package.svg",
  priority_request: "priority.svg",
  wellness_check: "wellness.svg",
  donate_community: "community.svg",
};

function CareCoinWallet() {
  var navigate = useNavigate();

  var [balance,     setBalance]     = useState({ balance: 0, completed_tasks: 0, rating: 0 });
  var [history,     setHistory]     = useState([]);
  var [rewards,     setRewards]     = useState(FALLBACK_REWARDS); // ← start with fallback
  var [leaderboard, setLeaderboard] = useState([]);
  var [loadingBal,  setLoadingBal]  = useState(true);
  var [loadingHist, setLoadingHist] = useState(false);
  var [loadingLb,   setLoadingLb]   = useState(false);
  var [error,       setError]       = useState("");
  var [success,     setSuccess]     = useState("");
  var [tab,         setTab]         = useState("rewards");
  var [redeeming,   setRedeeming]   = useState(null);

  // ── Load balance + rewards on mount ──────────────────────────────────────
  useEffect(function () {
    setLoadingBal(true);
    // Fetch balance
    API.get("/carecoins/balance")
      .then(function (r) { setBalance(r.data || { balance: 0, completed_tasks: 0, rating: 0 }); })
      .catch(function (err) {
        var msg = err.response && err.response.data && err.response.data.msg;
        setError(msg || "Unable to load your CareCoin balance. Please try again.");
      })
      .finally(function () { setLoadingBal(false); });

    // Fetch rewards — on failure keep FALLBACK_REWARDS
    API.get("/carecoins/rewards")
      .then(function (r) {
        var data = r.data;
        if (Array.isArray(data) && data.length > 0) setRewards(data);
        // else keep fallback
      })
      .catch(function () { /* keep FALLBACK_REWARDS */ });
  }, []);

  // ── Lazy-load history when tab opens ─────────────────────────────────────
  useEffect(function () {
    if (tab !== "history") return;
    setLoadingHist(true);
    API.get("/carecoins/history")
      .then(function (r) { setHistory(r.data || []); })
      .catch(function (err) {
        var msg = err.response && err.response.data && err.response.data.msg;
        setHistory([]);
        setError(msg || "Unable to load transaction history. Please try again.");
      })
      .finally(function () { setLoadingHist(false); });
  }, [tab]);

  // ── Lazy-load leaderboard when tab opens ─────────────────────────────────
  useEffect(function () {
    if (tab !== "leaderboard") return;
    setLoadingLb(true);
    API.get("/carecoins/leaderboard")
      .then(function (r) { setLeaderboard(r.data || []); })
      .catch(function (err) {
        var msg = err.response && err.response.data && err.response.data.msg;
        setLeaderboard([]);
        setError(msg || "Unable to load the leaderboard. Please try again.");
      })
      .finally(function () { setLoadingLb(false); });
  }, [tab]);

  // ── Redeem ───────────────────────────────────────────────────────────────
  function redeemReward(reward) {
    if (!window.confirm('Redeem "' + reward.title + '" for 🪙 ' + reward.cost + " CareCoins?")) return;
    setRedeeming(reward.id);
    setError("");
    setSuccess("");
    API.post("/carecoins/redeem", { reward_id: reward.id })
      .then(function (r) {
        setSuccess("✅ " + r.data.msg + "  New balance: 🪙 " + r.data.new_balance);
        setBalance(function (prev) {
          return Object.assign({}, prev, { balance: r.data.new_balance });
        });
      })
      .catch(function (err) {
        var msg =
          err.response && err.response.data && err.response.data.msg
            ? err.response.data.msg
            : "Redemption failed. Please try again.";
        setError(msg);
      })
      .finally(function () { setRedeeming(null); });
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit", month: "short", year: "2-digit",
    });
  }

  var coins = balance.balance || 0;

  // ═══════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════
  return e("div", { className: "ccw-root" },

    // ── Topbar ────────────────────────────────────────────────────────────
    e("div", { className: "ccw-topbar" },
      e("button", { className: "ccw-back", onClick: function () { navigate(-1); } }, "← Back"),
      e("span",   { className: "ccw-topbar-title" }, "🪙 CareCoin Wallet")
    ),

    e("div", { className: "ccw-page" },

      // ── Hero balance card ───────────────────────────────────────────────
      e("div", { className: "ccw-hero glass-animate" },
        e("div", { className: "ccw-hero-left" },
          e("div", { className: "ccw-coin-circle" }, "🪙"),
          e("div", { className: "ccw-balance-num" }, loadingBal ? "…" : coins),
          e("div", { className: "ccw-balance-lbl" }, "CareCoins Balance")
        ),
        e("div", { className: "ccw-hero-right" },
          e("div", { className: "ccw-hero-stats" },
            e("div", { className: "ccw-hero-stat" },
              e("strong", null, balance.completed_tasks || 0),
              e("span",   null, "Tasks Done")
            ),
            e("div", { className: "ccw-hero-stat" },
              e("strong", null, "⭐ " + (balance.rating || 0)),
              e("span",   null, "Rating")
            ),
            e("div", { className: "ccw-hero-stat" },
              e("strong", null, "1hr = 🪙1"),
              e("span",   null, "Earn Rate")
            )
          ),
          e("p", { className: "ccw-hero-desc" },
            "Earn CareCoins by completing help requests. " +
            "Redeem them for plan upgrades, vouchers, and more."
          )
        )
      ),

      // ── Alert messages ──────────────────────────────────────────────────
      error   ? e("div", { className: "ccw-error"   }, error)   : null,
      success ? e("div", { className: "ccw-success" }, success) : null,

      // ── Tabs ────────────────────────────────────────────────────────────
      e("div", { className: "ccw-tabs" },
        e("button", {
          className: "ccw-tab" + (tab === "rewards"     ? " active" : ""),
          onClick: function () { setTab("rewards"); setError(""); setSuccess(""); }
        }, "🎁 Rewards"),
        e("button", {
          className: "ccw-tab" + (tab === "history"     ? " active" : ""),
          onClick: function () { setTab("history"); setError(""); setSuccess(""); }
        }, "📋 History"),
        e("button", {
          className: "ccw-tab" + (tab === "leaderboard" ? " active" : ""),
          onClick: function () { setTab("leaderboard"); setError(""); setSuccess(""); }
        }, "🏆 Leaderboard")
      ),

      // ══════════════════════════════════════════════════════════════════
      // REWARDS TAB — always renders from `rewards` state (fallback or API)
      // ══════════════════════════════════════════════════════════════════
      tab === "rewards"
        ? e("div", { className: "ccw-rewards-grid" },
            rewards.map(function (r, index) {
              var canAfford  = coins >= r.cost;
              var isRedeemingThis = redeeming === r.id;
              var rewardImage = REWARD_IMAGES[r.id];
              return e("div", {
                key:       r.id,
                className: "ccw-reward-card glass-animate" + (canAfford ? "" : " ccw-reward-disabled"),
                style: { animationDelay: (0.1 + index * 0.05) + "s" }
              },
                e("div", { className: "ccw-reward-icon" },
                  rewardImage
                    ? e("img", {
                        src: process.env.PUBLIC_URL + "/images/carecoin-rewards/" + rewardImage,
                        alt: r.title,
                        loading: "lazy",
                      })
                    : r.icon
                ),
                e("div", { className: "ccw-reward-cat"   }, r.category),
                e("div", { className: "ccw-reward-title" }, r.title),
                e("div", { className: "ccw-reward-desc"  }, r.description),
                e("div", { className: "ccw-reward-footer" },
                  e("span", {
                    className: "ccw-reward-cost" + (canAfford ? " can-afford" : ""),
                  }, "🪙 " + r.cost + " coins"),
                  e("button", {
                    className: "ccw-redeem-btn",
                    disabled:  !canAfford || !!redeeming,
                    onClick:   function () { redeemReward(r); },
                  },
                    isRedeemingThis ? "⏳ …"
                    : canAfford     ? "Redeem"
                    :                 "Need more"
                  )
                )
              );
            })
          )
        : null,

      // ══════════════════════════════════════════════════════════════════
      // HISTORY TAB
      // ══════════════════════════════════════════════════════════════════
      tab === "history"
        ? loadingHist
          ? e("div", { className: "ccw-loading" }, "Loading transactions…")
          : history.length === 0
          ? e("div", { className: "ccw-empty" },
              error ? null : e("div", { style: { fontSize: 36 } }, "🪙"),
              error ? null : e("div", null, "No transactions yet."),
              error ? null : e("div", { style: { fontSize: 12, color: "#94a3b8", marginTop: 6 } },
                "Complete help requests to start earning CareCoins!"
              )
            )
          : e("div", { className: "ccw-history" },
              e("div", { className: "ccw-txn-list" },
                history.map(function (t) {
                  var isEarn = t.amount > 0;
                  return e("div", { key: t.id, className: "ccw-txn-item" },
                    e("div", { className: "ccw-txn-icon" }, isEarn ? "🪙" : "🎁"),
                    e("div", { className: "ccw-txn-body" },
                      e("div", { className: "ccw-txn-desc" }, t.description || t.type),
                      e("div", { className: "ccw-txn-date" }, fmtDate(t.created_at))
                    ),
                    e("div", {
                      className: "ccw-txn-amount" + (isEarn ? " earn" : " spend"),
                    }, (isEarn ? "+" : "") + t.amount + " 🪙"),
                    e("div", { className: "ccw-txn-balance" },
                      "Balance: " + t.balance_after
                    )
                  );
                })
              )
            )
        : null,

      // ══════════════════════════════════════════════════════════════════
      // LEADERBOARD TAB
      // ══════════════════════════════════════════════════════════════════
      tab === "leaderboard"
        ? e("div", { className: "ccw-leaderboard" },
            e("div", { className: "ccw-lb-title" }, "🏆 Top CareCoins Earners This Month"),
            loadingLb
              ? e("div", { className: "ccw-loading" }, "Loading leaderboard…")
              : leaderboard.length === 0
              ? e("div", { className: "ccw-empty" },
                  error ? null : e("div", { style: { fontSize: 36 } }, "🏆"),
                  error ? null : e("div", null, "No volunteers on the leaderboard yet."),
                  error ? null : e("div", { style: { fontSize: 12, color: "#94a3b8", marginTop: 6 } },
                    "Be the first to earn CareCoins!"
                  )
                )
              : e("div", { className: "ccw-lb-list" },
                  leaderboard.map(function (v) {
                    var medal =
                      v.rank === 1 ? "🥇"
                      : v.rank === 2 ? "🥈"
                      : v.rank === 3 ? "🥉"
                      : "#" + v.rank;
                    return e("div", {
                      key:       v.rank,
                      className: "ccw-lb-item" + (v.rank <= 3 ? " top-3" : ""),
                    },
                      e("div", { className: "ccw-lb-rank" }, medal),
                      e("div", { className: "ccw-lb-av"   },
                        (v.name || "?").charAt(0).toUpperCase()
                      ),
                      e("div", { className: "ccw-lb-info" },
                        e("div", { className: "ccw-lb-name" }, v.name),
                        e("div", { className: "ccw-lb-meta" },
                          "✅ " + v.completed_tasks + " tasks · ⭐ " + v.rating
                        )
                      ),
                      e("div", { className: "ccw-lb-coins" }, "🪙 " + v.carecoins)
                    );
                  })
                )
          )
        : null

    ) // end ccw-page
  ); // end ccw-root
}

export default CareCoinWallet;