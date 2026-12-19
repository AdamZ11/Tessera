// Tessera matrix renderer, sounds and demo device.
// Shared by the on-clock web UI and the Android app mockup.
(function (g) {
  "use strict";

  const W = 32, H = 8;

  const COLORS = {
    teal: "#1D9E75", blue: "#378ADD", light: "#5DCAA5", amber: "#EF9F27", yellow: "#FAC775",
    text: "#9FE1CB", white: "#E4F1EC", red: "#E24B4A", dim: "#12382D",
  };

  // ---------- Font: 3x5 glyphs, Hungarian accents drawn in the two rows above ----------

  const FONT = {
    "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"],
    "2": ["111", "001", "111", "100", "111"], "3": ["111", "001", "111", "001", "111"],
    "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
    "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "001", "001", "001"],
    "8": ["111", "101", "111", "101", "111"], "9": ["111", "101", "111", "001", "111"],
    A: ["010", "101", "111", "101", "101"], B: ["110", "101", "110", "101", "110"],
    C: ["011", "100", "100", "100", "011"], D: ["110", "101", "101", "101", "110"],
    E: ["111", "100", "110", "100", "111"], F: ["111", "100", "110", "100", "100"],
    G: ["011", "100", "101", "101", "011"], H: ["101", "101", "111", "101", "101"],
    I: ["111", "010", "010", "010", "111"], J: ["001", "001", "001", "101", "010"],
    K: ["101", "101", "110", "101", "101"], L: ["100", "100", "100", "100", "111"],
    M: ["101", "111", "111", "101", "101"], N: ["110", "101", "101", "101", "101"],
    O: ["010", "101", "101", "101", "010"], P: ["110", "101", "110", "100", "100"],
    Q: ["010", "101", "101", "110", "011"], R: ["110", "101", "110", "101", "101"],
    S: ["011", "100", "010", "001", "110"], T: ["111", "010", "010", "010", "010"],
    U: ["101", "101", "101", "101", "111"], V: ["101", "101", "101", "101", "010"],
    W: ["101", "101", "111", "111", "101"], X: ["101", "101", "010", "101", "101"],
    Y: ["101", "101", "010", "010", "010"], Z: ["111", "001", "010", "100", "111"],
    ":": ["0", "1", "0", "1", "0"], ".": ["0", "0", "0", "0", "1"],
    "!": ["1", "1", "1", "0", "1"], "?": ["111", "001", "010", "000", "010"],
    "-": ["000", "000", "111", "000", "000"], "+": ["000", "010", "111", "010", "000"],
    "%": ["101", "001", "010", "100", "101"], "°": ["11", "11", "00", "00", "00"],
    "'": ["1", "1", "0", "0", "0"], ",": ["0", "0", "0", "1", "1"],
    "/": ["001", "001", "010", "100", "100"], " ": ["00", "00", "00", "00", "00"],
  };

  const ACCENTED = {
    "Á": ["A", "acute"], "É": ["E", "acute"], "Í": ["I", "acute"], "Ó": ["O", "acute"], "Ú": ["U", "acute"],
    "Ö": ["O", "umlaut"], "Ü": ["U", "umlaut"], "Ő": ["O", "double"], "Ű": ["U", "double"],
  };
  const ACCENT_ROWS = { acute: ["001", "010"], umlaut: ["000", "101"], double: ["101", "101"] };

  function tokens(s) {
    const out = [];
    for (const raw of String(s).toLocaleUpperCase("hu-HU")) {
      if (ACCENTED[raw]) {
        const [base, accent] = ACCENTED[raw];
        out.push({ rows: FONT[base], accent: ACCENT_ROWS[accent] });
        continue;
      }
      const plain = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      for (const ch of plain) out.push({ rows: FONT[ch] || FONT["?"], accent: null });
    }
    return out;
  }

  function textWidth(s) {
    const t = tokens(s);
    return t.length ? t.reduce((w, k) => w + k.rows[0].length + 1, 0) - 1 : 0;
  }

  const hasAccent = (s) => tokens(s).some((t) => t.accent);

  // ---------- Icons: 8x8 string art, or 64 colours for icons drawn in the editor ----------

  const ICON_COLORS = {
    a: COLORS.amber, y: COLORS.yellow, w: COLORS.white, r: COLORS.red,
    b: COLORS.blue, l: COLORS.light, t: COLORS.teal,
  };
  const ICONS = {
    bell: ["...a....", "..aaa...", ".aaaaa..", ".aaaaa..", ".aaaaa..", "aaaaaaa.", "...a....", "........"],
    heart: ["........", ".rr.rr..", "rrrrrrr.", "rrrrrrr.", ".rrrrr..", "..rrr...", "...r....", "........"],
    mail: ["........", "llllllll", "ll....ll", "l.l..l.l", "l..ll..l", "l......l", "llllllll", "........"],
    home: ["...t....", "..ttt...", ".ttttt..", "ttttttt.", ".t...t..", ".t.a.t..", ".t.a.t..", "........"],
    message: ["........", ".bbbbbb.", "bbbbbbbb", "bbwbbwbb", "bbbbbbbb", ".bbbbbb.", "..b.....", ".b......"],
    temperature: ["...w....", "..w.w...", "..w.w...", "..wrw...", "..wrw...", ".wrrrw..", ".wrrrw..", "..www..."],
    humidity: ["...b....", "...b....", "..bbb...", "..bbb...", ".bbbbb..", ".bblbb..", "..bbb...", "........"],
    sun: ["...aa...", ".a....a.", "..aaaa..", "a.aaaa.a", "a.aaaa.a", "..aaaa..", ".a....a.", "...aa..."],
    cloud: ["........", "...ww...", "..wwww..", ".wwwwwww", "wwwwwwww", ".wwwwww.", "........", "........"],
    rain: ["...ww...", "..wwww..", ".wwwwwww", "wwwwwwww", ".wwwwww.", ".b..b...", "...b..b.", ".b..b..."],
    snow: ["...ww...", "..wwww..", ".wwwwwww", "wwwwwwww", ".wwwwww.", ".l..l...", "...l..l.", ".l..l..."],
    calendar: [".w...w..", "rrrrrrr.", "rrrrrrr.", "wwwwwww.", "wwwwwww.", "wwwtwww.", "wwwwwww.", "........"],
    chart: ["........", "......ll", "......ll", "...bb.ll", "...bb.ll", "tt.bb.ll", "tt.bb.ll", "wwwwwwww"],
    star: ["...aa...", "...aa...", "aaaaaaaa", ".aaaaaa.", "..aaaa..", ".aaaaaa.", ".aa..aa.", "a......a"],
    hourglass: ["wwwwwww.", ".waaaw..", "..waw...", "...w....", "..w.w...", ".w.a.w..", ".waaaw..", "wwwwwww."],
    tomato: ["...t....", "..ttt...", ".rrrrr..", "rrrrrrr.", "rrrrrrr.", "rrrrrrr.", ".rrrrr..", "........"],
    alarm: ["a.....a.", ".wwwww..", "w..w..w.", "w..w..w.", "w..ww.w.", "w.....w.", ".wwwww..", "w.....w."],
  };
  const BUILTIN_ICON_NAMES = ["bell", "heart", "mail", "home", "message", "sun", "star", "calendar"];

  function iconPixels(icon) {
    if (!icon) return null;
    if (Array.isArray(icon) && icon.length === 64) return icon;
    const art = typeof icon === "string" ? ICONS[icon] : icon;
    if (!Array.isArray(art)) return null;
    const out = [];
    art.forEach((row) => { for (let x = 0; x < 8; x++) out.push(ICON_COLORS[row[x]] || null); });
    return out;
  }

  // ---------- Drawing ----------

  function blank() { return new Array(W * H).fill(null); }

  function set(frame, x, y, color, clip) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    if (clip && (x < clip[0] || x > clip[1])) return;
    frame[y * W + x] = color;
  }

  function drawRows(frame, rows, x, y, color, clip) {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) if (row[dx] === "1") set(frame, x + dx, y + dy, color, clip);
    });
  }

  function drawText(frame, s, x, y, color, clip) {
    for (const t of tokens(s)) {
      drawRows(frame, t.rows, x, y, color, clip);
      if (t.accent) drawRows(frame, t.accent, x, y - 2, color, clip);
      x += t.rows[0].length + 1;
    }
    return x;
  }

  function drawIcon(frame, icon, x, y) {
    const px = iconPixels(icon);
    if (!px) return false;
    px.forEach((c, i) => { if (c) set(frame, x + (i % 8), y + Math.floor(i / 8), c); });
    return true;
  }

  // Centre text in [left, 31], or scroll it when it doesn't fit.
  function placeText(frame, text, left, color, since) {
    const y = hasAccent(text) ? 2 : 1;
    const w = textWidth(text), space = W - left;
    let x = left + Math.floor((space - w) / 2);
    if (w > space) {
      const period = w + space;
      const offset = Math.floor((Date.now() - since) / 70) % period;
      x = left + space - offset;
    }
    drawText(frame, text, x, y, color, [left, W - 1]);
  }

  function weekBar(frame, now) {
    const today = (now.getDay() + 6) % 7;
    for (let d = 0; d < 7; d++) for (let i = 0; i < 3; i++) set(frame, 2 + d * 4 + i, 7, d === today ? COLORS.amber : COLORS.dim);
  }

  function progressBar(frame, fraction, color) {
    const n = Math.round(fraction * W);
    for (let x = 0; x < W; x++) set(frame, x, 7, x < n ? color : COLORS.dim);
  }

  function sunriseFrame(p) {
    const f = blank();
    const stops = [[60, 8, 0], [180, 40, 10], [239, 120, 30], [250, 199, 117], [255, 236, 200]];
    for (let y = 0; y < H; y++) {
      const level = Math.max(0, Math.min(1, p * 1.6 - (H - 1 - y) / 12));
      const pos = level * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(pos)), k = pos - i;
      const c = stops[i].map((v, j) => Math.round((v + (stops[i + 1][j] - v) * k) * level));
      for (let x = 0; x < W; x++) if (c.some((v) => v > 4)) set(f, x, y, `rgb(${c[0]},${c[1]},${c[2]})`);
    }
    return f;
  }

  function mount(el) {
    el.classList.add("tm-matrix");
    const cells = [];
    for (let i = 0; i < W * H; i++) {
      const d = document.createElement("span");
      el.appendChild(d);
      cells.push(d);
    }
    return function update(frame, brightness) {
      el.style.setProperty("--tm-level", String(0.35 + 0.65 * ((brightness ?? 100) / 100)));
      for (let i = 0; i < cells.length; i++) cells[i].style.backgroundColor = frame[i] || "";
    };
  }

  // ---------- Buzzer melodies, played in the browser with a square wave ----------

  const MELODIES = {
    none: { name: "Silent", notes: [] },
    chime: { name: "Chime", notes: [["E6", 120], ["C6", 220]] },
    ping: { name: "Ping", notes: [["A6", 80], [null, 70], ["A6", 80]] },
    tessera: { name: "Tessera", notes: [["C5", 110], ["E5", 110], ["G5", 110], ["C6", 260]] },
    rise: { name: "Sunrise", notes: [["C5", 160], ["D5", 160], ["E5", 160], ["G5", 160], ["C6", 320], [null, 160], ["G5", 160], ["C6", 420]] },
    alarm: { name: "Alarm", notes: [["A5", 120], [null, 80], ["A5", 120], [null, 80], ["A5", 120], [null, 380], ["A5", 120], [null, 80], ["A5", 120], [null, 80], ["A5", 120]] },
  };

  function noteFreq(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12;
    return 440 * Math.pow(2, semis / 12);
  }

  let audio;
  function play(id) {
    const mel = MELODIES[id];
    if (!mel || !mel.notes.length) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      let t = audio.currentTime + 0.02;
      mel.notes.forEach(([note, ms]) => {
        const d = ms / 1000;
        if (note) {
          const osc = audio.createOscillator(), gain = audio.createGain();
          osc.type = "square";
          osc.frequency.value = noteFreq(note);
          gain.gain.setValueAtTime(0.05, t);
          gain.gain.setValueAtTime(0.05, t + d * 0.85);
          gain.gain.linearRampToValueAtTime(0, t + d);
          osc.connect(gain).connect(audio.destination);
          osc.start(t);
          osc.stop(t + d);
        }
        t += d;
      });
    } catch (_) { /* no audio available */ }
  }

  // ---------- Demo device: same shape as the real API, all in memory ----------

  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  function merge(a, b) {
    const o = { ...a };
    Object.keys(b || {}).forEach((k) => { o[k] = isObj(a[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k]; });
    return o;
  }
  const hm = (d) => d.toTimeString().slice(0, 5);
  const mmss = (ms) => { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };

  function weatherIcon(code) {
    if (code <= 1) return "sun";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rain";
    return "cloud";
  }

  async function getJson(url, ms) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } finally { clearTimeout(t); }
  }

  function createDemoDevice() {
    const started = Date.now();
    let settings = {
      name: "Tessera", brightness: 60, autoBrightness: true,
      night: { enabled: true, from: "22:00", to: "07:00", brightness: 8 },
      timeFormat: "24h", timezone: "Europe/Budapest", ntpServer: "pool.ntp.org",
      sound: true,
      sounds: { notification: "chime", timer: "ping", alarm: "rise" },
      alarm: { enabled: false, time: "07:00", sunrise: 15, days: "every day" },
      weather: { location: "Budapest", latitude: 47.5, longitude: 19.04 },
      calendar: { url: "" },
      currency: { base: "EUR", quote: "HUF" },
      mqtt: { enabled: false, host: "homeassistant.local", port: 1883, user: "", discovery: true, topic: "tessera" },
    };
    let apps = [
      { id: "clock", name: "Clock", enabled: true, duration: 8 },
      { id: "date", name: "Date", enabled: true, duration: 4 },
      { id: "weather", name: "Weather", enabled: true, duration: 5 },
      { id: "temperature", name: "Room temperature", enabled: true, duration: 4 },
      { id: "humidity", name: "Humidity", enabled: false, duration: 4 },
      { id: "calendar", name: "Calendar", enabled: true, duration: 6 },
      { id: "currency", name: "EUR/HUF", enabled: true, duration: 4 },
      { id: "stats", name: "GitHub stars", enabled: false, duration: 4 },
    ];
    let custom = [];
    const customIcons = {};
    let current = 0, appStarted = Date.now();
    let notice = null, timer = null, sunrise = null, lastAlarmDay = null;
    const sensors = { temperature: 21.4, humidity: 48, lux: 120 };
    const weather = { temperature: 3, code: 3, source: "demo values" };
    const rate = { value: 392.4, source: "demo value" };
    const t0 = new Date();
    t0.setMinutes(t0.getMinutes() + 40, 0, 0);
    const events = [{ title: "Team meeting", start: t0.getTime() }];
    const listeners = new Set(), soundListeners = new Set();
    const emit = () => listeners.forEach((fn) => fn());
    const sound = (kind) => {
      const id = settings.sounds[kind];
      if (settings.sound && id && id !== "none") soundListeners.forEach((fn) => fn(id));
    };

    getJson(`https://api.open-meteo.com/v1/forecast?latitude=${settings.weather.latitude}&longitude=${settings.weather.longitude}&current=temperature_2m,weather_code`, 4000)
      .then((d) => { weather.temperature = Math.round(d.current.temperature_2m); weather.code = d.current.weather_code; weather.source = "Open-Meteo, Budapest"; emit(); })
      .catch(() => {});
    getJson("https://api.frankfurter.dev/v1/latest?base=EUR&symbols=HUF", 4000)
      .then((d) => { rate.value = d.rates.HUF; rate.source = "Frankfurter (ECB)"; emit(); })
      .catch(() => {});

    function rotation() {
      return apps.filter((a) => a.enabled).concat(custom.map((c) => ({ id: "custom:" + c.id, name: c.id, duration: c.duration || 6, custom: c })));
    }
    function currentApp() {
      const list = rotation();
      if (!list.length) return null;
      if (current >= list.length) current = 0;
      return list[current];
    }
    function advance(step) {
      const list = rotation();
      if (!list.length) return;
      current = (current + step + list.length) % list.length;
      appStarted = Date.now();
      emit();
    }
    function show(text, icon, color, seconds, kind) {
      notice = { text, icon, color, start: Date.now(), until: Date.now() + seconds * 1000 };
      if (kind) sound(kind);
      emit();
    }

    function startPhase(phase) {
      const unit = timer.fast ? 1000 : 60000;
      const minutes = phase === "focus" ? timer.focus : timer.break;
      timer.phase = phase;
      timer.total = minutes * unit;
      timer.end = Date.now() + timer.total;
    }

    function tick() {
      const now = Date.now(), d = new Date();
      if (sunrise && now - sunrise.start > sunrise.length) {
        sunrise = null;
        show("Jó reggelt!", "alarm", COLORS.amber, 20, "alarm");
      }
      if (settings.alarm.enabled && hm(d) === settings.alarm.time && lastAlarmDay !== d.toDateString()) {
        lastAlarmDay = d.toDateString();
        sunrise = { start: now, length: 12000 };
        emit();
      }
      if (timer && now >= timer.end) {
        if (timer.mode === "pomodoro") {
          const next = timer.phase === "focus" ? "break" : "focus";
          startPhase(next);
          // The phase keeps counting under the message, so keep it short.
          show(next === "break" ? "Szünet!" : "Fókusz!", "tomato", next === "break" ? COLORS.blue : COLORS.red, timer.fast ? 1.5 : 5, "timer");
        } else {
          timer = null;
          show("Lejárt az idő!", "hourglass", COLORS.amber, 10, "timer");
        }
      }
      if (notice && now > notice.until) { notice = null; emit(); }
      const app = currentApp();
      if (!notice && !timer && !sunrise && app && now - appStarted > app.duration * 1000) advance(1);
      sensors.temperature = Math.round((21.4 + Math.sin(now / 60000) * 0.3) * 10) / 10;
    }

    function render() {
      tick();
      const now = new Date();
      if (sunrise) return sunriseFrame((Date.now() - sunrise.start) / sunrise.length);
      const f = blank();
      if (notice) {
        const left = notice.icon && notice.icon !== "none" && drawIcon(f, customIcons[notice.icon] || notice.icon, 0, 0) ? 9 : 0;
        placeText(f, notice.text, left, notice.color || COLORS.amber, notice.start);
        return f;
      }
      if (timer) {
        const remaining = Math.max(0, timer.end - Date.now());
        const focus = timer.mode !== "pomodoro" || timer.phase === "focus";
        drawIcon(f, timer.mode === "pomodoro" ? "tomato" : "hourglass", 0, 0);
        const text = mmss(remaining);
        drawText(f, text, 9 + Math.floor((23 - textWidth(text)) / 2), 1, COLORS.white);
        progressBar(f, 1 - remaining / timer.total, focus ? (timer.mode === "pomodoro" ? COLORS.red : COLORS.amber) : COLORS.blue);
        return f;
      }
      const app = currentApp();
      if (!app) { drawText(f, "NO APPS", 3, 1, COLORS.text); return f; }
      const iconText = (icon, text, color) => {
        drawIcon(f, icon, 0, 0);
        placeText(f, text, 9, color || COLORS.white, appStarted);
      };
      if (app.custom) {
        const c = app.custom;
        const left = c.icon && c.icon !== "none" && drawIcon(f, customIcons[c.icon] || c.icon, 0, 0) ? 9 : 0;
        placeText(f, c.text, left, c.color || COLORS.white, appStarted);
      } else if (app.id === "clock") {
        let h = now.getHours();
        if (settings.timeFormat === "12h") h = h % 12 || 12;
        const hh = String(h).padStart(2, "0"), mm = String(now.getMinutes()).padStart(2, "0");
        const x = Math.floor((W - textWidth(hh + ":" + mm)) / 2);
        const cx = drawText(f, hh, x, 1, COLORS.white);
        if (now.getMilliseconds() < 500) drawText(f, ":", cx, 1, COLORS.amber);
        drawText(f, mm, cx + 2, 1, COLORS.white);
        weekBar(f, now);
      } else if (app.id === "date") {
        const text = MONTHS[now.getMonth()] + " " + now.getDate();
        drawText(f, text, Math.floor((W - textWidth(text)) / 2), 1, COLORS.text);
        weekBar(f, now);
      } else if (app.id === "weather") {
        iconText(weatherIcon(weather.code), weather.temperature + "°");
      } else if (app.id === "temperature") {
        iconText("temperature", sensors.temperature.toFixed(1) + "°");
      } else if (app.id === "humidity") {
        iconText("humidity", sensors.humidity + "%");
      } else if (app.id === "calendar") {
        const next = events.find((e) => e.start > Date.now());
        if (!next) iconText("calendar", "Nincs esemény", COLORS.text);
        else {
          const mins = Math.round((next.start - Date.now()) / 60000);
          iconText("calendar", next.title + (mins < 60 ? " " + mins + " perc múlva" : " " + hm(new Date(next.start))), COLORS.text);
        }
      } else if (app.id === "currency") {
        iconText("chart", rate.value.toFixed(1));
      } else if (app.id === "stats") {
        iconText("star", "128");
      }
      return f;
    }

    function level() {
      if (sunrise) return 25 + 75 * Math.min(1, (Date.now() - sunrise.start) / sunrise.length);
      const day = settings.autoBrightness ? 70 : settings.brightness;
      if (!settings.night.enabled) return day;
      const t = hm(new Date()), { from, to } = settings.night;
      const night = from > to ? t >= from || t < to : t >= from && t < to;
      return night ? settings.night.brightness : day;
    }

    function timerState() {
      if (!timer) return null;
      return { mode: timer.mode, phase: timer.phase || null, remaining: Math.max(0, Math.round((timer.end - Date.now()) / 1000)), total: Math.round(timer.total / 1000) };
    }

    const wait = (v) => new Promise((r) => setTimeout(() => r(clone(v)), 80));

    return {
      demo: true,
      render,
      level,
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      onSound(fn) { soundListeners.add(fn); return () => soundListeners.delete(fn); },
      getState() {
        const app = currentApp();
        const next = events.find((e) => e.start > Date.now());
        return wait({
          name: settings.name, version: "0.1.0-demo",
          app: sunrise ? "alarm" : notice ? "notification" : timer ? "timer" : app ? app.id : null,
          time: new Date().toISOString(), sensors,
          battery: { percent: 87, charging: false },
          wifi: { ssid: "Home", rssi: -58, ip: "192.168.1.42" },
          system: { uptime: Math.floor((Date.now() - started) / 1000) + 86400, freeHeap: 154000 },
          timer: timerState(),
          weather: { ...weather, icon: weatherIcon(weather.code) },
          currency: { pair: "EUR/HUF", ...rate },
          nextEvent: next ? { title: next.title, start: new Date(next.start).toISOString() } : null,
          mqtt: { connected: false },
        });
      },
      getSettings() { return wait(settings); },
      patchSettings(patch) { settings = merge(settings, patch); emit(); return wait(settings); },
      getApps() { return wait(apps); },
      putApps(list) { apps = clone(list); current = 0; appStarted = Date.now(); emit(); return wait(apps); },
      showApp(id) {
        const i = rotation().findIndex((a) => a.id === id);
        if (i >= 0) { current = i; appStarted = Date.now(); notice = null; emit(); }
        return wait({ ok: true });
      },
      notify(msg) {
        show(msg.text, msg.icon || "none", msg.color || COLORS.amber, Number(msg.duration) || 10, msg.sound === false ? null : "notification");
        return wait({ ok: true });
      },
      press(button) {
        if (sunrise || notice) { sunrise = null; notice = null; emit(); }
        else if (timer && button === "middle") { timer = null; emit(); }
        else if (button === "left") advance(-1);
        else if (button === "right") advance(1);
        return wait({ ok: true });
      },
      startTimer({ seconds }) {
        timer = { mode: "timer", total: seconds * 1000, end: Date.now() + seconds * 1000 };
        notice = null; emit();
        return wait(timerState());
      },
      startPomodoro({ focus = 25, break: rest = 5, fast = false } = {}) {
        timer = { mode: "pomodoro", focus, break: rest, fast };
        startPhase("focus");
        notice = null; emit();
        return wait(timerState());
      },
      stopTimer() { timer = null; emit(); return wait({ ok: true }); },
      testAlarm() { notice = null; sunrise = { start: Date.now(), length: 12000 }; emit(); return wait({ ok: true }); },
      getCustom() { return wait(custom); },
      pushCustom(id, app) {
        const entry = { id, text: app.text, icon: app.icon || "none", color: app.color || COLORS.white, duration: Number(app.duration) || 6 };
        custom = custom.filter((c) => c.id !== id).concat(entry);
        emit();
        return wait(entry);
      },
      deleteCustom(id) { custom = custom.filter((c) => c.id !== id); current = 0; emit(); return wait({ ok: true }); },
      getIcons() { return wait(BUILTIN_ICON_NAMES.concat(Object.keys(customIcons))); },
      iconData(name) { return iconPixels(customIcons[name] || name); },
      saveIcon(name, pixels) { customIcons[name] = pixels.slice(0, 64); emit(); return wait({ ok: true }); },
      restart() {
        current = 0; appStarted = Date.now(); timer = null; sunrise = null;
        show("TESSERA", "none", COLORS.text, 2.5, null);
        return wait({ ok: true });
      },
      update(file, onProgress) {
        return new Promise((resolve) => {
          let p = 0;
          const t = setInterval(() => {
            p = Math.min(100, p + 7);
            if (onProgress) onProgress(p);
            if (p >= 100) { clearInterval(t); resolve({ ok: true }); }
          }, 120);
        });
      },
    };
  }

  // ---------- Real device client: the endpoints from docs/api.md ----------

  function createHttpDevice(base) {
    const json = (method, path, body) =>
      fetch(base + path, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status + " " + r.statusText))));
    let latest = blank();
    const iconCache = {};
    const listeners = new Set();
    try {
      const ws = new WebSocket(base.replace(/^http/, "ws") + "/ws");
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "frame") {
          const bytes = Uint8Array.from(atob(msg.data), (c) => c.charCodeAt(0));
          const f = blank();
          for (let i = 0; i < W * H; i++) {
            const r = bytes[i * 3], gg = bytes[i * 3 + 1], b = bytes[i * 3 + 2];
            f[i] = r || gg || b ? `rgb(${r},${gg},${b})` : null;
          }
          latest = f;
        } else if (msg.type === "state") listeners.forEach((fn) => fn());
      };
    } catch (_) { /* live mirror unavailable */ }
    const enc = encodeURIComponent;
    return {
      demo: false,
      render: () => latest,
      level: () => 100,
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      onSound() { return () => {}; },
      getState: () => json("GET", "/api/state"),
      getSettings: () => json("GET", "/api/settings"),
      patchSettings: (p) => json("PATCH", "/api/settings", p),
      getApps: () => json("GET", "/api/apps"),
      putApps: (l) => json("PUT", "/api/apps", l),
      showApp: (id) => json("POST", "/api/apps/" + enc(id) + "/show"),
      notify: (m) => json("POST", "/api/notify", m),
      press: (b) => json("POST", "/api/button", { button: b }),
      startTimer: (o) => json("POST", "/api/timer", { mode: "timer", seconds: o.seconds }),
      startPomodoro: (o) => json("POST", "/api/timer", { mode: "pomodoro", focus: o.focus, break: o.break }),
      stopTimer: () => json("DELETE", "/api/timer"),
      testAlarm: () => json("POST", "/api/alarm/test"),
      getCustom: () => json("GET", "/api/custom"),
      pushCustom: (id, app) => json("POST", "/api/custom/" + enc(id), app),
      deleteCustom: (id) => json("DELETE", "/api/custom/" + enc(id)),
      getIcons: () => json("GET", "/api/icons"),
      iconData: (name) => iconCache[name] || iconPixels(name),
      saveIcon: (name, pixels) => { iconCache[name] = pixels; return json("PUT", "/api/icons/" + enc(name), { pixels }); },
      restart: () => json("POST", "/api/restart"),
      update(file, onProgress) {
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          const form = new FormData();
          form.append("firmware", file);
          xhr.upload.onprogress = (e) => e.lengthComputable && onProgress && onProgress(Math.round((e.loaded / e.total) * 100));
          xhr.onload = () => (xhr.status < 300 ? resolve({ ok: true }) : reject(new Error(xhr.statusText)));
          xhr.onerror = () => reject(new Error("Upload failed"));
          xhr.open("POST", base + "/api/update");
          xhr.send(form);
        });
      },
    };
  }

  // Use the real clock when the page is served by it, otherwise the demo.
  async function connect(base = "") {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 1500);
      const r = await fetch(base + "/api/state", { signal: ctl.signal });
      clearTimeout(t);
      if (r.ok && (r.headers.get("content-type") || "").includes("json")) return createHttpDevice(base);
    } catch (_) { /* fall through to demo */ }
    return createDemoDevice();
  }

  g.TesseraMatrix = {
    W, H, COLORS, ICONS, MELODIES,
    mount, blank, drawText, drawIcon, textWidth, iconPixels, play,
    connect, createDemoDevice,
  };
})(window);
