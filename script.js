// ===== script.js (full enhanced) =====

// Simple notification system
function showNotification(msg, type = "success") {
  const container = document.getElementById("notifications");
  const n = document.createElement("div");
  n.className = "notification" + (type === "error" ? " error" : "");
  n.innerText = msg;
  container.appendChild(n);
  setTimeout(() => n.remove(), 4200);
}

// map importance -> color
const importanceColors = {
  1: "#9ea7a7", // least - grey
  2: "#64b5f6", // blue
  3: "#ffeb3b", // yellow
  4: "#ff9800", // orange
  5: "#ef5350"  // red (most)
};

// ---------- Coins initial state (alerts array + simulated stats) ----------
const coins = {
  BTC: { currentPrice: 45000, alerts: [], ch1: 0.2, ch4: 0.8, ch24: 2.3, marketCap: "900B" },
  ETH: { currentPrice: 3200, alerts: [], ch1: -0.1, ch4: 1.2, ch24: 4.1, marketCap: "360B" },
  SOL: { currentPrice: 150, alerts: [], ch1: 0.5, ch4: 0.9, ch24: 8.4, marketCap: "45B" },
  ADA: { currentPrice: 0.45, alerts: [], ch1: -0.2, ch4: -0.8, ch24: 3.2, marketCap: "15B" },
  XRP: { currentPrice: 0.75, alerts: [], ch1: 0.1, ch4: -0.5, ch24: 1.0, marketCap: "30B" },
  MATIC:{ currentPrice:0.95, alerts:[], ch1:0.3,ch4:1.5,ch24:5.2, marketCap: "12B"}
};

// localStorage helpers
function loadAlertsFromStorage() {
  try {
    const raw = localStorage.getItem("savedAlerts_v1");
    if (!raw) return;
    const obj = JSON.parse(raw);
    for (const sym in obj) {
      if (coins[sym]) coins[sym].alerts = obj[sym];
    }
  } catch (e) {
    console.warn("load failed", e);
  }
}
function saveAlertsToStorage() {
  const out = {};
  for (const s in coins) out[s] = coins[s].alerts;
  localStorage.setItem("savedAlerts_v1", JSON.stringify(out));
}

// ---------- Ticker rendering (smooth loop by duplicating items) ----------
function renderTicker() {
  const target = document.getElementById("ticker-content");
  if (!target) return;
  const items = [];
  for (const s in coins) {
    const c = coins[s];
    const ch = c.ch24?.toFixed(2) ?? 0;
    const cls = c.ch24 >= 0 ? "chg-pos" : "chg-neg";
    items.push(`<span class="ticker-item">${s} <span class="${cls}">${ch}%</span></span>`);
  }
  // duplicate for seamless scroll, wrap in container that animates via CSS
  target.parentElement.classList.add("ticker-animate");
  target.innerHTML = items.join("") + items.join("");
}

// ---------- Render coin selector in form ----------
function renderCoinSelector() {
  const sel = document.getElementById("coin-select");
  if (!sel) return;
  sel.innerHTML = "";
  for (const s in coins) {
    const o = document.createElement("option");
    o.value = s; o.innerText = s;
    sel.appendChild(o);
  }
}

// ---------- Render active alerts grouped by color then symbol ----------
function renderAlerts() {
  const container = document.getElementById("alerts-body");
  if (!container) return;
  // Build groups keyed by color -> within color keyed by symbol
  const groups = {};
  for (const sym in coins) {
    const arr = coins[sym].alerts || [];
    for (const a of arr) {
      const color = a.color || importanceColors[3];
      if (!groups[color]) groups[color] = {};
      if (!groups[color][sym]) groups[color][sym] = [];
      groups[color][sym].push(a);
    }
  }

  // If no alerts at all
  const hasAny = Object.keys(groups).length > 0;
  if (!hasAny) {
    container.innerHTML = "<p style='color:#9fbfb0;font-style:italic'>No active alerts</p>";
    return;
  }

  // Render groups: color block -> symbols -> alerts
  let out = "";
  for (const color in groups) {
    out += `<div class="group" style="border-left:6px solid ${color}">`;
    out += `<div class="group-title"><div class="color-dot" style="background:${color}"></div>Label ${color}</div>`;
    const symObj = groups[color];
    for (const sym in symObj) {
      out += `<div style="margin-bottom:6px"><strong style="color:#dff6f0">${sym}</strong></div>`;
      for (const a of symObj[sym]) {
        out += `<div class="alert-row" data-id="${a.id}">
                  <div class="alert-label"><div class="color-dot" style="background:${a.color}"></div>
                    <div>${a.note? a.note + " • ":""}$${a.price}</div>
                  </div>
                  <div>
                    <button class="delete-alert" data-symbol="${sym}" data-id="${a.id}">❌</button>
                  </div>
                </div>`;
      }
    }
    out += `</div>`;
  }
  container.innerHTML = out;

  // attach delete listeners
  container.querySelectorAll(".delete-alert").forEach(btn => {
    btn.onclick = () => {
      const sym = btn.dataset.symbol;
      const id = btn.dataset.id;
      coins[sym].alerts = coins[sym].alerts.filter(x => String(x.id) !== String(id));
      saveAlertsToStorage();
      renderAlerts();
      showNotification("Alert deleted", "success");
    };
  });
}

