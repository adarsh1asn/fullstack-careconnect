/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api.js";

var e = React.createElement;

/* ── Inject CSS once ─────────────────────────────────────────────────────── */
var _subCSSInjected=false;
function injectSubCSS(){
  if(_subCSSInjected)return;_subCSSInjected=true;
  var s=document.createElement("style");
  s.innerHTML=`
  .sub-root{font-family:var(--font-main);background:transparent;min-height:100vh;color:var(--text-main)}
  .sub-topbar{
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: var(--glass-blur);
    -webkit-backdrop-filter: var(--glass-blur);
    border-bottom: 1px solid var(--glass-border);
    display:flex;align-items:center;
    justify-content:space-between;padding:0 28px;height:60px;
    position:sticky;top:0;z-index:50
  }
  .sub-back-btn{
    background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.2);
    color: #fff; padding: 8px 18px;
    border-radius: 9px; font-size: 14px; font-weight: 700; cursor: pointer;
    transition: all 0.2s; font-family: inherit;
  }
  .sub-back-btn:hover{background: rgba(255,255,255,0.22); transform: translateX(-3px);}
  .sub-brand{font-size:18px;font-weight:800;color:#fff;letter-spacing:-0.5px}
  .sub-topbar-plan{font-size:14px;font-weight:700;color:rgba(255,255,255,0.8)}
  .sub-main{max-width:1100px;margin:0 auto;padding:40px 24px 80px}
  .sub-hero{text-align:center;margin-bottom:40px}
  .sub-hero h1{font-size:32px;font-weight:800;color:#1e3a8a;margin-bottom:12px;letter-spacing:-0.8px}
  .sub-hero p{font-size:16px;color:#475569;margin-bottom:24px}
  .sub-active-badge{
    display:inline-block; border:1px solid; border-radius:30px; 
    padding:8px 24px; font-size:13px; font-weight:800;
    text-transform: uppercase; letter-spacing: 0.5px;
    background: rgba(255,255,255,0.4);
    backdrop-filter: blur(4px);
  }
  .sub-alert-success{background:#f0fdf4;border:1px solid #86efac;color:#15803d;border-radius:12px;padding:14px 20px;font-size:14px;font-weight:700;margin-bottom:24px}
  .sub-alert-error{background:#fef2f2;border:1px solid #fecaca;color:#dc2626;border-radius:12px;padding:14px 20px;font-size:14px;font-weight:700;margin-bottom:24px}
  .sub-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;height:60vh;gap:16px;color:#64748b}
  .sub-spinner{width:36px;height:36px;border:3px solid rgba(0,0,0,0.1);border-top-color:#1a56db;border-radius:50%;animation:subSpin .7s linear infinite}
  @keyframes subSpin{to{transform:rotate(360deg)}}
  .sub-plans-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-bottom:60px}
  .sub-plan-card{
    background: var(--warm-tint);
    backdrop-filter: var(--glass-blur);
    -webkit-backdrop-filter: var(--glass-blur);
    border-radius: 28px; padding: 32px 28px;
    position:relative; transition:all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    display:flex; flex-direction:column;
    border: 1px solid var(--glass-border);
    box-shadow: var(--glass-shadow);
  }
  .sub-plan-card:hover{transform:translateY(-8px);box-shadow: 0 20px 48px rgba(31, 38, 135, 0.12); border-color: rgba(26,86,219,0.3); background: rgba(255,255,255,0.9);}
  .sub-plan-current{border: 2px solid #1a56db !important; box-shadow: 0 0 0 4px rgba(26,86,219,0.1) !important;}
  .sub-popular-tag,.sub-current-tag{position:absolute;top:-14px;left:50%;transform:translateX(-50%);
    font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:1px;padding:5px 16px;border-radius:20px;color:#fff;white-space:nowrap;box-shadow: 0 4px 12px rgba(0,0,0,0.1);}
  .sub-plan-header{text-align:center;margin-bottom:24px}
  .sub-plan-emoji{font-size:48px;display:block;margin-bottom:10px;filter: drop-shadow(0 4px 8px rgba(0,0,0,0.1));}
  .sub-plan-name{font-size:22px;font-weight:800;margin-bottom:12px;letter-spacing:-0.5px}
  .sub-price-row{display:flex;align-items:baseline;gap:2px;justify-content:center}
  .sub-price-free{font-size:24px;font-weight:800;color:#64748b}
  .sub-price-sym{font-size:20px;font-weight:700;color:#1a56db}
  .sub-price-num{font-size:40px;font-weight:900;color:#0f172a}
  .sub-price-per{font-size:14px;color:#94a3b8;font-weight:600}
  .sub-features{list-style:none;display:flex;flex-direction:column;gap:10px;margin-bottom:24px;flex:1}
  .sub-feat-ok,.sub-feat-no{display:flex;align-items:flex-start;gap:10px;font-size:14px;color:#475569;line-height:1.5}
  .sub-feat-no{opacity:.4; text-decoration: line-through;}
  .sub-feat-icon{flex-shrink:0;margin-top:2px}
  .sub-select-btn{
    width:100%;padding:14px;border-radius:12px;font-size:15px;font-weight:800;
    cursor:pointer;border:none;color:#fff;transition:all 0.2s;margin-top:auto;
    font-family:inherit; box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  }
  .sub-select-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 24px rgba(29, 86, 219, 0.3);}
  .sub-select-btn:disabled{opacity:.6;cursor:not-allowed;box-shadow:none}
  .sub-select-current{background:#f0fdf4 !important;color:#16a34a !important;border:1px solid #86efac !important;box-shadow:none !important}
  .sub-compare-section{margin-bottom:60px}
  .sub-compare-section h2{font-size:22px;font-weight:800;color:#1e3a8a;margin-bottom:20px;letter-spacing:-0.4px}
  .sub-table-wrap{
    overflow-x:auto; background:rgba(255,255,255,0.4); 
    backdrop-filter: blur(8px);
    border-radius:20px; box-shadow:var(--glass-shadow);
    border: 1px solid var(--glass-border);
  }
  .sub-table{width:100%;border-collapse:collapse;font-size:14px}
  .sub-table th{background:rgba(13, 31, 60, 0.8);color:#fff;padding:16px 20px;text-align:center;font-weight:800;font-size:12px;text-transform:uppercase;letter-spacing:0.5px}
  .sub-table th:first-child,.sub-th-feature{text-align:left !important}
  .sub-th-active{background:rgba(26, 86, 219, 0.9) !important}
  .sub-table td{padding:14px 20px;border-bottom:1px solid rgba(0,0,0,0.05);text-align:center;color:#475569;font-weight:500}
  .sub-td-label{text-align:left;font-weight:700;color:#0f172a}
  .sub-td-active{background:rgba(239, 246, 255, 0.5);font-weight:800;color:#1a56db}
  .sub-table tbody tr:last-child td{border-bottom:none}
  .sub-table tbody tr:hover{background:rgba(255,255,255,0.3)}
  .sub-faq{margin-top:40px}
  .sub-faq h2{font-size:22px;font-weight:800;color:#1e3a8a;margin-bottom:20px}
  .sub-faq-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}
  .sub-faq-card{
    background:rgba(255,255,255,0.4); border-radius:18px; padding:24px; 
    border:1px solid var(--glass-border); box-shadow:var(--glass-shadow);
    backdrop-filter: blur(6px);
  }
  .sub-faq-card h4{font-size:16px;font-weight:700;color:#0f172a;margin-bottom:8px}
  .sub-faq-card p{font-size:14px;color:#64748b;line-height:1.6}
  .sub-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(4px)}
  .sub-modal{background:#fff;border-radius:24px;padding:40px 32px;width:100%;max-width:440px;box-shadow:0 24px 64px rgba(0,0,0,.2);text-align:center;border:1px solid rgba(255,255,255,0.2)}
  .sub-modal-icon{font-size:60px;margin-bottom:20px;filter: drop-shadow(0 4px 12px rgba(0,0,0,0.1));}
  .sub-modal h3{font-size:22px;font-weight:800;color:#0f172a;margin-bottom:12px}
  .sub-modal p{font-size:15px;color:#64748b;margin-bottom:32px;line-height:1.6}
  .sub-modal-btns{display:flex;gap:12px}
  .sub-modal-cancel{flex:1;padding:14px;background:#f1f5f9;border:1.5px solid #e2e8f0;border-radius:12px;
    font-size:15px;font-weight:700;color:#475569;cursor:pointer;font-family:inherit;transition:all 0.2s}
  .sub-modal-cancel:hover:not(:disabled){background:#e2e8f0}
  .sub-modal-confirm{flex:1;padding:14px;border:none;border-radius:12px;font-size:15px;font-weight:800;
    color:#fff;cursor:pointer;font-family:inherit;transition:all 0.2s;box-shadow: 0 4px 12px rgba(0,0,0,0.15)}
  .sub-modal-confirm:hover:not(:disabled){transform:translateY(-2px);opacity:0.95}
  .sub-modal-cancel:disabled,.sub-modal-confirm:disabled{opacity:.6;cursor:not-allowed}
  @media(max-width:900px){.sub-plans-grid{grid-template-columns:1fr;max-width:480px;margin-left:auto;margin-right:auto}.sub-faq-grid{grid-template-columns:1fr}}
  @media(max-width:600px){.sub-main{padding:24px 16px 60px}.sub-topbar{padding:0 16px}.sub-hero h1{font-size:24px}.sub-plan-card{padding:24px 20px}}
  `;
  document.head.appendChild(s);
}

