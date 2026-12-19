(async () => {
  "use strict";
  const M = window.TesseraMatrix;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const APP_NAMES = {
    clock: "Clock", date: "Date", weather: "Weather", temperature: "Room temperature", humidity: "Humidity",
    calendar: "Calendar", currency: "EUR/HUF", stats: "GitHub stars",
    notification: "Notification", timer: "Timer", alarm: "Wake-up alarm",
  };
  const COLOR_CHOICES = [["#EF9F27", "Amber"], ["#5DCAA5", "Teal"], ["#378ADD", "Blue"], ["#E24B4A", "Red"], ["#E4F1EC", "White"]];

  const dev = await M.connect();
  $("#demo-badge").hidden = !dev.demo;
  dev.onSound((id) => M.play(id));

  // ---------- Helpers ----------
  let toastTimer;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }
  const fail = (err) => toast("Couldn't reach the clock. " + (err && err.message ? err.message : ""));

  function iconCanvas(pixels, size) {
    const c = document.createElement("canvas");
    c.width = 8; c.height = 8;
    c.style.width = size + "px"; c.style.height = size + "px";
    const ctx = c.getContext("2d");
    (pixels || []).forEach((col, i) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i % 8, Math.floor(i / 8), 1, 1); } });
    return c;
  }
  const mmss = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");

  // ---------- Live mirror ----------
  const draw = M.mount($("#matrix"));
  setInterval(() => draw(dev.render(), dev.level()), 50);
  $$("[data-press]").forEach((b) => b.addEventListener("click", () => dev.press(b.dataset.press).then(refreshState, fail)));

  // ---------- Tabs ----------
  function showTab() {
    const id = (location.hash || "#overview").slice(1);
    const known = $$("[data-tab]").some((a) => a.dataset.tab === id) ? id : "overview";
    $$("[data-tab]").forEach((a) => a.setAttribute("aria-selected", String(a.dataset.tab === known)));
    $$(".panel").forEach((p) => { p.hidden = p.id !== "panel-" + known; });
  }
  window.addEventListener("hashchange", showTab);
  showTab();

  // ---------- State ----------
  function formatUptime(s) {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return (d ? d + "d " : "") + h + "h " + m + "m";
  }
  const signal = (rssi) => (rssi >= -60 ? "strong" : rssi >= -72 ? "good" : "weak");
  const host = () => (dev.demo ? "tessera.local" : location.host);

  async function refreshState() {
    let s;
    try { s = await dev.getState(); } catch (e) { return; }
    $("#device-name").textContent = s.name;
    document.title = s.name;
    const app = s.app && s.app.startsWith("custom:") ? s.app.slice(7) + " (custom)" : APP_NAMES[s.app] || s.app || "nothing";
    $("#now-showing").textContent = app;
    $("#v-temp").textContent = s.sensors.temperature.toFixed(1) + " °C";
    $("#v-hum").textContent = Math.round(s.sensors.humidity) + " % humidity";
    if (s.weather) { $("#v-out").textContent = s.weather.temperature + " °C"; $("#v-out-src").textContent = s.weather.source; }
    if (s.currency) { $("#v-rate").textContent = s.currency.value.toFixed(1); $("#v-rate-src").textContent = s.currency.source; }
    if (s.nextEvent) {
      $("#v-event").textContent = s.nextEvent.title;
      $("#v-event-time").textContent = new Date(s.nextEvent.start).toTimeString().slice(0, 5);
    } else { $("#v-event").textContent = "Nothing coming up"; $("#v-event-time").textContent = ""; }
    $("#chip-wifi").textContent = "Wi-Fi " + signal(s.wifi.rssi);
    $("#chip-battery").textContent = "Battery " + s.battery.percent + "%";
    $("#i-version").textContent = s.version;
    $("#i-wifi").textContent = s.wifi.ssid + " (" + s.wifi.rssi + " dBm)";
    $("#i-ip").textContent = s.wifi.ip;
    $("#i-uptime").textContent = formatUptime(s.system.uptime);
    $("#i-heap").textContent = Math.round(s.system.freeHeap / 1024) + " KB";
    $("#i-battery").textContent = s.battery.percent + " %" + (s.battery.charging ? ", charging" : "");
    const t = s.timer;
    $("#timer-status").textContent = !t ? "No timer running."
      : t.mode === "pomodoro" ? (t.phase === "focus" ? "Focus" : "Break") + ": " + mmss(t.remaining) + " left"
      : "Timer: " + mmss(t.remaining) + " left";
    $("#mqtt-status").textContent = s.mqtt && s.mqtt.connected ? "Connected to the broker." : dev.demo ? "Demo: there is no broker to connect to." : "Not connected.";
    $("#curl-example").textContent =
      "curl -X POST http://" + host() + "/api/notify \\\n" +
      "  -H 'Content-Type: application/json' \\\n" +
      "  -d '{\"text\": \"Kész a mosógép\", \"icon\": \"bell\"}'";
  }
  refreshState();
  setInterval(refreshState, 1000);
  dev.subscribe(refreshState);

  // ---------- Settings ----------
  Object.entries(M.MELODIES).forEach(([id, m]) => {
    $$("[data-melody]").forEach((sel) => { const o = document.createElement("option"); o.value = id; o.textContent = m.name; sel.appendChild(o); });
  });
  const getPath = (o, path) => path.split(".").reduce((v, k) => (v == null ? v : v[k]), o);
  function patchFor(path, value) {
    const keys = path.split("."), out = {};
    let cur = out;
    keys.slice(0, -1).forEach((k) => { cur = cur[k] = {}; });
    cur[keys[keys.length - 1]] = value;
    return out;
  }
  function readInput(el) {
    if (el.type === "checkbox") return el.checked;
    if (el.type === "range" || el.type === "number" || "number" in el.dataset) return Number(el.value);
    return el.value;
  }
  function fillSettings(s) {
    $$("[data-setting]").forEach((el) => {
      if (el === document.activeElement && el.type === "text") return;
      const v = getPath(s, el.dataset.setting);
      if (el.type === "checkbox") el.checked = !!v; else if (v != null) el.value = v;
    });
    $$("[data-out]").forEach((o) => { o.textContent = getPath(s, o.dataset.out); });
  }
  try { fillSettings(await dev.getSettings()); } catch (e) { fail(e); }

  $$("[data-setting]").forEach((el) => {
    const path = el.dataset.setting;
    if (el.type === "range") el.addEventListener("input", () => { const o = $(`[data-out="${path}"]`); if (o) o.textContent = el.value; });
    el.addEventListener("change", async () => {
      if (path === "name" && !el.value.trim()) { el.value = $("#device-name").textContent; return; }
      if (el.type === "number" && (el.value === "" || !el.checkValidity())) { toast("Check this value"); return; }
      try {
        fillSettings(await dev.patchSettings(patchFor(path, readInput(el))));
        refreshState();
        toast("Saved");
      } catch (e) { fail(e); }
    });
  });
  $$("[data-play]").forEach((b) => b.addEventListener("click", () => M.play($(`[data-setting="${b.dataset.play}"]`).value)));

  // ---------- Icons (built-in and drawn) ----------
  let iconNames = [];
  let selectedIcon = "bell";
  async function loadIcons() {
    try { iconNames = await dev.getIcons(); } catch (e) { fail(e); return; }
    const box = $("#n-icons");
    box.textContent = "";
    ["none"].concat(iconNames).forEach((name) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice icon-choice";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(name === selectedIcon));
      b.setAttribute("aria-label", name === "none" ? "No icon" : name);
      if (name === "none") b.textContent = "None";
      else b.appendChild(iconCanvas(dev.iconData(name), 22));
      b.addEventListener("click", () => {
        selectedIcon = name;
        box.querySelectorAll(".choice").forEach((c) => c.setAttribute("aria-checked", String(c === b)));
      });
      box.appendChild(b);
    });
    const sel = $("#c-icon"), keep = sel.value;
    sel.textContent = "";
    ["none"].concat(iconNames).forEach((n) => { const o = document.createElement("option"); o.value = n; o.textContent = n === "none" ? "No icon" : n; sel.appendChild(o); });
    sel.value = keep || "sun";
    const gal = $("#px-gallery");
    gal.textContent = "";
    iconNames.forEach((n) => {
      const fig = document.createElement("figure");
      fig.appendChild(iconCanvas(dev.iconData(n), 40));
      const cap = document.createElement("figcaption");
      cap.textContent = n;
      fig.appendChild(cap);
      gal.appendChild(fig);
    });
  }
  await loadIcons();

  // ---------- Apps ----------
  let apps = [];
  function renderApps() {
    const list = $("#app-list");
    list.textContent = "";
    apps.forEach((a, i) => {
      const li = document.createElement("li");
      const sw = document.createElement("input");
      sw.type = "checkbox"; sw.className = "switch"; sw.checked = a.enabled;
      sw.setAttribute("aria-label", "Show " + a.name);
      sw.addEventListener("change", () => { a.enabled = sw.checked; saveApps(); });
      const name = document.createElement("span");
      name.className = "name" + (a.enabled ? "" : " off");
      name.textContent = a.name;
      const dur = document.createElement("input");
      dur.type = "number"; dur.min = "2"; dur.max = "300"; dur.value = a.duration;
      dur.setAttribute("aria-label", a.name + " duration in seconds");
      dur.addEventListener("change", () => {
        const v = Math.round(Number(dur.value));
        if (!Number.isFinite(v) || v < 2 || v > 300) { dur.value = a.duration; toast("Use 2 to 300 seconds"); return; }
        a.duration = v; saveApps();
      });
      const btn = (text, label, disabled, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "icon-btn"; b.textContent = text; b.disabled = disabled;
        b.setAttribute("aria-label", label);
        b.addEventListener("click", fn);
        return b;
      };
      li.append(
        sw, name, dur,
        btn("↑", "Move " + a.name + " up", i === 0, () => { [apps[i - 1], apps[i]] = [apps[i], apps[i - 1]]; saveApps(); }),
        btn("↓", "Move " + a.name + " down", i === apps.length - 1, () => { [apps[i + 1], apps[i]] = [apps[i], apps[i + 1]]; saveApps(); }),
        btn("▶", "Show " + a.name + " now", !a.enabled, () => dev.showApp(a.id).then(refreshState, fail)),
      );
      list.appendChild(li);
    });
  }
  async function saveApps() {
    try { apps = await dev.putApps(apps); renderApps(); refreshState(); toast("Saved"); } catch (e) { fail(e); }
  }
  try { apps = await dev.getApps(); renderApps(); } catch (e) { fail(e); }

  // ---------- Custom apps ----------
  async function renderCustom() {
    let list = [];
    try { list = await dev.getCustom(); } catch (e) { fail(e); }
    const ul = $("#custom-list");
    ul.textContent = "";
    if (!list.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No custom apps yet. Add one below or send it from another system.";
      li.style.color = "var(--muted)";
      ul.appendChild(li);
    }
    list.forEach((c) => {
      const li = document.createElement("li");
      if (c.icon && c.icon !== "none") li.appendChild(iconCanvas(dev.iconData(c.icon), 20));
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = c.id + ": " + c.text;
      const show = document.createElement("button");
      show.type = "button"; show.className = "icon-btn"; show.textContent = "▶";
      show.setAttribute("aria-label", "Show " + c.id + " now");
      show.addEventListener("click", () => dev.showApp("custom:" + c.id).then(refreshState, fail));
      const del = document.createElement("button");
      del.type = "button"; del.className = "icon-btn"; del.textContent = "✕";
      del.setAttribute("aria-label", "Remove " + c.id);
      del.addEventListener("click", async () => { try { await dev.deleteCustom(c.id); renderCustom(); toast("Removed"); } catch (e) { fail(e); } });
      li.append(name, show, del);
      ul.appendChild(li);
    });
    $("#custom-curl").textContent =
      "curl -X POST http://" + host() + "/api/custom/solar \\\n" +
      "  -H 'Content-Type: application/json' \\\n" +
      "  -d '{\"text\": \"3.2 kW\", \"icon\": \"sun\", \"color\": \"#EF9F27\"}'";
  }
  renderCustom();
  ["#c-id", "#c-text"].forEach((s) => $(s).addEventListener("input", () => { $("#c-error").hidden = true; }));
  $("#custom-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("#c-id").value.trim().toLowerCase(), text = $("#c-text").value.trim();
    const err = !/^[a-z0-9_-]{1,20}$/.test(id) ? "Use 1 to 20 letters, numbers, - or _ for the ID." : !text ? "Enter the text to show." : "";
    if (err) { $("#c-error").textContent = err; $("#c-error").hidden = false; return; }
    try {
      await dev.pushCustom(id, { text, icon: $("#c-icon").value, color: "#E4F1EC" });
      await dev.showApp("custom:" + id);
      $("#c-id").value = ""; $("#c-text").value = "";
      renderCustom(); refreshState(); toast("Added to the rotation");
    } catch (er) { fail(er); }
  });

  // ---------- Timer, Pomodoro, alarm ----------
  [[10, "10 s"], [60, "1 min"], [300, "5 min"], [600, "10 min"], [1500, "25 min"]].forEach(([sec, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn"; b.textContent = label;
    b.addEventListener("click", () => dev.startTimer({ seconds: sec }).then(() => { refreshState(); toast("Timer started"); }, fail));
    $("#timer-presets").appendChild(b);
  });
  $("#t-min").addEventListener("input", () => { $("#t-error").hidden = true; });
  $("#t-start").addEventListener("click", () => {
    const m = Number($("#t-min").value);
    if (!Number.isInteger(m) || m < 1 || m > 180) { $("#t-error").hidden = false; return; }
    dev.startTimer({ seconds: m * 60 }).then(() => { refreshState(); toast("Timer started"); }, fail);
  });
  $("#t-stop").addEventListener("click", () => dev.stopTimer().then(() => { refreshState(); toast("Stopped"); }, fail));
  $("#p-fast-row").hidden = !dev.demo;
  $("#p-start").addEventListener("click", () => {
    const focus = Number($("#p-focus").value), rest = Number($("#p-break").value);
    if (!(focus >= 1 && focus <= 90 && rest >= 1 && rest <= 30)) { toast("Use 1–90 minutes focus and 1–30 minutes break"); return; }
    dev.startPomodoro({ focus, break: rest, fast: dev.demo && $("#p-fast").checked }).then(() => { refreshState(); toast("Pomodoro started"); }, fail);
  });
  $("#alarm-test").addEventListener("click", () => dev.testAlarm().then(() => { refreshState(); toast("Sunrise started. Press any button on the clock to stop it."); }, fail));

  // ---------- Notify ----------
  const colorBox = $("#n-colors");
  let selectedColor = COLOR_CHOICES[0][0];
  COLOR_CHOICES.forEach(([v, label], i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "choice swatch";
    b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(i === 0)); b.setAttribute("aria-label", label);
    b.style.background = v;
    b.addEventListener("click", () => { selectedColor = v; colorBox.querySelectorAll(".choice").forEach((c) => c.setAttribute("aria-checked", String(c === b))); });
    colorBox.appendChild(b);
  });
  $("#n-text").addEventListener("input", () => { $("#n-error").hidden = true; });
  $("#notify-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = $("#n-text").value.trim();
    if (!text) { $("#n-error").hidden = false; $("#n-text").focus(); return; }
    const duration = Math.min(120, Math.max(2, Math.round(Number($("#n-duration").value) || 10)));
    try {
      await dev.notify({ text, icon: selectedIcon, color: selectedColor, duration, sound: $("#n-sound").checked });
      refreshState();
      toast("Sent");
    } catch (err) { fail(err); }
  });

  // ---------- Pixel art editor ----------
  const PALETTE = ["#E4F1EC", "#EF9F27", "#FAC775", "#E24B4A", "#D4537E", "#378ADD", "#5DCAA5", "#1D9E75", "#7F77DD", "#5E5E5E"];
  let pixels = new Array(64).fill(null), brush = PALETTE[1], painting = false;
  const cells = [];
  const canvas = $("#px-canvas");
  for (let i = 0; i < 64; i++) {
    const d = document.createElement("div");
    d.setAttribute("role", "gridcell");
    d.setAttribute("aria-label", "Pixel " + ((i % 8) + 1) + ", " + (Math.floor(i / 8) + 1));
    d.dataset.i = i;
    canvas.appendChild(d);
    cells.push(d);
  }
  const paintCell = (i) => { pixels[i] = brush; cells[i].style.backgroundColor = brush || ""; };
  const repaint = () => cells.forEach((c, i) => { c.style.backgroundColor = pixels[i] || ""; });
  canvas.addEventListener("pointerdown", (e) => { const i = e.target.dataset.i; if (i == null) return; painting = true; paintCell(Number(i)); });
  canvas.addEventListener("pointerover", (e) => { if (painting && e.target.dataset.i != null) paintCell(Number(e.target.dataset.i)); });
  window.addEventListener("pointerup", () => { painting = false; });
  const pal = $("#px-palette");
  PALETTE.concat([null]).forEach((col, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choice" + (col ? "" : " eraser");
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(i === 1));
    b.setAttribute("aria-label", col ? "Colour " + col : "Eraser");
    if (col) b.style.background = col; else b.textContent = "✕";
    b.addEventListener("click", () => { brush = col; pal.querySelectorAll(".choice").forEach((c) => c.setAttribute("aria-checked", String(c === b))); });
    pal.appendChild(b);
  });
  $("#px-clear").addEventListener("click", () => { pixels = new Array(64).fill(null); repaint(); });
  $("#px-load-heart").addEventListener("click", () => { pixels = M.iconPixels("heart").slice(); repaint(); });
  $("#px-name").addEventListener("input", () => { $("#px-error").hidden = true; });
  function validIcon() {
    const name = $("#px-name").value.trim().toLowerCase();
    const err = !pixels.some(Boolean) ? "Draw something first." : !/^[a-z0-9_-]{1,16}$/.test(name) ? "Name it with 1 to 16 letters, numbers, - or _." : "";
    if (err) { $("#px-error").textContent = err; $("#px-error").hidden = false; return null; }
    return name;
  }
  $("#px-save").addEventListener("click", async () => {
    const name = validIcon();
    if (!name) return;
    try { await dev.saveIcon(name, pixels); await loadIcons(); toast("Icon saved"); } catch (e) { fail(e); }
  });
  $("#px-show").addEventListener("click", async () => {
    const name = validIcon();
    if (!name) return;
    try { await dev.saveIcon(name, pixels); await loadIcons(); await dev.notify({ text: name, icon: name, color: "#E4F1EC", duration: 8, sound: false }); refreshState(); } catch (e) { fail(e); }
  });

  // ---------- System ----------
  $("#fw-file").addEventListener("change", () => { $("#fw-error").hidden = true; });
  $("#fw-upload").addEventListener("click", async () => {
    const file = $("#fw-file").files[0];
    if (!file || !file.name.toLowerCase().endsWith(".bin")) { $("#fw-error").hidden = false; return; }
    const bar = $("#fw-progress");
    bar.hidden = false;
    try {
      await dev.update(file, (p) => { bar.firstElementChild.style.width = p + "%"; });
      toast("Update installed. The clock is restarting.");
      if (dev.demo) dev.restart();
    } catch (e) { fail(e); }
    setTimeout(() => { bar.hidden = true; bar.firstElementChild.style.width = "0"; }, 1500);
  });
  $("#restart").addEventListener("click", async () => {
    if (!confirm("Restart the clock now?")) return;
    try { await dev.restart(); toast("Restarting"); } catch (e) { fail(e); }
  });
})();
