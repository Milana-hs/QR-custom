/* ============================================================
   QR Studio — custom QR code creator
   Uses the qr-code-styling library (loaded in index.html).
   Everything runs client-side; nothing is uploaded.
   ============================================================ */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // ---- State -------------------------------------------------
  const state = {
    logo: "",           // data URL of uploaded logo
    dotsFillMode: "single",
  };

  // ---- Content type field templates --------------------------
  const contentFields = {
    url:   `<label class="field"><span>URL</span><input type="url" id="v_url" placeholder="https://example.com" value="https://example.com" /></label>`,
    text:  `<label class="field"><span>Text</span><textarea id="v_text" placeholder="Any text…">Hello!</textarea></label>`,
    email: `<label class="field"><span>Email address</span><input type="email" id="v_email" placeholder="you@example.com" /></label>
            <label class="field"><span>Subject</span><input type="text" id="v_subject" placeholder="Optional" /></label>
            <label class="field"><span>Body</span><textarea id="v_body" placeholder="Optional"></textarea></label>`,
    tel:   `<label class="field"><span>Phone number</span><input type="tel" id="v_tel" placeholder="+1 555 123 4567" /></label>`,
    sms:   `<label class="field"><span>Phone number</span><input type="tel" id="v_smsnum" placeholder="+1 555 123 4567" /></label>
            <label class="field"><span>Message</span><textarea id="v_smsbody" placeholder="Optional"></textarea></label>`,
    wifi:  `<label class="field"><span>Network name (SSID)</span><input type="text" id="v_ssid" placeholder="MyWiFi" /></label>
            <label class="field"><span>Password</span><input type="password" id="v_wifipass" placeholder="Password" /></label>
            <label class="field"><span>Encryption</span><select id="v_wifienc"><option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">None</option></select></label>`,
  };

  function esc(s) { return String(s || ""); }

  // Build the data string from the current content type + fields
  function buildData() {
    const type = $("contentType").value;
    const g = (id) => { const el = $(id); return el ? el.value.trim() : ""; };
    switch (type) {
      case "url":   return g("v_url") || " ";
      case "text":  return g("v_text") || " ";
      case "email": {
        const to = g("v_email"); const sub = g("v_subject"); const body = g("v_body");
        const q = [];
        if (sub) q.push("subject=" + encodeURIComponent(sub));
        if (body) q.push("body=" + encodeURIComponent(body));
        return "mailto:" + to + (q.length ? "?" + q.join("&") : "");
      }
      case "tel":   return "tel:" + g("v_tel");
      case "sms":   { const b = g("v_smsbody"); return "SMSTO:" + g("v_smsnum") + (b ? ":" + b : ""); }
      case "wifi": {
        const enc = g("v_wifienc") || "WPA";
        const escW = (v) => String(v).replace(/([\\;,:"])/g, "\\$1");
        return `WIFI:T:${enc};S:${escW(g("v_ssid"))};${enc === "nopass" ? "" : "P:" + escW(g("v_wifipass")) + ";"};`;
      }
      default: return " ";
    }
  }

  // ---- QR options assembly -----------------------------------
  function currentOptions() {
    const size = +$("qrSize").value;
    const dotsType = $("dotsType").value;

    // Dots color (solid or gradient)
    let dotsOptions;
    if (state.dotsFillMode === "gradient") {
      dotsOptions = {
        type: dotsType,
        gradient: {
          type: $("dotsGradientType").value,
          rotation: (+$("dotsRotation").value) * Math.PI / 180,
          colorStops: [
            { offset: 0, color: $("dotsColor").value },
            { offset: 1, color: $("dotsColor2").value },
          ],
        },
      };
    } else {
      dotsOptions = { type: dotsType, color: $("dotsColor").value };
    }

    const bgTransparent = $("bgTransparent").checked;

    const opts = {
      width: size,
      height: size,
      type: "canvas",
      data: buildData(),
      margin: +$("qrMargin").value,
      qrOptions: { errorCorrectionLevel: $("ecLevel").value },
      imageOptions: {
        crossOrigin: "anonymous",
        hideBackgroundDots: $("hideBgDots").checked,
        imageSize: (+$("logoSize").value) / 100,
        margin: +$("logoMargin").value,
      },
      dotsOptions,
      backgroundOptions: { color: bgTransparent ? "transparent" : $("bgColor").value },
      cornersSquareOptions: {
        type: $("cornerSquareType").value || undefined,
        color: $("cornerSquareColor").value,
      },
      cornersDotOptions: {
        type: $("cornerDotType").value || undefined,
        color: $("cornerDotColor").value,
      },
      image: state.logo || undefined,
    };
    return opts;
  }

  // ---- Instantiate QR ----------------------------------------
  let qr = null;
  function render() {
    const opts = currentOptions();
    if (!qr) {
      qr = new QRCodeStyling(opts);
      qr.append($("qrCanvas"));
    } else {
      qr.update(opts);
    }
  }

  // Debounce for text typing
  let t;
  function scheduleRender() { clearTimeout(t); t = setTimeout(render, 120); }

  // ---- Dynamic content fields --------------------------------
  function renderContentFields() {
    const type = $("contentType").value;
    $("dynamicFields").innerHTML = contentFields[type] || "";
    // wire inputs
    $("dynamicFields").querySelectorAll("input, textarea, select").forEach((el) => {
      el.addEventListener("input", scheduleRender);
    });
    render();
  }

  // ---- Fill-mode segmented control ---------------------------
  function wireFillMode() {
    const seg = $("dotsFillMode");
    seg.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      seg.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.dotsFillMode = btn.dataset.mode;
      const grad = btn.dataset.mode === "gradient";
      $("dotsGradientControls").hidden = !grad;
      $("dotsColorLabel").textContent = grad ? "Color 1" : "Color";
      render();
    });
  }

  // ---- Logo upload -------------------------------------------
  function wireLogo() {
    $("logoBtn").addEventListener("click", () => $("logoInput").click());
    $("logoInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        state.logo = ev.target.result;
        $("logoClear").hidden = false;
        $("logoBtn").textContent = "Change logo";
        render();
      };
      reader.readAsDataURL(file);
    });
    $("logoClear").addEventListener("click", () => {
      state.logo = "";
      $("logoInput").value = "";
      $("logoClear").hidden = true;
      $("logoBtn").textContent = "Upload logo";
      render();
    });
  }

  // ---- Live value labels + generic listeners -----------------
  function wireControls() {
    const ranges = [
      ["qrSize", "sizeVal", (v) => v + "px"],
      ["qrMargin", "marginVal", (v) => v + "px"],
      ["dotsRotation", "dotsRotationVal", (v) => v + "°"],
      ["logoSize", "logoSizeVal", (v) => v + "%"],
      ["logoMargin", "logoMarginVal", (v) => v + "px"],
    ];
    ranges.forEach(([id, lab, fmt]) => {
      const upd = () => { $(lab).textContent = fmt($(id).value); };
      $(id).addEventListener("input", () => { upd(); scheduleRender(); });
      upd();
    });

    // Everything else that just needs a re-render
    ["dotsType", "dotsColor", "dotsColor2", "dotsGradientType",
     "cornerSquareType", "cornerSquareColor", "cornerDotType", "cornerDotColor",
     "bgColor", "ecLevel", "hideBgDots"].forEach((id) => {
      $(id).addEventListener("input", render);
    });

    $("contentType").addEventListener("change", renderContentFields);

    // Background transparent toggle
    $("bgTransparent").addEventListener("change", () => {
      $("bgColorField").style.opacity = $("bgTransparent").checked ? ".4" : "1";
      $("bgColorField").querySelector("input").disabled = $("bgTransparent").checked;
      render();
    });
  }

  // ---- Export ------------------------------------------------
  function wireExport() {
    $("downloadBtn").addEventListener("click", () => {
      if (!qr) return;
      const ext = $("exportFormat").value;
      qr.download({ name: "qr-code", extension: ext });
    });

    $("copyBtn").addEventListener("click", async () => {
      if (!qr || !navigator.clipboard || !window.ClipboardItem) {
        setStatus("Copy not supported in this browser — use Download.");
        return;
      }
      try {
        const blob = await qr.getRawData("png");
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        setStatus("✓ Copied PNG to clipboard.");
      } catch (err) {
        setStatus("Copy failed — try Download instead.");
      }
    });
  }

  let statusTimer;
  function setStatus(msg) {
    const el = $("statusHint");
    el.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      el.textContent = "Tip: keep good contrast and error-correction High when using a logo.";
    }, 3500);
  }

  // ---- Presets -----------------------------------------------
  const presets = [
    { name: "Midnight", dot: "#1a1a2e", dot2: "#7b2ff7", grad: true, bg: "#ffffff", dotsType: "rounded", cs: "#1a1a2e", cd: "#7b2ff7" },
    { name: "Sunset", dot: "#f107a3", dot2: "#ff8a00", grad: true, bg: "#fff8f0", dotsType: "classy-rounded", cs: "#f107a3", cd: "#ff8a00" },
    { name: "Ocean", dot: "#0077b6", dot2: "#00b4d8", grad: true, bg: "#f0fbff", dotsType: "dots", cs: "#0077b6", cd: "#00b4d8" },
    { name: "Mono", dot: "#000000", dot2: "#000000", grad: false, bg: "#ffffff", dotsType: "square", cs: "#000000", cd: "#000000" },
    { name: "Forest", dot: "#1b4332", dot2: "#40916c", grad: true, bg: "#f3fff6", dotsType: "extra-rounded", cs: "#1b4332", cd: "#40916c" },
    { name: "Neon", dot: "#00f5d4", dot2: "#7b2ff7", grad: true, bg: "#0f1020", dotsType: "classy", cs: "#00f5d4", cd: "#7b2ff7" },
    { name: "Rose Gold", dot: "#b76e79", dot2: "#e8c39e", grad: true, bg: "#fff9f6", dotsType: "extra-rounded", cs: "#b76e79", cd: "#e8c39e" },
    { name: "Cyberpunk", dot: "#f9007f", dot2: "#00e5ff", grad: true, bg: "#0a0018", dotsType: "classy-rounded", cs: "#00e5ff", cd: "#f9007f" },
    { name: "Emerald", dot: "#004d40", dot2: "#1de9b6", grad: true, bg: "#f0fffb", dotsType: "dots", cs: "#004d40", cd: "#1de9b6" },
    { name: "Grape", dot: "#3a0ca3", dot2: "#f72585", grad: true, bg: "#fdf4ff", dotsType: "rounded", cs: "#3a0ca3", cd: "#f72585" },
    { name: "Coffee", dot: "#4b3621", dot2: "#a47148", grad: true, bg: "#faf6f0", dotsType: "classy", cs: "#4b3621", cd: "#a47148" },
    { name: "Lava", dot: "#6a040f", dot2: "#ff6d00", grad: true, bg: "#1a1a1a", dotsType: "classy-rounded", cs: "#ff6d00", cd: "#ffba08" },
    { name: "Sky", dot: "#4361ee", dot2: "#4cc9f0", grad: true, bg: "#f5f9ff", dotsType: "extra-rounded", cs: "#4361ee", cd: "#4cc9f0" },
    { name: "Blossom", dot: "#d81159", dot2: "#ffbc42", grad: true, bg: "#fff5f8", dotsType: "dots", cs: "#d81159", cd: "#ffbc42" },
    { name: "Steel", dot: "#2b2d42", dot2: "#8d99ae", grad: true, bg: "#edf2f4", dotsType: "square", cs: "#2b2d42", cd: "#8d99ae" },
    { name: "Aurora", dot: "#22c1c3", dot2: "#fdbb2d", grad: true, bg: "#f7fffe", dotsType: "rounded", cs: "#22c1c3", cd: "#fdbb2d" },
    { name: "Gold Lux", dot: "#8a6d0d", dot2: "#f6d365", grad: true, bg: "#0d0d0d", dotsType: "classy", cs: "#f6d365", cd: "#8a6d0d" },
    { name: "Bubblegum", dot: "#ff5ca8", dot2: "#845ef7", grad: true, bg: "#fff0fa", dotsType: "extra-rounded", cs: "#ff5ca8", cd: "#845ef7" },
    { name: "Ink", dot: "#000000", dot2: "#434343", grad: false, bg: "#ffffff", dotsType: "classy-rounded", cs: "#000000", cd: "#000000" },
    { name: "Matcha", dot: "#386641", dot2: "#a7c957", grad: true, bg: "#f7fce8", dotsType: "dots", cs: "#386641", cd: "#a7c957" },
    { name: "Inverse", dot: "#ffffff", dot2: "#c9c9ff", grad: true, bg: "#12121f", dotsType: "rounded", cs: "#ffffff", cd: "#c9c9ff" },
  ];

  function renderPresets() {
    const box = $("presets");
    presets.forEach((p) => {
      const el = document.createElement("div");
      el.className = "preset";
      el.innerHTML = `<div class="swatch" style="background:linear-gradient(135deg, ${p.dot}, ${p.dot2})"></div><span>${p.name}</span>`;
      el.addEventListener("click", () => applyPreset(p));
      box.appendChild(el);
    });
  }

  function applyPreset(p) {
    $("dotsType").value = p.dotsType;
    $("dotsColor").value = p.dot;
    $("dotsColor2").value = p.dot2;
    $("cornerSquareColor").value = p.cs;
    $("cornerDotColor").value = p.cd;
    $("bgColor").value = p.bg;
    $("bgTransparent").checked = false;
    $("bgColorField").style.opacity = "1";
    $("bgColorField").querySelector("input").disabled = false;

    // set fill mode
    state.dotsFillMode = p.grad ? "gradient" : "single";
    $("dotsFillMode").querySelectorAll("button").forEach((b) =>
      b.classList.toggle("active", b.dataset.mode === state.dotsFillMode));
    $("dotsGradientControls").hidden = !p.grad;
    $("dotsColorLabel").textContent = p.grad ? "Color 1" : "Color";
    render();
  }

  // ---- Theme -------------------------------------------------
  function wireTheme() {
    const btn = $("themeToggle");
    const saved = localStorage.getItem("qr-theme");
    if (saved === "dark") { document.documentElement.setAttribute("data-theme", "dark"); btn.textContent = "☀️"; }
    btn.addEventListener("click", () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (dark) { document.documentElement.removeAttribute("data-theme"); btn.textContent = "🌙"; localStorage.setItem("qr-theme", "light"); }
      else { document.documentElement.setAttribute("data-theme", "dark"); btn.textContent = "☀️"; localStorage.setItem("qr-theme", "dark"); }
    });
  }

  // ---- Init --------------------------------------------------
  function init() {
    if (typeof QRCodeStyling === "undefined") {
      $("qrCanvas").innerHTML = "<p style='color:#e5484d;padding:20px;text-align:center'>Could not load the QR library. Check your internet connection and reload.</p>";
      return;
    }
    wireControls();
    wireFillMode();
    wireLogo();
    wireExport();
    wireTheme();
    renderPresets();
    renderContentFields(); // also does first render
    // start in gradient mode to match default preset look
    document.querySelector('#dotsFillMode [data-mode="gradient"]').click();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