// ---------- Save new alert from form ----------
function saveAlertFromForm() {
  const sym = document.getElementById("coin-select").value;
  const price = parseFloat(document.getElementById("price-input").value);
  const note = document.getElementById("note-select").value || "";
  const importance = document.getElementById("importance").value || "3";
  const color = importanceColors[importance] || importanceColors[3];

  if (!sym || isNaN(price)) {
    showNotification("Enter a valid symbol & price", "error");
    return;
  }

  // add with unique id
  const alertObj = { id: Date.now() + Math.floor(Math.random()*999), price, note, color: color };
  if (!coins[sym].alerts) coins[sym].alerts = [];
  coins[sym].alerts.push(alertObj);
  saveAlertsToStorage();
  renderAlerts();
  showNotification(`✅ Alert added ${sym} $${price}`, "success");

  // clear fields
  document.getElementById("price-input").value = "";
  document.getElementById("note-select").value = "";
  document.getElementById("importance").value = "3";
}

// ---------- Price simulation & movers ----------
function updatePricesSim() {
  for (const s in coins) {
    const c = coins[s];
    const pct = (Math.random() - 0.5) * 0.02; // ±1%
    c.currentPrice = +(c.currentPrice * (1 + pct)).toFixed(6);
    c.ch1 = +(c.ch1 + (Math.random()-0.5)*0.4).toFixed(2);
    c.ch4 = +(c.ch4 + (Math.random()-0.5)*0.8).toFixed(2);
    c.ch24 = +(c.ch24 + (Math.random()-0.5)*2).toFixed(2);
  }
  renderTicker();
  renderMovers();
  checkAlerts();
  renderAlerts();
  renderTopCryptos();
}

// ---------- Render movers (right) with ranking and colors ----------
function renderMovers() {
  const target = document.getElementById("movers-body");
  if (!target) return;
  const arr = Object.keys(coins).map(s => ({ s, ...coins[s] }));
  arr.sort((a,b) => Math.abs(b.ch24) - Math.abs(a.ch24)); // by impact
  const top = arr.slice(0,6);
  let html = "";
  top.forEach((item, idx) => {
    const ch1 = item.ch1>=0?`+${item.ch1}%`:`${item.ch1}%`;
    const ch4 = item.ch4>=0?`+${item.ch4}%`:`${item.ch4}%`;
    const ch24 = item.ch24>=0?`+${item.ch24}%`:`${item.ch24}%`;
    const color = item.ch24 >= 0 ? "#7ef29a" : "#ff8080";
    html += `<div class="mover-row"><div class="sym">${idx+1}. ${item.s}</div>
              <div class="chg" style="color:${color}">1h ${ch1} • 4h ${ch4} • 24h ${ch24}</div></div>`;
  });
  target.innerHTML = html;
}

// ---------- Top cryptos tiles (click opens TradingView in new tab) ----------
function renderTopCryptos() {
  const container = document.getElementById("top-cryptos");
  if (!container) return;
  // sort by market cap or 24h change — here simple by ch24 absolute
  const arr = Object.keys(coins).map(s => ({ s, ...coins[s] }));
  arr.sort((a,b) => Math.abs(b.ch24) - Math.abs(a.ch24));
  const top = arr.slice(0,10);
  container.innerHTML = top.map(c => `
    <div class="crypto-tile">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong>${c.s}</strong>
        <span style="color:${c.ch24>=0? '#7ef29a':'#ff8080'}">${c.ch24>=0? '+' : ''}${c.ch24}%</span>
      </div>
      <div style="margin-top:6px;color:#bdebd9">MCAP: ${c.marketCap || '-'}</div>
      <div style="margin-top:8px;">
        <a href="https://www.tradingview.com/symbols/${c.s}USD/" target="_blank">TradingView ↗</a>
        <span style="margin-left:10px"><a href="details.html?symbol=${c.s}">Details ↗</a></span>
      </div>
    </div>`).join("");
}

// ---------- Alerts checking (trigger when price >= alert price) ----------
function checkAlerts() {
  let changed = false;
  for (const s in coins) {
    const c = coins[s];
    if (!c.alerts || c.alerts.length === 0) continue;
    const remaining = [];
    for (const a of c.alerts) {
      if (c.currentPrice >= a.price) {
        showNotification(`🚨 ${s} reached $${c.currentPrice} (alert $${a.price})`, "success");
        changed = true;
      } else {
        remaining.push(a);
      }
    }
    coins[s].alerts = remaining;
    if (changed) saveAlertsToStorage();
  }
  if (changed) renderAlerts();
}

// ---------- Collapsible toggles ----------
function setupCollapsibles() {
  document.querySelectorAll(".collapse-toggle").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.target;
      const body = document.getElementById(id);
      if (!body) return;
      if (body.style.display === "none" || getComputedStyle(body).display === "none") {
        body.style.display = "block"; btn.innerText = btn.innerText.replace("▲","▼").replace("▼","▲");
      } else {
        body.style.display = "none"; btn.innerText = btn.innerText.replace("▲","▼").replace("▼","▲");
      }
    };
  });
}

// ---------- INIT on DOM ready ----------
document.addEventListener("DOMContentLoaded", () => {
  loadAlertsFromStorage();
  renderCoinSelector();
  renderTicker();
  renderMovers();
  renderAlerts();
  renderTopCryptos();

  // wire save button
  document.getElementById("save-alert-btn").addEventListener("click", saveAlertFromForm);

  // collapse setup
  setupCollapsibles();

  // run simulation every 5s
  setInterval(updatePricesSim, 5000);
});
