/* ============================================================================
   LAFZO SERVER EXPORT — CLIENT PATCH (Phase 1: Cloud Run, free tier)
   ----------------------------------------------------------------------------
   Ye snippet index.html mein paste karna hai — PATCH-INSTRUCTIONS.md dekho
   (exact anchor points + line numbers). index.html ko haath se edit NAHI
   karna — builder subagent se lagwana hai.

   LOGIC (user ka faisla, 2026-12-11 04:09 PKT):
     1. Pehle SERVER try karo (Cloud Run).
     2. Server na chale / fail ho / timeout ho -> LOCAL export khud-ba-khud
        shuru ho jaye — user ki video KISI HAAL mein export ho.
     3. User ko SAAF message dikhao: "Server export nahi ho rahi, yahan se
        kar lo" — chhupa kar local par mat daalo. Local = LAST RESORT backup.
     4. Priority list: Server (Cloud Run) -> Local (last had).
        Phase 2 mein Oracle beech mein aayega: Cloud Run -> Oracle -> Local.
        Us ke liye sirf `endpoints` list mein ek line add karni hai.

   Server set nahi hai (URL khaali / PASTE-YOUR...) to chup-chaap local
   chalta hai — koi error message NAHI (server "fail" nahi hua, bas set
   nahi hai). Error message SIRF tab jab configured server try hua aur fail hua.
   ========================================================================== */

/* --- CONFIG: deploy ke baad yahan apna Cloud Run URL likho --- */
window.ACS_SERVER_EXPORT = {
  enabled: true,
  key: "", // agar server par EXPORT_KEY set hai to wahi key yahan likho
  endpoints: [
    { name: "Cloud Run", url: "https://PASTE-YOUR-CLOUD-RUN-URL" },
    // Phase 2 (Oracle VM) — jab Oracle server tayyar ho to ye line uncomment karo:
    // { name: "Oracle", url: "https://PASTE-YOUR-ORACLE-URL" },
  ],
  timeoutMs: 60000,   // ek request (POST/GET) ka timeout — cold start (10-30s) ke liye
  uploadTimeoutMs: 600000, // video upload ka timeout (slow net ke liye 10 min)
  pollMs: 2000,       // status check har 2 second
  maxWaitMs: 600000,  // poori render ka max wait (10 min)
};

function acsServerEndpoints() {
  var cfg = window.ACS_SERVER_EXPORT || {};
  // localStorage override (testing ke liye): acsServerUrl
  try {
    var ov = localStorage.getItem("acsServerUrl");
    if (ov && ov.indexOf("http") === 0) return [{ name: "Cloud Run (override)", url: ov }];
  } catch (e) {}
  return (cfg.endpoints || []).filter(function (e) {
    return e && e.url && e.url.indexOf("http") === 0 && e.url.indexOf("PASTE-YOUR") < 0;
  });
}

function acsServerJobPayload(green) {
  var tpl = state.template || {};
  return {
    words: (state.words || []).map(function (w) {
      return { text: w.text, start: w.start, end: w.end, imp: !!w.imp };
    }),
    style: {
      template: tpl.n, layout: tpl.lay || "phrase",
      font: state.font, font2: state.font2, font3: tpl.f3,
      weight: state.weight, weight3: tpl.w3,
      size: tpl.s || 1, sizeMul: state.sizeMul || 1,
      color: state.color, accent: state.accent,
      posY: state.posY, upper: !!state.upper, low: !!state.low, italic: !!state.italic,
      stroke: !!state.stroke, shadow: state.shadow !== false, contrast: !!state.contrast,
      wordsPerLine: state.wordsPerLine, mode: state.mode, g: tpl.g,
      dm: tpl.dm, sig: !!tpl.sig, clone: !!tpl.clone,
      l1s: tpl.l1s, l2s: tpl.l2s,
      qk: tpl.qk, qkw: tpl.qkw, qkx: tpl.qkx, qs: tpl.qs, qt: tpl.qt, qb: tpl.qb,
      qcyc: tpl.qcyc, qcap: tpl.qcap, quranCycle: state.quranCycle !== false
    },
    settings: {
      aspect: state.aspect, quality: window.acsQuality || "1080",
      green: !!green, bgColor: state.screenBg || "#00b140", loudnorm: false
    }
  };
}

function acsServerFetch(url, opts, timeoutMs) {
  var cfg = window.ACS_SERVER_EXPORT || {};
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = null;
  if (ctrl) timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, timeoutMs || cfg.timeoutMs || 30000);
  var headers = Object.assign({}, (opts && opts.headers) || {});
  if (cfg.key) headers["x-lafzo-key"] = cfg.key;
  return fetch(url, Object.assign({}, opts || {}, {
    headers: headers, signal: ctrl ? ctrl.signal : undefined
  })).finally(function () { if (timer) clearTimeout(timer); });
}

