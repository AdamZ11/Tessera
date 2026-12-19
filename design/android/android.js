(() => {
  "use strict";
  const M = window.TesseraMatrix;
  const dev = M.createDemoDevice();
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const NAMES = {
    clock: "Clock", date: "Date", weather: "Weather", temperature: "Room temperature", humidity: "Humidity",
    calendar: "Calendar", currency: "EUR/HUF", stats: "GitHub stars", notification: "Notification", timer: "Timer", alarm: "Wake-up alarm",
  };
  dev.onSound((id) => M.play(id));

  // ---------- Navigation ----------
  const TABS = ["home", "apps", "notify", "settings"];
  function go(id) {
    $$(".screen").forEach((s) => { s.hidden = s.id !== "s-" + id; });
    $("#nav").hidden = !TABS.includes(id);
    $$("#nav button").forEach((b) => {
      if (b.dataset.go === id) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (t && !t.disabled) go(t.dataset.go);
  });
  go("home");

  let snackTimer;
  function snack(text) {
    const el = $("#snack");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  // ---------- Status bar clock ----------
  const tickTime = () => { $("#sb-time").textContent = new Date().toTimeString().slice(0, 5); };
  tickTime();
  setInterval(tickTime, 10000);

  // ---------- Home ----------
  const draw = M.mount($("#matrix"));
  setInterval(() => draw(dev.render(), dev.level()), 50);
  $$("[data-press]").forEach((b) => b.addEventListener("click", () => dev.press(b.dataset.press).then(refresh)));

  async function refresh() {
    const s = await dev.getState();
    $("#now").textContent = NAMES[s.app] || "nothing";
    $("#st-temp").textContent = s.sensors.temperature.toFixed(1) + " °C";
    $("#st-hum").textContent = s.sensors.humidity + " %";
    $("#st-bat").textContent = s.battery.percent + " %";
    $("#st-wifi").textContent = s.wifi.rssi >= -60 ? "Strong" : s.wifi.rssi >= -72 ? "Good" : "Weak";
  }
  refresh();
  setInterval(refresh, 2000);
  dev.subscribe(refresh);

  $("#qa-timer").addEventListener("click", () => dev.startTimer({ seconds: 60 }).then(() => snack("Timer started")));
  $("#qa-pomodoro").addEventListener("click", () => dev.startPomodoro({ focus: 25, break: 5, fast: true }).then(() => snack("Pomodoro at demo speed: minutes run as seconds")));
  $("#qa-sunrise").addEventListener("click", () => dev.testAlarm().then(() => snack("Sunrise started")));
  $("#qa-stop").addEventListener("click", () => dev.press("middle").then(() => dev.stopTimer()).then(() => snack("Stopped")));

  $("#h-bright").addEventListener("change", (e) => {
    dev.patchSettings({ brightness: Number(e.target.value), autoBrightness: false }).then(() => { $("#h-auto").checked = false; });
  });
  $("#h-auto").addEventListener("change", (e) => dev.patchSettings({ autoBrightness: e.target.checked }));

  // ---------- Apps ----------
  let apps = [];
  function renderApps() {
    const list = $("#app-list");
    list.textContent = "";
    apps.forEach((a) => {
      const row = document.createElement("div");
      row.className = "list-row";
      const text = document.createElement("button");
      text.type = "button";
      text.className = "lr-text";
      text.style.cssText = "background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0";
      text.innerHTML = "<span></span><small></small>";
      text.firstChild.textContent = a.name;
      text.lastChild.textContent = a.enabled ? a.duration + " s in rotation" : "Skipped";
      text.addEventListener("click", () => {
        if (!a.enabled) { snack("Switch " + a.name + " on first"); return; }
        dev.showApp(a.id).then(() => { refresh(); snack("Showing " + a.name); go("home"); });
      });
      const sw = document.createElement("input");
      sw.type = "checkbox";
      sw.className = "m-switch";
      sw.checked = a.enabled;
      sw.setAttribute("aria-label", "Show " + a.name);
      sw.addEventListener("change", async () => { a.enabled = sw.checked; apps = await dev.putApps(apps); renderApps(); });
      row.append(text, sw);
      list.appendChild(row);
    });
  }
  dev.getApps().then((l) => { apps = l; renderApps(); });

  // ---------- Notify ----------
  let icon = "bell";
  [["bell", "Bell"], ["heart", "Heart"], ["mail", "Mail"], ["home", "Home"], ["none", "No icon"]].forEach(([v, label]) => {
    const c = document.createElement("button");
    c.type = "button";
    c.className = "chip";
    c.setAttribute("role", "radio");
    c.setAttribute("aria-checked", String(v === icon));
    c.textContent = label;
    c.addEventListener("click", () => {
      icon = v;
      $$("#n-icons .chip").forEach((x) => x.setAttribute("aria-checked", String(x === c)));
    });
    $("#n-icons").appendChild(c);
  });
  $("#n-text").addEventListener("input", () => { $("#n-error").hidden = true; });
  $("#n-send").addEventListener("click", async () => {
    const text = $("#n-text").value.trim();
    if (!text) { $("#n-error").hidden = false; $("#n-text").focus(); return; }
    await dev.notify({ text, icon, color: "#EF9F27", duration: 10 });
    snack("Sent to Living room");
    go("home");
  });

  const FORWARD = [["Messages", true], ["Phone calls", true], ["Calendar", true], ["Mail", false]];
  FORWARD.forEach(([name, on]) => {
    const row = document.createElement("label");
    row.className = "list-row";
    row.innerHTML = '<span class="lr-text"><span></span></span><input type="checkbox" class="m-switch">';
    row.querySelector(".lr-text span").textContent = name;
    const sw = row.querySelector("input");
    sw.checked = on;
    sw.setAttribute("aria-label", "Forward " + name);
    $("#fwd-list").appendChild(row);
  });
  $("#fwd-all").addEventListener("change", (e) => {
    $("#fwd-list").hidden = !e.target.checked;
    $("#fwd-sim").hidden = !e.target.checked;
  });
  $("#fwd-sim").addEventListener("click", async () => {
    await dev.notify({ text: "Üzenet: Hazaérsz vacsorára?", icon: "message", color: "#378ADD", duration: 12 });
    snack("Forwarded from Messages");
    go("home");
  });

  // ---------- Settings ----------
  $("#set-alarm").addEventListener("change", (e) => {
    dev.patchSettings({ alarm: { enabled: e.target.checked } });
    snack(e.target.checked ? "Alarm set for 07:00" : "Alarm off");
  });
  $("#set-night").addEventListener("change", (e) => dev.patchSettings({ night: { enabled: e.target.checked } }));
  $("#set-24h").addEventListener("change", (e) => dev.patchSettings({ timeFormat: e.target.checked ? "24h" : "12h" }));
  $("#set-sound").addEventListener("change", (e) => dev.patchSettings({ sound: e.target.checked }));
  $("#fw-check").addEventListener("click", () => {
    $("#fw-status").textContent = "Checking…";
    setTimeout(() => { $("#fw-status").textContent = "Up to date"; snack("You have the latest version"); }, 900);
  });

  // ---------- Setup ----------
  let chosen = null;
  [["Home", -52], ["Home-5G", -60], ["Neighbour", -81]].forEach(([ssid, rssi]) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "list-row tap";
    row.setAttribute("role", "radio");
    row.setAttribute("aria-checked", "false");
    row.innerHTML = '<span class="lr-text"><span></span><small></small></span>';
    row.querySelector(".lr-text span").textContent = ssid;
    row.querySelector("small").textContent = rssi >= -60 ? "Strong signal" : "Weak signal";
    row.addEventListener("click", () => {
      chosen = ssid;
      $("#wifi-error").hidden = true;
      $$("#wifi-list .list-row").forEach((r) => r.setAttribute("aria-checked", String(r === row)));
    });
    $("#wifi-list").appendChild(row);
  });
  $("#wifi-connect").addEventListener("click", () => {
    if (!chosen) { $("#wifi-error").hidden = false; return; }
    snack("Tessera-4F2A joined " + chosen);
    dev.restart();
    go("home");
  });
})();