var USER_PLANS=[
  {id:"free",   name:"Free",    badge:"🆓",price:0,  color:"#64748b",bg:"#f8fafc",border:"#e2e8f0",
    features:[{l:"3 help requests/month",ok:true},{l:"SOS emergency alerts",ok:true},{l:"Basic volunteer matching",ok:true},{l:"Priority matching",ok:false},{l:"CareCoins bonus",ok:false},{l:"Unlimited requests",ok:false}]},
  {id:"premium",name:"Premium", badge:"⭐",price:99, color:"#1a56db",bg:"#eff6ff",border:"#93c5fd",popular:true,
    features:[{l:"15 help requests/month",ok:true},{l:"SOS emergency alerts",ok:true},{l:"Priority volunteer matching",ok:true},{l:"+20 CareCoins bonus/month",ok:true},{l:"Faster response time",ok:true},{l:"Unlimited requests",ok:false}]},
  {id:"gold",   name:"Gold",    badge:"🥇",price:199,color:"#d97706",bg:"#fffbeb",border:"#fcd34d",
    features:[{l:"Unlimited help requests",ok:true},{l:"SOS emergency alerts",ok:true},{l:"Priority volunteer matching",ok:true},{l:"+50 CareCoins bonus/month",ok:true},{l:"Fastest response time",ok:true},{l:"Gold badge on profile",ok:true}]},
];
var VOL_PLANS=[
  {id:"free",badge:"🆓",price:0,  color:"#64748b",bg:"#f8fafc",border:"#e2e8f0",
    features:[{l:"5 tasks/month",ok:true},{l:"SOS emergency alerts",ok:true},{l:"Earn CareCoins",ok:true},{l:"Priority task access",ok:false},{l:"CareCoins bonus",ok:false},{l:"Unlimited tasks",ok:false}]},
  {id:"premium",name:"Premium", badge:"⭐",price:99, color:"#1a56db",bg:"#eff6ff",border:"#93c5fd",popular:true,
    features:[{l:"30 tasks/month",ok:true},{l:"SOS emergency alerts",ok:true},{l:"Earn CareCoins",ok:true},{l:"Priority task access",ok:true},{l:"+20 CareCoins bonus/month",ok:true},{l:"Unlimited tasks",ok:false}]},
  {id:"gold",   name:"Gold",    badge:"🥇",price:199,color:"#d97706",bg:"#fffbeb",border:"#fcd34d",
    features:[{l:"Unlimited tasks",ok:true},{l:"SOS emergency alerts",ok:true},{l:"Earn CareCoins",ok:true},{l:"Priority task access",ok:true},{l:"+50 CareCoins bonus/month",ok:true},{l:"Gold volunteer badge",ok:true}]},
];
var CMP_USER=[["Requests/month","3","15","Unlimited"],["SOS Alerts","✅","✅","✅"],["Priority Matching","❌","✅","✅"],["CareCoins Bonus","None","+20/mo","+50/mo"],["Response Time","Standard","Faster","Fastest"],["Price","Free","₹99/mo","₹199/mo"]];
var CMP_VOL =[["Tasks/month","5","30","Unlimited"],["SOS Alerts","✅","✅","✅"],["Priority Access","❌","✅","✅"],["CareCoins Bonus","None","+20/mo","+50/mo"],["Response Time","Standard","Faster","Fastest"],["Price","Free","₹99/mo","₹199/mo"]];