function acsServerSetProgress(pct, label) {
  try {
    var bar = $("expProgBar"), st = $("expStatus"), box = $("expProg");
    if (box) box.classList.add("show");
    if (bar) bar.style.width = Math.max(2, Math.min(99, Math.round(pct))) + "%";
    if (st) st.innerHTML = "<b>" + label + "</b> " + Math.round(pct) + "%";
  } catch (e) {}
}

/* Ek endpoint par poora server export try karo. done:true = file mil gayi. */
async function acsTryOneServerEndpoint(ep, payload, green) {
  var cfg = window.ACS_SERVER_EXPORT || {};
  var base = ep.url.replace(/\/$/, "");
  // 1. Job banao
  var r1 = await acsServerFetch(base + "/export", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!r1.ok) throw new Error("job create HTTP " + r1.status);
  var j1 = await r1.json();
  if (!j1.jobId) throw new Error("jobId nahi mila");
  // 2. Video upload (green mein nahi chahiye)
  if (j1.uploadUrl) {
    acsServerSetProgress(2, "Server par upload ho raha hai…");
    await new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open("PUT", base + j1.uploadUrl, true);
      if (cfg.key) xhr.setRequestHeader("x-lafzo-key", cfg.key);
      xhr.timeout = cfg.uploadTimeoutMs || 600000;
      xhr.upload.onprogress = function (ev) {
        if (ev.lengthComputable) acsServerSetProgress(ev.loaded / ev.total * 30, "Server par upload ho raha hai…");
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error("upload HTTP " + xhr.status));
      };
      xhr.onerror = function () { reject(new Error("upload network error")); };
      xhr.ontimeout = function () { reject(new Error("upload timeout")); };
      xhr.send(state.videoFile);
    });
  }
  // 3. Poll karo jab tak done / error / maxWait
  var t0 = Date.now();
  while (Date.now() - t0 < (cfg.maxWaitMs || 600000)) {
    var r2 = await acsServerFetch(base + "/export/" + j1.jobId, { method: "GET" });
    if (!r2.ok) throw new Error("status HTTP " + r2.status);
    var j2 = await r2.json();
    if (j2.status === "done" && j2.downloadUrl) {
      acsServerSetProgress(96, "Server se download ho raha hai…");
      var r3 = await acsServerFetch(base + j2.downloadUrl, { method: "GET" }, 120000);
      if (!r3.ok) throw new Error("download HTTP " + r3.status);
      return { blob: await r3.blob() };
    }
    if (j2.status === "error") throw new Error("server render error: " + (j2.error || "?"));
    acsServerSetProgress(30 + Math.round((j2.progress || 0) * 65), "Server par render ho raha hai…");
    await new Promise(function (r) { setTimeout(r, cfg.pollMs || 2000); });
  }
  throw new Error("server render timeout");
}

/* Server export: endpoints tartib se try karo. Local = last resort. */
async function acsTryServerExport(opts) {
  opts = opts || {};
  var cfg = window.ACS_SERVER_EXPORT || {};
  var eps = acsServerEndpoints();
  // Server set hi nahi / demo mode (video file nahi) -> chup-chaap local
  if (!cfg.enabled || !eps.length) return { done: false, skipped: true };
  if (!state.videoFile && !opts.green) return { done: false, skipped: true };
  if (!state.words || !state.words.length) return { done: false, skipped: true };
  var payload;
  try { payload = acsServerJobPayload(opts.green); }
  catch (e) { return { done: false, skipped: true }; }
  var lastErr = null;
  for (var i = 0; i < eps.length; i++) {
    try {
      var out = await acsTryOneServerEndpoint(eps[i], payload, opts.green);
      if (out && out.blob) {
        // Download (local export jaisa naam + history record)
        var now = new Date(), pad = function (n) { return String(n).padStart(2, "0"); };
        var stamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
          "-" + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
        var screen = state.screenBg === "#0047ff" ? "blue-screen" :
          state.screenBg === "#ff00ff" ? "magenta-screen" :
          state.screenBg === "#000000" ? "black-screen" : "green-screen";
        var name = (opts.green ? "captions-" + screen : "video-with-captions") + "-" + stamp + ".mp4";
        try {
          var bar = $("expProgBar"); if (bar) bar.style.width = "100%";
          var st = $("expStatus");
          if (st) st.innerHTML = "<b>Server export complete ✓</b> Video tayyar hai — server par render hui (1080p, 30fps, standard MP4).";
        } catch (e) {}
        download(out.blob, name, opts.green ? screen + " captions overlay" : "Video with captions", { recordExport: true });
        return { done: true, endpoint: eps[i].name };
      }
    } catch (e) {
      lastErr = e;
      try { console.warn("[server-export]", eps[i].name, "fail:", e && e.message); } catch (err) {}
    }
  }
  // Sab server fail — user ko SAAF batao, phir local (last resort) chalega
  try {
    var st2 = $("expStatus");
    if (st2) st2.innerHTML = "<b>Server export nahi ho rahi, yahan se kar lo</b> — local export shuru ho raha hai (" +
      (lastErr && lastErr.message ? lastErr.message : "server jawab nahi de raha").slice(0, 80) + ").";
  } catch (e) {}
  return { done: false, error: lastErr };
}
