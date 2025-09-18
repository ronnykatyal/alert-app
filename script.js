// script.js
// === Notification System ===
function showNotification(message, type = "success") {
  const container = document.getElementById("notifications");

  // Create notification div
  const notif = document.createElement("div");
  notif.classList.add("notification", type);
  notif.innerText = message;

  // Add to container
  container.appendChild(notif);

  // Remove after 5s
  setTimeout(() => {
    notif.remove();
  }, 5000);
}

// 1) Define coins and initial state
const coins = {
  BTC: { currentPrice: 45000, alerts: [] },
  ETH: { currentPrice: 3200, alerts: [] },
  SOL: { currentPrice: 150, alerts: [] },
  ADA: { currentPrice: 0.45, alerts: [] },
  XRP: { currentPrice: 0.75, alerts: [] }
};
// 2) Function: dynamically create coin cards
function renderCoinCards() {
  const container = document.querySelector(".coin-list");
  container.innerHTML = ""; // clear old content

  for (const symbol in coins) {
    const c = coins[symbol];
    const card = document.createElement("div");
    card.className = "coin-card";
    card.innerHTML = `
      <h2 class="coin-title">${symbol}</h2>
      <p>Price: <span id="${symbol}-price"></span></p>
      <input id="${symbol}-alert" type="number" placeholder="Enter alert price">
      <button class="save-alert" data-symbol="${symbol}">Save Alert</button>
      <div class="alert-list" id="${symbol}-alerts"></div> <!-- 🔹 new container -->
    `;
    container.appendChild(card);
  }
}
// 2) Helper: render all prices to the page
function renderPrices() {
  for (const symbol in coins) {
    const c = coins[symbol];
    const el = document.getElementById(`${symbol}-price`);
    if (el) {
      // format with two decimals and thousands separators
      el.innerText = `$${c.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  }
}
// 🔹 NEW: render alerts under each coin card
function renderAlerts() {
  for (const symbol in coins) {
    const c = coins[symbol];
    const listEl = document.querySelector(`#${symbol}-alerts`);
    if (!listEl) continue;

    if (!c.alerts || c.alerts.length === 0) {
      listEl.innerHTML = "<p class='no-alerts'>No active alerts</p>";
      continue;
    }

    listEl.innerHTML = c.alerts
      .map(price => `<p class="active-alert">🔔 $${price}</p>`)
      .join("");
  }
}
// 3) Called by the button: save the user's alert for a given coin
function setAlert(symbol, buttonEl) {
  symbol = symbol.toUpperCase();
  const c = coins[symbol];
  if (!c) return showNotification(`❌ Unknown coin: ${symbol}`, "error");

  const inputEl = document.querySelector(`#${symbol}-alert`);
  if (!inputEl) return showNotification(`❌ Input element not found for ${symbol}`, "error");

  const val = inputEl.value;
  if (!val) {
    showNotification('⚠️ Please enter a price first!', "error");
    return;
  }

  const parsedVal = parseFloat(val);
  if (isNaN(parsedVal)) {
    showNotification('⚠️ Please enter a valid number', "error");
    return;
  }

  // 🔹 initialize alerts array if not already present
  if (!Array.isArray(c.alerts)) {
    c.alerts = [];
  }

  // 🔹 push this alert into the list
  c.alerts.push(parsedVal);

  showNotification(`✅ Alert added for ${symbol} at $${parsedVal}`, "success");
  inputEl.value = ""; // clear input after save
  
  renderAlerts(); // 🔹 refresh list

}

// keep the value visible until triggered or cleared
// 4) Simulate small price movements so we can test alerts without real API
function updatePricesRandomly() {
  for (const symbol in coins) {
    const c = coins[symbol];
    // random percent between -1% and +1%
    const pct = (Math.random() - 0.5) * 0.08; // -0.01 .. +0.01
    c.currentPrice = +(c.currentPrice * (1 + pct)).toFixed(2);
  }
  renderPrices();
}

// 5) Check alerts for all coins and trigger if condition met
function checkAlerts() {
  for (const symbol in coins) {
    const c = coins[symbol];
    if (c.alerts.length > 0) {
      // check each alert
      c.alerts = c.alerts.filter(alertPrice => {
        if (c.currentPrice >= alertPrice) {
          showNotification(
            `🚨 ${symbol} has reached $${c.currentPrice} (alert was $${alertPrice})`,
            "alert"
          );
          return false; // remove this alert once triggered
        }
        return true; // keep alert if not triggered yet
      });
      renderAlerts(); // 🔹 refresh list
    }
  }
}

// === DOM ready: attach event listeners and start loop ===
document.addEventListener('DOMContentLoaded', () => {
  renderCoinCards();
  renderPrices();

  // Event delegation: listen on container and handle clicks on buttons with class 'save-alert'
  const coinList = document.querySelector('.coin-list');
  if (coinList) {
    coinList.addEventListener('click', (evt) => {
      // find closest button with class 'save-alert' (works if user clicks child text)
      const btn = evt.target.closest('button.save-alert');
      if (!btn) return;             // not a save button click
      const symbol = btn.dataset.symbol; // read data-symbol attribute
      setAlert(symbol, btn);
    });
  }

  // start periodic updates + checks
  setInterval(() => {
    updatePricesRandomly();
    checkAlerts();
  }, 5000);
});