function Subscription(){
  injectSubCSS();
  var navigate=useNavigate();
  var user=null;
  try{user=JSON.parse(localStorage.getItem("user")||"{}");}catch(x){}
  var isVol=user&&user.role==="volunteer";
  var PLANS=isVol?VOL_PLANS:USER_PLANS;
  var CMP=isVol?CMP_VOL:CMP_USER;

  var s1=useState(null);  var sub=s1[0];       var setSub=s1[1];
  var s2=useState(true);  var loading=s2[0];   var setLoading=s2[1];
  var s3=useState(null);  var confirm=s3[0];   var setConfirm=s3[1];
  var s4=useState(false); var upgrading=s4[0]; var setUpgrading=s4[1];
  var s5=useState("");    var success=s5[0];   var setSuccess=s5[1];
  var s6=useState("");    var error=s6[0];     var setError=s6[1];

  useEffect(function(){
    API.get("/subscription/my")
      .then(function(r){setSub(r.data);})
      .catch(function(){setError("Could not load subscription.");})
      .finally(function(){setLoading(false);});
  },[]);

  function handleConfirm(){
    setUpgrading(true);setError("");
    API.post("/subscription/upgrade",{plan:confirm.id})
      .then(function(r){setSub(r.data);setSuccess("🎉 You are now on the "+confirm.name+" plan!");setConfirm(null);setTimeout(function(){setSuccess("");},5000);})
      .catch(function(er){setError(er.response&&er.response.data&&er.response.data.msg?er.response.data.msg:"Upgrade failed.");setConfirm(null);})
      .finally(function(){setUpgrading(false);});
  }

  var currentPlan=sub?sub.plan:"free";
  var currentObj=PLANS.find(function(p){return p.id===currentPlan;})||PLANS[0];

  return e("div",{className:"sub-root"},
    /* TOPBAR */
    e("header",{className:"sub-topbar"},
      e("button",{className:"sub-back-btn",onClick:function(){navigate(-1);}},"← Back"),
      e("div",{className:"sub-brand"},"🤝 CareConnect"),
      e("div",{className:"sub-topbar-plan"},currentObj.badge+" "+currentObj.name)
    ),
    e("div",{className:"sub-main"},
      /* HERO */
      e("div",{className:"sub-hero"},
        e("h1",null,isVol?"🤝 Volunteer Plans":"🌟 Choose Your Plan"),
        e("p",null,isVol?"Unlock more tasks, priority access, and CareCoins bonuses.":"Get more requests, priority matching, and exclusive benefits."),
        sub?e("div",{className:"sub-active-badge",style:{borderColor:currentObj.color,color:currentObj.color}},currentObj.badge+" Active: "+currentObj.name+" Plan"):null
      ),
      success?e("div",{className:"sub-alert-success"},success):null,
      error  ?e("div",{className:"sub-alert-error"},"⚠️ "+error):null,
      loading?e("div",{className:"sub-loading"},e("div",{className:"sub-spinner"}),e("p",null,"Loading…")):null,
      /* PLAN CARDS */
      !loading?e("div",{className:"sub-plans-grid"},
        PLANS.map(function(pl, idx){
          var isCurr=currentPlan===pl.id;
          return e("div",{key:pl.id,className:"sub-plan-card glass-animate"+(isCurr?" sub-plan-current":""),style:{borderColor:isCurr?pl.color:pl.border,background:isCurr?pl.bg:"#fff",animationDelay:(idx*0.1)+"s"}},
            pl.popular&&!isCurr?e("div",{className:"sub-popular-tag",style:{background:pl.color}},"⭐ Most Popular"):null,
            isCurr?e("div",{className:"sub-current-tag",style:{background:"#22c55e"}},"✓ Current Plan"):null,
            e("div",{className:"sub-plan-header"},
              e("span",{className:"sub-plan-emoji"},pl.badge),
              e("h3",{className:"sub-plan-name",style:{color:pl.color}},pl.name),
              e("div",{className:"sub-price-row"},
                pl.price===0?e("span",{className:"sub-price-free"},"Free Forever")
                  :e("span",null,e("span",{className:"sub-price-sym"},"₹"),e("span",{className:"sub-price-num"},pl.price),e("span",{className:"sub-price-per"},"/month"))
              )
            ),
            e("ul",{className:"sub-features"},
              pl.features.map(function(f,i){
                return e("li",{key:i,className:f.ok?"sub-feat-ok":"sub-feat-no"},
                  e("span",{className:"sub-feat-icon"},f.ok?"✅":"❌"),e("span",null,f.l));
              })
            ),
            e("button",{className:"sub-select-btn"+(isCurr?" sub-select-current":""),
              style:isCurr?{}:{background:pl.color},disabled:isCurr||upgrading,
              onClick:function(){if(!isCurr)setConfirm(pl);}},
              isCurr?"✓ Current Plan":pl.price===0?"Downgrade to Free":"Get "+pl.name)
          );
        })
      ):null,
      /* COMPARISON TABLE */
      !loading?e("div",{className:"sub-compare-section"},
        e("h2",null,"📊 Feature Comparison"),
        e("div",{className:"sub-table-wrap"},
          e("table",{className:"sub-table"},
            e("thead",null,e("tr",null,
              e("th",{className:"sub-th-feature"},"Feature"),
              e("th",null,"🆓 Free"),
              e("th",{className:currentPlan==="premium"?"sub-th-active":""},"⭐ Premium"),
              e("th",{className:currentPlan==="gold"?"sub-th-active":""},"🥇 Gold")
            )),
            e("tbody",null,CMP.map(function(row,i){
              return e("tr",{key:i},
                e("td",{className:"sub-td-label"},row[0]),
                e("td",{className:currentPlan==="free"?"sub-td-active":""},row[1]),
                e("td",{className:currentPlan==="premium"?"sub-td-active":""},row[2]),
                e("td",{className:currentPlan==="gold"?"sub-td-active":""},row[3])
              );
            }))
          )
        )
      ):null,
      /* FAQ */
      !loading?e("div",{className:"sub-faq"},
        e("h2",null,"❓ Common Questions"),
        e("div",{className:"sub-faq-grid"},
          [["Can I cancel anytime?","Yes. Downgrade to Free at any time from this page."],
           ["Is there a real payment?","This is a demo project — no real payment is processed."],
           ["What happens when plan expires?","Your plan automatically downgrades to Free."],
           ["Do volunteers need a plan?","Volunteers have their own plans with task limits and CareCoins bonuses."]
          ].map(function(qa,i){
            return e("div",{key:i,className:"sub-faq-card"},e("h4",null,qa[0]),e("p",null,qa[1]));
          })
        )
      ):null
    ),
    /* CONFIRM MODAL */
    confirm?e("div",{className:"sub-modal-overlay",onClick:function(){setConfirm(null);}},
      e("div",{className:"sub-modal",onClick:function(ev){ev.stopPropagation();}},
        e("div",{className:"sub-modal-icon"},confirm.badge),
        e("h3",null,confirm.price===0?"Downgrade to Free?":"Upgrade to "+confirm.name+"?"),
        e("p",null,confirm.price===0?"You will lose current plan benefits.":"₹"+confirm.price+"/month will be charged. (Demo — no real payment)"),
        e("div",{className:"sub-modal-btns"},
          e("button",{className:"sub-modal-cancel",onClick:function(){setConfirm(null);},disabled:upgrading},"Cancel"),
          e("button",{className:"sub-modal-confirm",style:{background:confirm.color},onClick:handleConfirm,disabled:upgrading},upgrading?"Processing…":"Confirm")
        )
      )
    ):null
  );
}

export default Subscription;