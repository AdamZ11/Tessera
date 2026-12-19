(() => {
  const brand = window.TESSERA_BRAND;
  const matrix = document.getElementById("matrix");
  const cells = [];
  for (let i = 0; i < 32 * 8; i++) {
    const led = document.createElement("span");
    matrix.appendChild(led);
    cells.push(led);
  }

  let timers = [];
  const set = (x, y, color) => { cells[y * 32 + x].style.backgroundColor = color; };

  function showStatic() {
    brand.tiles.forEach(([x, y, c]) => set(x, y, c));
    brand.word.forEach(([x, y]) => set(x, y, brand.text));
  }

  function play() {
    timers.forEach(clearTimeout);
    timers = [];
    cells.forEach((c) => { c.style.backgroundColor = ""; });
    const tiles = brand.tiles.slice().sort(() => Math.random() - 0.5);
    tiles.forEach(([x, y, c], i) => timers.push(setTimeout(() => set(x, y, c), 120 + i * 35)));
    const start = 120 + tiles.length * 35 + 250;
    brand.word.forEach(([x, y]) => timers.push(setTimeout(() => set(x, y, brand.text), start + (x - 9) * 40)));
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) showStatic(); else play();
  document.getElementById("device").addEventListener("click", () => (reduceMotion ? showStatic() : play()));

  const status = document.getElementById("status");
  const installer = document.getElementById("installer");

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = "status" + (kind ? " " + kind : "");
  }

  if (!("serial" in navigator)) {
    setStatus("Your browser can't talk to USB devices. Open this page in Chrome or Edge on a desktop computer.", "warn");
  } else {
    fetch("firmware/manifest.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((manifest) => {
        installer.setAttribute("manifest", "firmware/manifest.json");
        installer.hidden = false;
        setStatus("Latest release: " + manifest.version, "ready");
      })
      .catch(() => {
        setStatus("No firmware release yet. The install button appears here once the first build is published.", "warn");
      });
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = document.getElementById(btn.dataset.copy).textContent;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "Copied";
      } catch {
        btn.textContent = "Select and copy";
      }
      setTimeout(() => { btn.textContent = "Copy"; }, 1600);
    });
  });
})();
