// Lafzo Server Export — Phase 1 (Railway Free tier, no card)
// Zero dependencies: sirf Node stdlib (http, fs, child_process).
// API:
//   GET  /health                    -> { ok, version, jobs, rendering }
//   POST /export  (JSON)            -> { jobId, uploadUrl }  (video abhi nahi, meta pehle)
//   PUT  /export/:id/video (raw mp4 bytes) -> { status: "queued" } (render shuru)
//   GET  /export/:id               -> { status, progress, error, downloadUrl }
//   GET  /export/:id/download      -> MP4 file (Content-Disposition: attachment)
//   GET  /                         -> chhota status page
// Render: ffmpeg, 1080x1920 (ya aspect ke mutabiq), 30fps, libx264 VBR
// max 8 Mbps, yuv420p, AAC 192k 48kHz stereo, +faststart. Captions ASS
// (ass.js) se burn hote hain. Audio: original (loudnorm sirf opt-in).
// Safety: EXPORT_KEY header (x-lafzo-key) — agar env mein set hai to lazmi.
// Limits: MAX_UPLOAD_MB (default 200), MAX_DURATION_S (default 120),
// MAX_CONCURRENT renders (default 1 — 1 vCPU instance par memory safe).
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn, execFile } = require("child_process");
const { buildAss } = require("./ass");

const VERSION = "1.4.38-railway"; /* v390 restart par adhoori jobs resume */ /* v390 direct download ?k=, compressed audio qabool */ /* v389 Cloud background tasks: tayyar video 24 ghante, server restart ke baad bhi done job download */ /* v387 ratio change perfect align: Quran cloud aspect ke mutabiq 16:9/1:1/9:16 */ /* v383 translation font parity */ /* v381 Wahiduddin translation bina credit, cloud size fix */ /* v356: owner transcribe rate-limit exempt */ /* v354 minimal fade Roman Urdu, ek dam show nahi */ /* v352 Reference Style cloud par bhi */ /* v351 Studio Urdu alfaaz Arabic glyph par nahi atkenge cloud par bhi */ /* v350 Roman Urdu directional word reveal (left/right/neeche/pop) cloud par bhi; Arabic v348 jaisa */ /* v348 Arabic gap tight + Bold ON/OFF cloud par bhi */ /* v347 Arabic transform: motion position bhi line centre se scale, poori line 90%->100% phailti hai */ /* v346 Roman spelling nizam: dictionary auto-skeleton+fuzzy+fallback cloud par bhi */ /* v345 Roman layout: words-per-line chunk, asal tarteeb, full centre tight, estimate asal ink */ /* v343 Roman spelling fix + tight layout + Mix Motion cloud par bhi */ /* v341 transparent WebM VP9 alpha (background na ho to sirf captions overlay, Quran+Studio) + Sukoon Motion 90-100 */ // 1.4.18: caption sequential fade hard gap (purani line agli se 0.12s pehle gayab, nayi +0.02s baad) + Arabic ink-width slot // 1.4.17: scene na ho to FULL BLACK background (0x000000, pehle 0x0a0908 warm dark tha) // 1.4.16: storage-safe export (crf19 maxrate 8M, file chhoti, phone storage na bhare) // 1.4.15: caption overlay fix sequential fade (purani line agli se pehle fade out, crossfade khatam) // 1.4.14: Sukoon Motion caption animation cloud par bhi (line 94%->100% scale, fade in/out, Arabic+Roman+Studio) + mode faisla preview jaisa // 1.4.13: film color palette / Color Match grade cloud par bhi (Studio + Quran scenes, captions se pehle, preview shader wali hi math) // 1.4.12: Permanent Marker font cloud par (pehle DejaVu fallback, export font different aata tha) // 1.4.11: Premium caption styles (gradient/rainbow har-harf rang, glow/deep shadow, Dollar Hours outline $) // 1.4.10: Slide Up caption animation (neeche se naram upar, Arabic line bhi) // 1.4.9: sukoon caption animations (naram fade+slide+scale+blur, purani line fade-out, Arabic line fade) preview/offline jaisi // 1.4.8: artistic Roman Urdu styles (art/qx, Allah keyword, serif small) + DM Serif font // 1.4.7: transition eased smoothstep (gl-transitions/xfade-easing technique) + frame-grid quantize, nayi clip jhatka/khada frame khatam // 1.4.6: transition ghalat frame fix — dur clamp non-overlap, settb AVTB, exact frame trim // 1.4.5: Roman Urdu multi-caption layers (bara+chhota+Urdu lafz ek saath) // 1.4.4: scene mix voice/ayat waqfe ke beech mein, black fade aakhri lafz ke baad voice end par // 1.4.3: Quran scenes order se shuru se, beech crossfade mix, voice end tak + black fade out, words 1-10 // 1.4.2: Arabic White full white + layered soft drop shadow (Sunehra waisa) // 1.4.1: Arabic highlight sirf rang (bara/upar jump nahi) + words-per-line option cloud par // 1.4.0: Arabic default scale kam, size+position slider cloud par bhi // 1.3.9: Arabic lafz jurte nahi, advance width + saaf gap, cloud size preview jaisa // 1.3.8: Arabic saari line ek saath, koi waqfa nahi // 1.3.7: Arabic overlap fix asal ink width + ayat line break, agli ayat pehle nahi // 1.3.5: Studio Arabic V2 glyph+font, sirf Arabic captions // 1.3.4: Arabic scale kam full center // 1.3.3: Arabic full center 50% + watermark Cormorant italic cream // 1.3.2: Arabic V2-only, fallback error // 1.3.1: Arabic White/Sunehra choices // 1.3.0: King Fahad Complex V2 Arabic glyph fonts // 1.2.0: Quran cloud rendering /quran-export // 1.1.1: CORS headers (BUG 22 fix — browser preflight)
const PORT = parseInt(process.env.PORT || "8080", 10);
const JOBS_DIR = process.env.JOBS_DIR || path.join(__dirname, "jobs");
const MAX_UPLOAD_MB = parseInt(process.env.MAX_UPLOAD_MB || "200", 10);
const MAX_DURATION_S = parseInt(process.env.MAX_DURATION_S || "120", 10);
const MAX_CONCURRENT = parseInt(process.env.MAX_CONCURRENT || "1", 10);
const JOB_TTL_MS = parseInt(process.env.JOB_TTL_MS || "86400000", 10); // v389: 24 ghante — user screen band karke baad mein download kar sake
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const FFPROBE = process.env.FFPROBE || "ffprobe";
const X264_PRESET = process.env.X264_PRESET || "veryfast";
const EXPORT_KEY = process.env.EXPORT_KEY || "";
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "";
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || "";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || "";
const transcribeHits = new Map(); // uid -> [timestamps] rate limit

fs.mkdirSync(JOBS_DIR, { recursive: true });

const jobs = new Map(); // id -> job
let rendering = 0;
const queue = [];

function log(...a) { console.log(new Date().toISOString(), ...a); }

function jobDir(id) { return path.join(JOBS_DIR, id); }
function jobPaths(id) {
  const d = jobDir(id);
  return {
    dir: d, meta: path.join(d, "meta.json"),
    video: path.join(d, "input.mp4"), ass: path.join(d, "captions.ass"),
    out: path.join(d, "output.mp4"),
  };
}

function newJob(meta, kind) {
  const id = crypto.randomBytes(8).toString("hex");
  const p = jobPaths(id);
  fs.mkdirSync(p.dir, { recursive: true });
  const job = {
    id, kind: kind || "export", status: "awaiting_video", progress: 0, error: null,
    createdAt: Date.now(), meta, duration: 0, renderMs: 0,
    outputBytes: 0, downloadUrl: (kind === "quran" ? "/quran-export/" : "/export/") + id + "/download",
    uploads: {},
  };
  fs.writeFileSync(p.meta, JSON.stringify({ meta, createdAt: job.createdAt }, null, 2));
  jobs.set(id, job);
  return job;
}

function loadJob(id) {
  if (jobs.has(id)) return jobs.get(id);
  /* v389: server restart ke baad bhi tayyar video disk se wapas mile —
     job id user ke Cloud Tasks mein save hota hai. */
  try {
    if (!/^[a-f0-9]{8,64}$/i.test(String(id || ""))) return null;
    const d = jobDir(id);
    const metaFile = path.join(d, "meta.json");
    if (!fs.existsSync(metaFile)) return null;
    const saved = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    const meta = saved.meta || {};
    const kind = (meta.style && meta.style.layout === "quran") || Array.isArray(meta.groups) ? "quran" : "export";
    const outMp4 = path.join(d, "output.mp4");
    const outWebm = path.join(d, "output.webm");
    const _doneMark = fs.existsSync(path.join(d, "done.json"));
    const outFile = _doneMark ? (fs.existsSync(outMp4) ? outMp4 : (fs.existsSync(outWebm) ? outWebm : null)) : null;
    const job = {
      id, kind, status: outFile ? "done" : "error", progress: outFile ? 1 : 0,
      error: outFile ? null : "server restart ho gaya tha — dobara GENERATE karo",
      createdAt: saved.createdAt || Date.now(), meta, duration: 0, renderMs: 0,
      outputBytes: outFile ? fs.statSync(outFile).size : 0,
      downloadUrl: (kind === "quran" ? "/quran-export/" : "/export/") + id + "/download",
      uploads: {}, outFile,
    };
    if (Date.now() - job.createdAt > JOB_TTL_MS) {
      try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {}
      return null;
    }
    jobs.set(id, job);
    return job;
  } catch (e) { return null; }
}

// CORS: browser (lafzo.vercel.app) se cross-origin calls — BUG 22 root cause.
// POST/PUT JSON + x-lafzo-key header = preflight (OPTIONS) lazmi; uska jawab
// aur har response par Access-Control-Allow-Origin hona chahiye, warna
// browser request rok deta hai (curl ko CORS nahi lagta — is liye curl test
// pass hote thay, app nahi). Key header hai, cookies nahi — "*" theek hai.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, x-lafzo-key, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) }, CORS_HEADERS));
  res.end(body);
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0, tooBig = false;
    req.on("data", (c) => {
      size += c.length;
      if (size > maxBytes) { tooBig = true; return; }
      chunks.push(c);
    });
    req.on("end", () => {
      if (tooBig) reject(new Error("body too large"));
      else resolve(Buffer.concat(chunks));
    });
    req.on("error", reject);
  });
}

function checkKey(req) {
  if (!EXPORT_KEY) return true; // dev mode: koi key nahi
  if (req.headers["x-lafzo-key"] === EXPORT_KEY) return true;
  /* v390: direct browser download mein header nahi ja sakta — sirf
     download GET par ?k= qabool karo */
  try {
    const u = new URL(req.url, "http://x");
    if (req.method === "GET" && u.pathname.endsWith("/download") && u.searchParams.get("k") === EXPORT_KEY) return true;
  } catch (e) {}
  return false;
}

function ffprobe(file) {
  return new Promise((resolve, reject) => {
    execFile(FFPROBE, ["-v", "error", "-show_format", "-show_streams", "-of", "json", file],
      { maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
        if (err) return reject(new Error("ffprobe failed: " + err.message));
        try { resolve(JSON.parse(stdout)); }
        catch (e) { reject(new Error("ffprobe parse failed")); }
      });
  });
}

function parseTimeToSec(t) {
  const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(t || "");
  if (!m) return 0;
  return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]);
}

/* v341 transparent ASS graph: libass frame alpha opaque kar deta hai,
   is liye captions black aur white dono par render karke asal alpha
   hisaab se nikala jata hai (corner alpha 0 test se verify).
   Inputs: [0:v]=black color, [1:v]=white color. Output: [v] yuva420p.
   RGB black-render se aata hai (semi kinare halke gehre = shadow jaisa). */
function transparentAssGraph(assPath, fontsDir, fadeSt, fadeDur) {
  const ass = "ass=" + escapeFilterPath(assPath) + (fontsDir ? ":fontsdir=" + escapeFilterPath(fontsDir) : "");
  const fade = (fadeDur > 0)
    ? ",format=rgba,fade=t=out:st=" + fadeSt.toFixed(3) + ":d=" + fadeDur.toFixed(3) + ":alpha=1"
    : "";
  return "[0:v]format=rgba," + ass + ",fps=30,split=2[blk][blk2];" +
    "[1:v]format=rgba," + ass + ",fps=30[wht];" +
    "[blk]extractplanes=r+g+b[pr][pg][pb];" +
    "[blk2]extractplanes=b[bb];[wht]extractplanes=b[wb];" +
    "[bb][wb]blend=all_expr='255-(B-A)'[pa];" +
    "[pg][pb][pr][pa]mergeplanes=0x00102030:gbrap" + fade + ",format=yuva420p[v]";
}

function startRender(job) {
  const p = jobPaths(job.id);
  const meta = job.meta;
  const settings = Object.assign({ aspect: "9:16", quality: "1080", green: false, transparent: false, loudnorm: false }, meta.settings || {});
  job.status = "rendering";
  job.progress = 0;
  const t0 = Date.now();
  log("render start", job.id, "aspect", settings.aspect, "quality", settings.quality, "green", !!settings.green, "transparent", !!settings.transparent);

  (async () => {
    try {
      // 1. Arabic V2 fonts + ASS banao (Studio export par bhi)
      const fontsDir = await ensureV2Fonts(meta, jobDir(job.id));
      meta._v2FontsDir = fontsDir; /* v282 asal ink width ke liye */
      const built = buildAss(meta);
      fs.writeFileSync(p.ass, built.ass);
      const W = built.width, H = built.height;
      log("ass built", job.id, "groups", built.groups, "events", built.events, W + "x" + H);

      // 2. Input probe (green mode mein video nahi hota)
      let duration = 0, hasAudio = false, inW = 0, inH = 0;
      if (!settings.green && !settings.transparent) {
        const probe = await ffprobe(p.video);
        const vs = probe.streams.find((s) => s.codec_type === "video");
        const as = probe.streams.find((s) => s.codec_type === "audio");
        if (!vs) throw new Error("input mein video stream nahi");
        duration = parseFloat(probe.format.duration || vs.duration || 0);
        if (!duration || duration <= 0) throw new Error("duration nahi mili");
        if (duration > MAX_DURATION_S) throw new Error("video " + Math.round(duration) + "s — limit " + MAX_DURATION_S + "s");
        inW = vs.width; inH = vs.height;
        hasAudio = !!as;
      } else {
        const words = meta.words || [];
        duration = words.length ? Math.max(...words.map((w) => +w.end || 0)) + 0.5 : 10;
        if (duration > MAX_DURATION_S) throw new Error("duration limit " + MAX_DURATION_S + "s");
      }
      job.duration = duration;

      // 3. ffmpeg command
      const vf = [];
      if (settings.transparent) vf.push("format=rgba");
      if (!settings.green && !settings.transparent) {
        vf.push("scale=" + W + ":" + H + ":force_original_aspect_ratio=increase");
        vf.push("crop=" + W + ":" + H);
        const gf = gradeFilter(settings.grade); // 1.4.13 film palette, captions se pehle
        if (gf) vf.push(gf);
      }
      vf.push("ass=" + escapeFilterPath(p.ass) + (fontsDir ? ":fontsdir=" + escapeFilterPath(fontsDir) : ""));
      vf.push("fps=30");
      if (settings.transparent) vf.push("format=yuva420p"); /* v341 alpha */
      else vf.push("scale=in_range=pc:out_range=tv,format=yuv420p");
      const args = ["-y"];
      if (settings.transparent) {
        args.push("-f", "lavfi", "-i", "color=c=black:s=" + W + "x" + H + ":r=30:d=" + duration.toFixed(2));
        args.push("-f", "lavfi", "-i", "color=c=white:s=" + W + "x" + H + ":r=30:d=" + duration.toFixed(2));
      } else if (settings.green) {
        const bg = (settings.bgColor || "#00b140").replace("#", "0x");
        args.push("-f", "lavfi", "-i", "color=c=" + bg + ":s=" + W + "x" + H + ":r=30:d=" + duration.toFixed(2));
      } else {
        args.push("-i", p.video);
      }
      if (!hasAudio) {
        // Green mode ya bina-awaz video: silent AAC track lazmi
        // (CapCut bina-audio file reject kar deta hai — client jaisa)
        args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
      }
      if (settings.transparent) {
        args.push("-filter_complex",
          transparentAssGraph(p.ass, fontsDir, 0, 0) + ";[2:a]aresample=48000[a]",
          "-map", "[v]", "-map", "[a]");
      } else {
        args.push("-filter_complex",
          "[0:v]" + vf.join(",") + "[v]" + (hasAudio ? ";[0:a]" + (settings.loudnorm ? "loudnorm=I=-16:TP=-1.5:LRA=11," : "") + "aresample=48000[a]" : ";[1:a]aresample=48000[a]"),
          "-map", "[v]", "-map", "[a]");
      }
      const outPath = settings.transparent ? p.out.replace(/\.mp4$/, ".webm") : p.out;
      job.outFile = outPath;
      if (settings.transparent) {
        args.push("-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "3M",
          "-auto-alt-ref", "0", "-deadline", "good", "-cpu-used", "4", "-r", "30",
          "-c:a", "libopus", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          "-t", String(duration), outPath);
      } else {
        args.push("-c:v", "libx264", "-preset", X264_PRESET,
          "-crf", "19", "-maxrate", "8M", "-bufsize", "16M", "-r", "30",
          "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
          "-t", String(duration), "-movflags", "+faststart", p.out);
      }

      await runFfmpeg(args, duration, (prog) => { job.progress = prog; });
      job.renderMs = Date.now() - t0;

      // 4. Output verify
      const outProbe = await ffprobe(job.outFile || p.out);
      const ovs = outProbe.streams.find((s) => s.codec_type === "video");
      const oas = outProbe.streams.find((s) => s.codec_type === "audio");
      const outDur = parseFloat(outProbe.format.duration || 0);
      if (!ovs || ovs.width !== W || ovs.height !== H) throw new Error("output size ghalat: " + (ovs ? ovs.width + "x" + ovs.height : "no video"));
      if (!oas) throw new Error("output mein audio nahi");
      job.outputBytes = fs.statSync(job.outFile || p.out).size;
      // input delete karo (disk bachao — Cloud Run ephemeral disk)
      try { fs.unlinkSync(p.video); } catch (e) {}
      try { fs.writeFileSync(path.join(jobDir(job.id), "done.json"), JSON.stringify({ at: Date.now() })); } catch (e) {}
      job.status = "done";
      job.progress = 1;
      log("render done", job.id, "in", (job.renderMs / 1000).toFixed(1) + "s",
        "out", (job.outputBytes / 1048576).toFixed(1) + "MB", "dur", outDur.toFixed(1) + "s",
        "pix_fmt", ovs.pix_fmt, "fps", ovs.r_frame_rate);
    } catch (e) {
      job.status = "error";
      job.error = String(e && e.message || e).slice(0, 300);
      job.renderMs = Date.now() - t0;
      log("render error", job.id, job.error);
    } finally {
      rendering--;
      pumpQueue();
    }
  })();
}


/* ===== v250 Quran cloud rendering =====
   POST /quran-export (JSON meta) -> {jobId}
   PUT  /quran-export/:id/audio   (wav mix)
   PUT  /quran-export/:id/scene/:i (video/image file)
   POST /quran-export/:id/start   -> queued
   GET  /quran-export/:id         -> status/progress
   GET  /quran-export/:id/download
   Scenes group timings par trim/loop/scale/crop 1080x1920 concat,
   captions ASS (quran layout) burn, audio AAC 48k, yuv420p 30fps. */
function quranPaths(id) {
  const d = jobDir(id);
  return { dir: d, audio: path.join(d, "audio.wav"), ass: path.join(d, "captions.ass"), out: path.join(d, "output.mp4") };
}
function scenePath(id, i, ext) { return path.join(jobDir(id), "scene-" + i + "." + ext); }
const SCENE_EXTS = { mp4: 1, mov: 1, webm: 1, m4v: 1, jpg: 1, jpeg: 1, png: 1, webp: 1 };


// v265: King Fahad Complex V2 per-page glyph fonts job dir mein download.
// Font na mile to render rukega — fallback font par Arabic video nahi.
async function ensureV2Fonts(meta, dir) {
  const pages = new Set();
  const collect = (ws) => (ws || []).forEach((w) => { if (w && w.code && w.page) pages.add(+w.page); });
  collect(meta.words);
  (meta.groups || []).forEach((g) => collect(g.words));
  // v272: Arabic job mein har lafz par V2 glyph lazmi
  const _ar = (meta.style && meta.style.arabic) || (meta.words || []).some((w) => /[\u0600-\u06FF]/.test((w && w.text) || ""));
  const _all = [].concat(meta.words || [], ...(meta.groups || []).map((g) => g.words || []));
  if (_ar && _all.some((w) => w && w.text && (!w.code || !w.page)))
    throw new Error("King Fahad Complex V2 glyph nahi mila — dobara Analyze karo");
  if (!pages.size) return null;
  const fontsDir = path.join(dir, "fonts");
  fs.mkdirSync(fontsDir, { recursive: true });
  for (const pg of pages) {
    const dest = path.join(fontsDir, "p" + pg + ".ttf");
    if (fs.existsSync(dest) && fs.statSync(dest).size > 10000) continue;
    const r = await fetch("https://verses.quran.foundation/fonts/quran/hafs/v2/ttf/p" + pg + ".ttf");
    if (!r.ok) throw new Error("King Fahad Complex V2 font download nahi hua (page " + pg + ", HTTP " + r.status + ")");
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 10000) throw new Error("King Fahad Complex V2 font kharab aaya (page " + pg + ")");
    fs.writeFileSync(dest, buf);
  }
  return fontsDir;
}

function startQuranRender(job) {
  const p = quranPaths(job.id);
  const meta = job.meta;
  job.status = "rendering"; job.progress = 0;
  const t0 = Date.now();
  let duration = Math.min(MAX_DURATION_S, Math.max(1, +meta.duration || 0));
  (async () => {
    try {
      // v289 voice ke aakhri saans tak: asal audio lamba ho to video
      // bhi utni hi lambi, voice beech mein cut nahi hogi
      if (fs.existsSync(p.audio) && fs.statSync(p.audio).size > 1000) {
        try {
          const ap = await ffprobe(p.audio);
          const ad = +(ap.format && ap.format.duration) || 0;
          if (ad > duration) duration = Math.min(MAX_DURATION_S, ad);
        } catch (e) {}
      }
      meta.duration = duration;
      log("quran render start", job.id, "dur", duration, "groups", (meta.groups || []).length, "scenes", (meta.scenes || []).length);
      const fontsDir = await ensureV2Fonts(meta, p.dir);
      meta._v2FontsDir = fontsDir; /* v282 asal ink width ke liye */
      const built = buildAss(meta);
      fs.writeFileSync(p.ass, built.ass);
      const W = built.width || 1080, H = built.height || 1920; /* v387 ratio dims */
      const transparentQ = !!(meta.settings && meta.settings.transparent); /* v341 */
      const groups = (meta.groups || []).filter((g) => g && isFinite(g.start));
      if (!groups.length) throw new Error("groups nahi hain");
      // segments timeline ko poora tile karein (gap = pichla scene chalta rahe)
      const segs = groups.map((g, i) => {
        const start = i === 0 ? 0 : Math.max(0, +g.start || 0);
        const end = i + 1 < groups.length ? Math.max(start + 0.1, +groups[i + 1].start || start + 0.1) : duration;
        return { start, end: Math.min(duration, Math.max(start + 0.05, end)),
          vStart: Math.max(0, +g.start || 0), vEnd: Math.max(0, +g.end || 0),
          sceneIndex: (g.sceneIndex == null ? -1 : +g.sceneIndex) };
      }).filter((x) => x.end > x.start);
      if (!segs.length) throw new Error("segments nahi bane");
      /* v341 transparent: ek hi transparent source, scene/xfade nahi */
      if (transparentQ) { segs.length = 1; segs[0].start = 0; segs[0].end = duration; segs[0].sceneIndex = -1; }
      const args = ["-y"];
      const filters = [];
      // v290 fade/mix voice ke hisab se: transition voice/ayat ke
      // waqfe ke beech mein — pichli awaz khatam, agli shuru honay se
      // pehle mix mukammal. Waqfa chhota ho to boundary centered mix.
      // Har scene apne transition ke shuru se 0 se chalti hai.
      const trans = segs.map((seg, i) => {
        if (i === 0) return null;
        const pause = Math.max(0, seg.vStart - segs[i - 1].vEnd);
        let dur = pause >= 0.35 ? Math.min(0.8, pause) : 0.5;
        const center = pause >= 0.35 ? (segs[i - 1].vEnd + seg.vStart) / 2 : seg.vStart;
        // v297/1.4.6: mix kabhi pichle/agle scene ya doosri transition
        // se bahar na jaye — chhote scene par xfade offset input se
        // aage nikal kar ghalat/freeze frame deta tha
        const lo = i - 1 === 0 ? 0 : segs[i - 1].vStart;
        const hi = i + 1 < segs.length ? segs[i + 1].vStart : duration;
        dur = Math.max(0.1, Math.min(dur, 2 * Math.max(0.05, center - lo), 2 * Math.max(0.05, hi - center)));
        // 1.4.7 frame grid (30fps) quantize — mid-frame xfade start
        // ek frame jump/duplication deta tha
        dur = Math.max(3, Math.round(dur * 30)) / 30;
        const start = Math.max(0, Math.round((center - dur / 2) * 30) / 30);
        return { start, end: start + dur, dur };
      });
      segs.forEach((seg, i) => {
        const inStart = i === 0 ? 0 : trans[i].start;
        const inEnd = i < segs.length - 1 ? trans[i + 1].end : duration;
        const dur = Math.max(0.05, inEnd - inStart).toFixed(3);
        const sc = seg.sceneIndex >= 0 ? (meta.scenes || [])[seg.sceneIndex] : null;
        const file = sc ? scenePath(job.id, seg.sceneIndex, sc.ext) : null;
        if (sc && file && fs.existsSync(file)) {
          if (sc.kind === "img") args.push("-loop", "1", "-t", dur, "-i", file);
          else args.push("-stream_loop", "-1", "-t", dur, "-i", file);
        } else if (transparentQ) {
          args.push("-f", "lavfi", "-t", dur, "-i", "color=c=black:s=" + W + "x" + H + ":r=30");
          args.push("-f", "lavfi", "-t", dur, "-i", "color=c=white:s=" + W + "x" + H + ":r=30");
        } else {
          args.push("-f", "lavfi", "-t", dur, "-i", "color=c=0x000000:s=" + W + "x" + H + ":r=30");
        }
        // 1.4.6: exact frame count + ek hi timebase har input par,
        // warna xfade par frame phat-ta / ghalat scene ghus jata tha
        const frames = Math.max(1, Math.round(parseFloat(dur) * 30));
        // 1.4.13 film palette har asal scene par (khali black scene par
        // nahi — preview mein bhi grade sirf scene drawable par lagta hai)
        const gf = (sc && file && fs.existsSync(file))
          ? gradeFilter(meta.settings && meta.settings.grade, sc.gradeSrc) : null;
        filters.push("[" + i + ":v]scale=" + W + ":" + H + ":force_original_aspect_ratio=increase,crop=" + W + ":" + H +
          (gf ? "," + gf : "") +
          ",fps=30,setsar=1,trim=end_frame=" + frames + ",setpts=PTS-STARTPTS,settb=AVTB,format=" + (transparentQ ? "rgba" : "yuv420p") + "[s" + i + "]");
      });
      const audioIdx = transparentQ ? 2 : segs.length;
      const hasAudio = fs.existsSync(p.audio) && fs.statSync(p.audio).size > 1000;
      if (hasAudio) args.push("-i", p.audio);
      else args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
      if (segs.length === 1) {
        filters.push("[s0]null[cat]");
      } else {
        let prev = "[s0]";
        for (let i = 1; i < segs.length; i++) {
          const out = i === segs.length - 1 ? "[cat]" : "[x" + i + "]";
          // 1.4.7 gl-transitions + xfade-easing technique: linear fade
          // abrupt start/stop karta tha (jhatka) — smoothstep eased
          // progress P*P*(3-2P), preview/offline jaisa hi mix
          // (ffmpeg custom mein A=nayi clip, B=pichli — naap kar verify)
          filters.push(prev + "[s" + i + "]xfade=transition=custom:expr='B*(1-(P*P*(3-2*P)))+A*(P*P*(3-2*P))':duration=" + trans[i].dur.toFixed(3) +
            ":offset=" + trans[i].start.toFixed(3) + out);
          prev = out;
        }
      }
      // v290 black fade voice end par: aakhri lafz khatam honay ke
      // baad shuru, voice ke aakhri saans par mukammal kaala
      const lastWordEnd = Math.max(0, ...(meta.words || []).map((w) => +w.end || 0));
      let fadeSt = Math.max(lastWordEnd, duration - 1.0);
      if (duration - fadeSt < 0.5) fadeSt = Math.max(0, duration - 0.5);
      const fadeDur = Math.max(0.01, duration - fadeSt);
      if (transparentQ) {
        filters.length = 0;
        filters.push(transparentAssGraph(p.ass, fontsDir, fadeSt, fadeDur));
      } else {
        filters.push("[cat]ass=" + escapeFilterPath(p.ass) + (fontsDir ? ":fontsdir=" + escapeFilterPath(fontsDir) : "") +
          ",fps=30,fade=t=out:st=" + fadeSt.toFixed(3) + ":d=" + fadeDur.toFixed(3) +
          ",scale=in_range=pc:out_range=tv,format=yuv420p[v]");
      }
      filters.push("[" + audioIdx + ":a]aresample=48000,apad,atrim=0:" + duration.toFixed(3) +
        ",afade=t=out:st=" + Math.max(0, duration - 0.15).toFixed(3) + ":d=0.15[a]");
      args.push("-filter_complex", filters.join(";"), "-map", "[v]", "-map", "[a]");
      const outPathQ = transparentQ ? p.out.replace(/\.mp4$/, ".webm") : p.out;
      job.outFile = outPathQ;
      if (transparentQ) {
        args.push("-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "3M",
          "-auto-alt-ref", "0", "-deadline", "good", "-cpu-used", "4", "-r", "30",
          "-c:a", "libopus", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          "-t", duration.toFixed(3), outPathQ);
      } else {
        args.push("-c:v", "libx264", "-preset", X264_PRESET,
          "-crf", "19", "-maxrate", "8M", "-bufsize", "16M", "-r", "30",
          "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
          "-t", duration.toFixed(3), "-movflags", "+faststart", p.out);
      }
      job.duration = duration;
      await runFfmpeg(args, duration, (prog) => { job.progress = prog; });
      job.renderMs = Date.now() - t0;
      const outProbe = await ffprobe(job.outFile || p.out);
      const ovs = outProbe.streams.find((x) => x.codec_type === "video");
      const oas = outProbe.streams.find((x) => x.codec_type === "audio");
      if (!ovs || ovs.width !== W || ovs.height !== H) throw new Error("output size ghalat");
      if (!oas) throw new Error("output mein audio nahi");
      job.outputBytes = fs.statSync(job.outFile || p.out).size;
      // inputs delete (disk bachao), output download ke liye rakho
      try { fs.unlinkSync(p.audio); } catch (e) {}
      (meta.scenes || []).forEach((sc, i) => { try { fs.unlinkSync(scenePath(job.id, i, sc.ext)); } catch (e) {} });
      try { fs.writeFileSync(path.join(jobDir(job.id), "done.json"), JSON.stringify({ at: Date.now() })); } catch (e) {}
      job.status = "done"; job.progress = 1;
      log("quran render done", job.id, "in", (job.renderMs / 1000).toFixed(1) + "s",
        "out", (job.outputBytes / 1048576).toFixed(1) + "MB", "pix_fmt", ovs.pix_fmt, "fps", ovs.r_frame_rate);
    } catch (e) {
      job.status = "error";
      job.error = String(e && e.message || e).slice(0, 300);
      job.renderMs = Date.now() - t0;
      log("quran render error", job.id, job.error);
    } finally {
      rendering--;
      pumpQueue();
    }
  })();
}

// 1.4.13 film palette / Color Match grade: client preview shader wali
// exact math (ratio/shift clamp, intensity curve, brightness, soft
// rolloff) per-channel lutrgb expression mein. Captions (ass) se PEHLE
// lagta hai, is liye captions ke rang nahi badalte. grade na ho to null.
function gradeFilter(grade, srcOverride) {
  if (!grade || typeof grade !== "object") return null;
  const arr = (a, d) => (Array.isArray(a) && a.length === 3 && a.every((v) => isFinite(+v)))
    ? a.map(Number) : d;
  const src = srcOverride && srcOverride.mean ? srcOverride : grade.src;
  const srcMean = arr(src && src.mean, [0.45, 0.45, 0.45]);
  const srcStd = arr(src && src.std, [0.22, 0.22, 0.22]);
  const refMean = arr(grade.ref && grade.ref.mean, srcMean);
  const refStd = arr(grade.ref && grade.ref.std, srcStd);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const inten = grade.ref ? clamp(+grade.intensity || 0, 0, 1) : 0;
  const bright = clamp(+grade.brightness || 0, -50, 50);
  if (!inten && !bright) return null;
  const k = Math.pow(inten, 1.25) * 0.78;
  const mul = 1 + (bright / 200) * 1.6;
  const parts = [0, 1, 2].map((ch) => {
    const ratio = clamp(refStd[ch] / Math.max(srcStd[ch], 0.02), 0.78, 1.28);
    const shift = clamp(refMean[ch] - srcMean[ch], -0.16, 0.16);
    const A = 1 - k + k * ratio;
    const B = k * (srcMean[ch] + shift - ratio * srcMean[ch]);
    const expr = "255*(0*st(0\\,clip(" + mul.toFixed(6) + "*(" + A.toFixed(6) +
      "*val/255+" + B.toFixed(6) + ")\\,0\\,1))+ld(0)*0.78+0.22*ld(0)*ld(0)*(3-2*ld(0)))";
    return "rgb"[ch] + "='" + expr + "'";
  });
  return "format=gbrp,lutrgb=" + parts.join(":");
}

function escapeFilterPath(p) {
  // ass filter mein path: ' : \ escape karo
  return "'" + p.replace(/'/g, "'\\''") + "'";
}

function runFfmpeg(args, duration, onProgress) {
  return new Promise((resolve, reject) => {
    const ff = spawn(FFMPEG, args);
    let stderr = "";
    const timeout = setTimeout(() => { try { ff.kill("SIGKILL"); } catch (e) {} reject(new Error("ffmpeg timeout")); }, Math.max(120000, duration * 10000 + 60000));
    ff.stderr.on("data", (d) => {
      const s = d.toString();
      stderr += s;
      if (stderr.length > 200000) stderr = stderr.slice(-50000);
      const m = /time=(\d+:\d+:\d+(?:\.\d+)?)/.exec(s);
      if (m && duration > 0) onProgress(Math.min(0.99, parseTimeToSec(m[1]) / duration));
    });
    ff.on("error", (e) => { clearTimeout(timeout); reject(new Error("ffmpeg start failed: " + e.message)); });
    ff.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(new Error("ffmpeg exit " + code + ": " + stderr.slice(-400)));
    });
  });
}

function pumpQueue() {
  while (rendering < MAX_CONCURRENT && queue.length) {
    const job = queue.shift();
    if (job.status !== "queued") continue;
    rendering++;
    if (job.kind === "quran") startQuranRender(job); else startRender(job);
  }
}

function sweepOldJobs() {
  const now = Date.now();
  for (const [id, job] of jobs) {
    const awaiting = job.status === "awaiting_uploads" || job.status === "awaiting_video";
    const ttl = awaiting ? 2 * 3600 * 1000 : JOB_TTL_MS; /* adhoora upload 2 ghante, tayyar video 24 ghante */
    if (now - job.createdAt > ttl && job.status !== "rendering" && job.status !== "queued") {
      try { fs.rmSync(jobDir(id), { recursive: true, force: true }); } catch (e) {}
      jobs.delete(id);
    }
  }
}
setInterval(sweepOldJobs, 5 * 60 * 1000).unref();
/* v390: server restart/deploy par adhoori jobs resume karo — user ki
   video 81% par mar kar shuru se na chale. Disk par meta+inputs hon to
   dobara queue; tayyar output ho to done. */
function recoverJobsOnStartup() {
  try {
    for (const id of fs.readdirSync(JOBS_DIR)) {
      if (!/^[a-f0-9]{8,64}$/i.test(id) || jobs.has(id)) continue;
      const d = jobDir(id), metaFile = path.join(d, "meta.json");
      if (!fs.existsSync(metaFile)) continue;
      let saved; try { saved = JSON.parse(fs.readFileSync(metaFile, "utf8")); } catch (e) { continue; }
      const meta = saved.meta || {};
      const createdAt = saved.createdAt || Date.now();
      if (Date.now() - createdAt > JOB_TTL_MS) {
        try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {}
        continue;
      }
      const kind = (meta.style && meta.style.layout === "quran") || Array.isArray(meta.groups) ? "quran" : "export";
      const outMp4 = path.join(d, "output.mp4"), outWebm = path.join(d, "output.webm");
      const _doneMark = fs.existsSync(path.join(d, "done.json"));
      const outFile = _doneMark ? (fs.existsSync(outMp4) ? outMp4 : (fs.existsSync(outWebm) ? outWebm : null)) : null;
      const job = {
        id, kind, status: "queued", progress: 0, error: null, createdAt, meta,
        duration: 0, renderMs: 0, outputBytes: outFile ? fs.statSync(outFile).size : 0,
        downloadUrl: (kind === "quran" ? "/quran-export/" : "/export/") + id + "/download",
        uploads: {}, outFile,
      };
      if (outFile) { job.status = "done"; job.progress = 1; jobs.set(id, job); continue; }
      let ready = false;
      if (kind === "quran") {
        const audioOk = fs.existsSync(path.join(d, "audio.wav")) && fs.statSync(path.join(d, "audio.wav")).size > 1000;
        const scenesOk = (meta.scenes || []).every((sc, i) => fs.existsSync(scenePath(id, i, sc.ext)));
        ready = audioOk && scenesOk;
        if (ready) { job.uploads.audio = 1; (meta.scenes || []).forEach((_, i) => { job.uploads["scene" + i] = 1; }); }
      } else if (meta.settings && (meta.settings.green || meta.settings.transparent)) ready = true;
      else ready = fs.existsSync(path.join(d, "input.mp4")) && fs.statSync(path.join(d, "input.mp4")).size > 1000;
      if (ready) { jobs.set(id, job); queue.push(job); log("job resume queue", id, kind); }
      else { job.status = "error"; job.error = "server restart ho gaya tha, upload adhoora tha"; jobs.set(id, job); }
    }
    pumpQueue();
  } catch (e) { log("recover jobs error", e && e.message); }
}



/* v220 YouTube viral clips: link -> transcript -> AI hooks -> clip */
const { execFile: ef2 } = require("child_process");
function runCmd(cmd,args,timeout){return new Promise((res,rej)=>{ef2(cmd,args,{timeout:timeout||120000,maxBuffer:32*1024*1024},(e,so,se)=>{if(e)rej(new Error(String(se||e.message).slice(0,300)));else res(so)})})}
async function ytAuth(req,res){
  const auth=String(req.headers.authorization||"");const idToken=auth.startsWith("Bearer ")?auth.slice(7):"";
  if(!idToken||!FIREBASE_WEB_API_KEY){sendJson(res,401,{error:"login zaroori hai"});return null}
  try{const vr=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+FIREBASE_WEB_API_KEY,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken})});
  const vj=await vr.json();const uid=(vj.users&&vj.users[0]&&vj.users[0].localId)||"";
  if(!uid){sendJson(res,401,{error:"login verify nahi hua"});return null}return uid}catch(e){sendJson(res,401,{error:"login verify nahi hua"});return null}
}
function ytId(u){const m=String(u||"").match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/);return m?m[1]:null}
/* YouTube datacenter server ko 403 rokta hai (formats/captions nahi milte,
   sirf storyboard). PO-token provider saath chale to yt-dlp ko token milta
   hai aur formats khul jate hain. POT_BASE_URL na ho to purana tareeqa. */
const POT_BASE_URL=process.env.POT_BASE_URL||"http://127.0.0.1:4416";
function ytArgs(){const a=["--no-warnings","--js-runtimes","node","--extractor-args","youtube:player_client=web_embedded,android,ios"];
  if(POT_BASE_URL)a.push("--extractor-args","youtubepot-bgutilhttp:base_url="+POT_BASE_URL);return a}
function ytNoFormats(meta){const f=(meta&&meta.formats)||[];return !f.some(x=>x&&!/^sb\d+$/.test(String(x.format_id||"")))}
async function aiChat(msgs){
  const providers=[];
  if(NVIDIA_API_KEY)providers.push({url:"https://integrate.api.nvidia.com/v1/chat/completions",key:NVIDIA_API_KEY,models:["meta/llama-3.3-70b-instruct","qwen/qwen2.5-72b-instruct"]});
  if(GROQ_API_KEY)providers.push({url:"https://api.groq.com/openai/v1/chat/completions",key:GROQ_API_KEY,models:["llama-3.3-70b-versatile","llama-3.1-8b-instant"]});
  for(const pr of providers)for(const gm of pr.models){
    try{const gr=await fetch(pr.url,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+pr.key},body:JSON.stringify({model:gm,messages:msgs,temperature:0.4,max_tokens:3000})});
    const gj=await gr.json().catch(()=>({}));const txt=gj.choices&&gj.choices[0]&&gj.choices[0].message&&gj.choices[0].message.content||"";
    if(gr.ok&&txt)return txt}catch(e){}
  }
  return "";
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const parts = url.pathname.split("/").filter(Boolean);

    // CORS preflight: browser POST/PUT se pehle OPTIONS bhejta hai
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS_HEADERS);
      return res.end();
    }

    if (req.method === "GET" && url.pathname === "/health") {
      let pot="down";try{const pr=await fetch("http://127.0.0.1:4416/ping");pot=pr.status}catch(e){} return sendJson(res, 200, { ok: true, pot, version: VERSION, jobs: jobs.size, rendering, queued: queue.length, maxConcurrent: MAX_CONCURRENT, keyRequired: !!EXPORT_KEY });
    }
    if (req.method === "GET" && url.pathname === "/") {
      const body = "Lafzo Server Export " + VERSION + " — POST /export, GET /health\n";
      res.writeHead(200, Object.assign({ "Content-Type": "text/plain" }, CORS_HEADERS));
      return res.end(body);
    }

    // v99: Fast model proxy — key server par chhupi hai, har logged-in
    // user hamari key se transcribe kar sakta hai. Token Firebase se
    // verify hota hai, per-user rate limit hai, file max 30MB.
    // v185: Gemini proxy — key server par, sab logged-in users ke liye active
    if (req.method === "POST" && url.pathname === "/gemini") {

      const auth = String(req.headers.authorization || "");
      const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!idToken || !FIREBASE_WEB_API_KEY) return sendJson(res, 401, { error: "login zaroori hai" });
      let uid = "";
      try {
        const vr = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_WEB_API_KEY, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        const vj = await vr.json();
        uid = (vj.users && vj.users[0] && vj.users[0].localId) || "";
      } catch (e) {}
      if (!uid) return sendJson(res, 401, { error: "login verify nahi hua" });
      const body = await readBody(req, 512 * 1024);
      let payload = {};
      try { payload = JSON.parse(body.toString("utf8")); } catch (e) {}
      const model = ["gemini-2.5-flash-lite","gemini-2.5-flash"].includes(payload.model) ? payload.model : "gemini-2.5-flash-lite";
      if (GEMINI_API_KEY) {
        try {
          const up = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(GEMINI_API_KEY), {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload.body || {}),
          });
          const text = await up.text();
          if (up.ok) {
            res.writeHead(200, Object.assign({ "Content-Type": "application/json" }, CORS_HEADERS));
            return res.end(text);
          }
        } catch (e) {}
      }
      /* free Gemini key na chale to Groq free chat fallback */
      if (!GROQ_API_KEY && !NVIDIA_API_KEY) return sendJson(res, 503, { error: "AI server par set nahi hai" });
      const b = payload.body || {};
      const msgs = [];
      const sys = b.systemInstruction && b.systemInstruction.parts && b.systemInstruction.parts.map(x=>x.text||"").join(" ");
      if (sys) msgs.push({ role: "system", content: sys });
      (b.contents || []).forEach(c => msgs.push({
        role: c.role === "model" ? "assistant" : "user",
        content: (c.parts || []).map(x=>x.text||"").join(" "),
      }));
      let gr=null,gj={};
      const providers=[];
      if (NVIDIA_API_KEY) providers.push({url:"https://integrate.api.nvidia.com/v1/chat/completions",key:NVIDIA_API_KEY,
        models:["meta/llama-3.3-70b-instruct","deepseek-ai/deepseek-r1","qwen/qwen2.5-72b-instruct","meta/llama-3.1-8b-instruct"]});
      if (GROQ_API_KEY) providers.push({url:"https://api.groq.com/openai/v1/chat/completions",key:GROQ_API_KEY,
        models:["llama-3.1-8b-instant","openai/gpt-oss-20b","qwen/qwen3-32b"]});
      for (const pr of providers) {
        for (const gm of pr.models) {
          gr = await fetch(pr.url, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + pr.key },
            body: JSON.stringify({ model: gm, messages: msgs, temperature: 0.7, max_tokens: 1024 }),
          });
          gj = await gr.json().catch(()=>({error:{message:"server error "+gr.status}}));
          if (gr.ok) break;
        }
        if (gr && gr.ok) break;
      }
      const txt = gj.choices && gj.choices[0] && gj.choices[0].message && gj.choices[0].message.content || "";
      if (!gr.ok || !txt) return sendJson(res, 502, { error: "AI jawab nahi aaya", detail: (gj.error&&gj.error.message)||gr.status });
      return sendJson(res, 200, { candidates: [{ content: { parts: [{ text: txt }] } }] });
    }
    if (req.method === "POST" && url.pathname === "/transcribe") {
      if (!GROQ_API_KEY && !ELEVENLABS_API_KEY) return sendJson(res, 503, { error: "Fast model server par set nahi hai" });
      const auth = String(req.headers.authorization || "");
      const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!idToken || !FIREBASE_WEB_API_KEY) return sendJson(res, 401, { error: "login zaroori hai" });
      let uid = "";
      try {
        const vr = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_WEB_API_KEY, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        const vj = await vr.json();
        uid = (vj.users && vj.users[0] && vj.users[0].localId) || "";
        var userEmail = String((vj.users && vj.users[0] && vj.users[0].email) || "").toLowerCase();
      } catch (e) {}
      if (!uid) return sendJson(res, 401, { error: "login verify nahi hua" });
      const now = Date.now();
      /* v356: owner par rate limit nahi — Bhai khud test karte hue 20/hour
         par atak jata tha aur captions band lagte thay. */
      if (typeof userEmail === "undefined" || userEmail !== "gulshaankhan2@gmail.com") {
        const hits = (transcribeHits.get(uid) || []).filter((t) => now - t < 3600000);
        if (hits.length >= 20) return sendJson(res, 429, { error: "bohat zyada try ho gayi, ek ghante baad try karo" });
        hits.push(now); transcribeHits.set(uid, hits);
      }
      const body = await readBody(req, 30 * 1024 * 1024);
      // v100: pehle Groq Whisper (free tier roz 8 ghante/model, word
      // timing ke saath, Urdu accuracy achi) — ElevenLabs sirf backup.
      if (GROQ_API_KEY) {
        try {
          const ct = String(req.headers["content-type"] || "");
          const boundary = (ct.match(/boundary=(.+)$/) || [])[1];
          let fileBuf = null, fileName = "audio.wav", lang = "";
          if (boundary) {
            const parts = body.toString("latin1").split("--" + boundary);
            for (const part of parts) {
              const headEnd = part.indexOf("\r\n\r\n");
              if (headEnd < 0) continue;
              const head = part.slice(0, headEnd);
              let data = part.slice(headEnd + 4);
              if (data.endsWith("\r\n")) data = data.slice(0, -2);
              if (/name="file"/.test(head)) {
                fileBuf = Buffer.from(data, "latin1");
                fileName = (head.match(/filename="([^"]+)"/) || [])[1] || fileName;
              } else if (/name="language_code"/.test(head)) lang = data.trim();
            }
          }
          if (fileBuf) {
            const fd = new FormData();
            fd.append("file", new Blob([fileBuf]), fileName);
            fd.append("model", "whisper-large-v3-turbo");
            fd.append("response_format", "verbose_json");
            fd.append("timestamp_granularities[]", "word");
            fd.append("temperature", "0");
            const gl = { urd: "ur", hin: "hi", eng: "en" }[lang];
            if (gl) fd.append("language", gl);
            if (gl === "ur" || gl === "hi") fd.append("prompt", "Urdu Roman mix, English words bhi aa sakte hain. Maa baap, Gulshaan, Lafzo.");
            const gr = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
              method: "POST", headers: { Authorization: "Bearer " + GROQ_API_KEY }, body: fd,
            });
            const gj = await gr.json().catch(() => null);
            if (gr.ok && gj && Array.isArray(gj.words)) {
              log("transcribe groq", uid, gj.words.length, "words");
              return sendJson(res, 200, {
                language_code: gj.language || lang || "",
                words: gj.words.map((w) => ({ text: w.word, start: w.start, end: w.end, type: "word" })),
              });
            }
            log("groq fail", gr.status, JSON.stringify(gj).slice(0, 200));
            if (!ELEVENLABS_API_KEY) return sendJson(res, gr.status || 502, { error: "Fast model abhi nahi chala, thori der baad try karo" });
          }
        } catch (e) { log("groq error", e && e.message); }
      }
      if (!ELEVENLABS_API_KEY) return sendJson(res, 503, { error: "Fast model server par set nahi hai" });
      const up = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
        method: "POST",
        headers: { "xi-api-key": ELEVENLABS_API_KEY, "Content-Type": req.headers["content-type"] || "multipart/form-data" },
        body,
      });
      const text = await up.text();
      log("transcribe", uid, "status", up.status, (body.length / 1048576).toFixed(1) + "MB");
      res.writeHead(up.status, Object.assign({ "Content-Type": "application/json" }, CORS_HEADERS));
      return res.end(text);
    }



    /* v222: YouTube kaam VM worker karta hai (Railway IP block hai) */
    if (!global.ytJobs) global.ytJobs = new Map();
    const ytJobs = global.ytJobs;
    if (req.method === "POST" && (url.pathname === "/yt/analyze" || url.pathname === "/yt/clip" || url.pathname === "/yt/reel")) {
      const uid=await ytAuth(req,res); if(!uid)return;
      const body=await readBody(req,64*1024); let p={}; try{p=JSON.parse(body.toString("utf8"))}catch(e){}
      const vid=ytId(p.url); if(!vid)return sendJson(res,400,{error:"YouTube link sahi nahi hai"});
      const id=crypto.randomBytes(8).toString("hex");
      const job={id,type:url.pathname.endsWith("analyze")?"analyze":"clip",url:"https://www.youtube.com/watch?v="+vid,
        start:Math.max(0,Math.round(+p.start||0)),end:Math.round(+p.end||0),status:"pending",result:null,error:null,createdAt:Date.now()};
      if(Array.isArray(p.segments)&&p.segments.length){
        job.segments=p.segments.filter(x=>x&&isFinite(x.start)&&isFinite(x.end)&&x.end>x.start).slice(0,8)
          .map(x=>({start:Math.max(0,Math.round(x.start)),end:Math.round(x.end)}));
        const tot=job.segments.reduce((a,x)=>a+(x.end-x.start),0);
        if(!job.segments.length||tot<10||tot>90)return sendJson(res,400,{error:"reel ke hissay sahi nahi hain"});
      }else if(job.type==="clip"&&(job.end-job.start<5||job.end-job.start>90))return sendJson(res,400,{error:"clip 5-90 second ka ho"});
      if(job.type==="analyze"){
        for(const old of ytJobs.values()){
          if(old.type==="analyze"&&old.url===job.url&&Date.now()-old.createdAt<7200000&&(old.status==="done"||old.status==="pending"||old.status==="working"))
            return sendJson(res,200,{jobId:old.id,status:old.status,cached:true});
        }
      }
      ytJobs.set(id,job);
      return sendJson(res,200,{jobId:id,status:"pending"});
    }
    if (req.method === "GET" && url.pathname.startsWith("/yt/job/")) {
      const parts2=url.pathname.split("/").filter(Boolean);
      const job=ytJobs.get(parts2[2]);
      if(!job)return sendJson(res,404,{error:"job nahi mila"});
      if(parts2[3]==="download"){
        if(job.status!=="done"||!job.file)return sendJson(res,404,{error:"clip tayyar nahi"});
        const data=fs.readFileSync(job.file);
        res.writeHead(200,Object.assign({"Content-Type":"video/mp4","Content-Length":data.length},CORS_HEADERS));
        res.end(data);
        /* clip mil gaya — bari file foran delete, storage na bhare */
        try{fs.rmSync(path.dirname(job.file),{recursive:true,force:true})}catch(e){}
        ytJobs.delete(job.id);
        return;
      }
      return sendJson(res,200,{status:job.status,result:job.result,error:job.error});
    }
    if (req.method === "GET" && url.pathname === "/yt/worker/next") {
      if(!checkKey(req))return sendJson(res,401,{error:"unauthorized"});
      for(const job of [...ytJobs.values()]){
        if(Date.now()-job.createdAt>3600000){try{if(job.file)fs.rmSync(path.dirname(job.file),{recursive:true,force:true})}catch(e){} ytJobs.delete(job.id);continue}
        if(job.status==="working"&&Date.now()-(job.takenAt||0)>600000){job.retries=(job.retries||0)+1;if(job.retries>3){job.status="error";job.error="Video check mein masla aa gaya, dobara try karo"}else job.status="pending"}
        if(job.status==="pending"){job.status="working";job.takenAt=Date.now();return sendJson(res,200,{job:{id:job.id,type:job.type,url:job.url,start:job.start,end:job.end,segments:job.segments||null}})}
      }
      return sendJson(res,200,{job:null});
    }
    if (req.method === "POST" && url.pathname.startsWith("/yt/worker/")) {
      if(!checkKey(req))return sendJson(res,401,{error:"unauthorized"});
      const parts2=url.pathname.split("/").filter(Boolean);
      const job=ytJobs.get(parts2[2]);
      if(!job)return sendJson(res,404,{error:"job nahi mila"});
      if(parts2[3]==="fail"){
        const body=await readBody(req,64*1024); let p={}; try{p=JSON.parse(body.toString("utf8"))}catch(e){}
        job.status="error"; job.error=String(p.error||"video nahi mili").slice(0,200);
        return sendJson(res,200,{ok:true});
      }
      if(parts2[3]==="clipfile"){
        const data=await readBody(req,60*1024*1024);
        const dir=path.join(JOBS_DIR,"ytjob-"+job.id); fs.mkdirSync(dir,{recursive:true});
        job.file=path.join(dir,"clip.mp4"); fs.writeFileSync(job.file,data);
        job.status="done"; job.result={download:"/yt/job/"+job.id+"/download"};
        return sendJson(res,200,{ok:true});
      }
      if(parts2[3]==="audio"){
        const title=decodeURIComponent(req.headers["x-yt-title"]||"");
        const dur=parseInt(req.headers["x-yt-duration"]||"0",10)||0;
        const data=await readBody(req,40*1024*1024);
        try{
          const fd=new FormData(); fd.append("file",new Blob([data]),"a.mp3");
          fd.append("model","whisper-large-v3-turbo"); fd.append("response_format","verbose_json");
          fd.append("timestamp_granularities[]","segment");
          const gr=await fetch("https://api.groq.com/openai/v1/audio/transcriptions",{method:"POST",headers:{Authorization:"Bearer "+GROQ_API_KEY},body:fd});
          const gj=await gr.json().catch(()=>null);
          if(!gr.ok||!gj||!gj.segments)throw new Error("transcript nahi bana");
          const segs=gj.segments.map(s=>({start:Math.round(s.start),end:Math.round(s.end),text:String(s.text||"").trim()})).filter(s=>s.text);
          /* poori video: lambi transcript ho to shuru/beech/aakhir sab se barabar hisse lo, sirf shuru nahi */
          let useSegs=segs;
          const totalChars=segs.reduce((a,s)=>a+s.text.length+12,0);
          if(totalChars>24000){
            const step=totalChars/24000;useSegs=[];let acc=0;
            for(const sg of segs){acc+=sg.text.length+12;if(acc>=step){useSegs.push(sg);acc=0}}
          }
          const lines=useSegs.map(s=>"["+s.start+"-"+s.end+"] "+s.text).join("\n");
          const prompt="Tum viral short-form reel expert ho. Neeche poori YouTube video ki transcript hai timestamps ke saath, shuru se aakhir tak. POORI video gaur se parho. Boring hissay, dohraai hui baatein aur khaali baatein hata do. Do cheezein banao:\n1) clips: video mein bolay janay walay har zaroori point par 5 se 8 alag viral clips — kuch shuru se, kuch beech se, kuch aakhir se, poori video mein phailay huay. Har clip 20-45 second, baat mukammal, pehle 2 second mein zor daar hook.\n2) reel: poori video se EK hi 30-50 second ki interesting reel ka plan — 5 ya 6 sab se achay hissay chuno, har hissa 5-10 second, har hissay mein baat mukammal ho (kahani adhoori na rahe, jo baat shuru ho us ka matlab poora ho). Pehla hissa sab se zor daar hook ho jo insan ko dekhne par majboor kare, phir baaki hissay is tartib mein ke dekhne walay ko poora message sahi samajh aaye. Kul lambai 30-50 second.\nSirf JSON object do, koi aur text nahi: {\"clips\":[{\"start\":12,\"end\":48,\"title\":\"Roman Urdu hook title\",\"why\":\"kyun viral hoga\",\"score\":92}],\"reel\":[{\"start\":12,\"end\":20}]}\n\nTranscript:\n"+lines;
          let clips=[],reelSegs=[];
          for(let attempt=0;attempt<2&&!clips.length;attempt++){
            try{
              const ai=await aiChat([{role:"user",content:attempt?prompt+"\n\nKHAS: sirf JSON object, pehla harf { aur aakhri } ho, koi text nahi.":prompt}]);
              const obj=JSON.parse((String(ai).match(/\{[\s\S]*\}/)||["{}"])[0]);
              clips=Array.isArray(obj.clips)?obj.clips:[];
              if(Array.isArray(obj.reel))reelSegs=obj.reel;
            }catch(e){clips=[]}
          }
          clips=clips.filter(c=>c&&isFinite(c.start)&&isFinite(c.end)&&c.end>c.start)
            .map(c=>{let st=Math.max(0,Math.round(c.start)),en=Math.min(dur||9999,Math.round(c.end));
              if(en-st<15)en=Math.min(dur||en+15,st+30); if(en-st>60)en=st+60;
              return {start:st,end:en,title:String(c.title||"Viral clip").slice(0,80),why:String(c.why||"").slice(0,120),score:Math.min(99,Math.max(50,Math.round(c.score||80)))}})
            .filter((c,i,a)=>!a.slice(0,i).some(o=>Math.abs(o.start-c.start)<20))
            .sort((a,b)=>b.score-a.score).slice(0,8).sort((a,b)=>a.start-b.start);
          if(!clips.length){
            /* backup: transcript ke sab se mazboot hisse khud chuno */
            const scored=segs.map((sg,i)=>({i,score:sg.text.length+(/[!?]/.test(sg.text)?40:0)+(/\b(never|always|secret|truth|allah|love|fear|death|life|money|success)\b/i.test(sg.text)?30:0)}))
              .sort((a,b)=>b.score-a.score);
            const picked=[];
            for(const sc of scored){
              const sg=segs[sc.i]; if(picked.some(p=>Math.abs(p.start-sg.start)<90))continue;
              picked.push({start:sg.start,end:Math.min(dur||sg.start+40,sg.start+38),title:sg.text.slice(0,60),why:"Mazboot hook wala hissa",score:85});
              if(picked.length>=8)break;
            }
            clips=picked.sort((a,b)=>a.start-b.start);
          }
          if(!clips.length)throw new Error("viral clips nahi mile");
          reelSegs=(reelSegs||[]).filter(x=>x&&isFinite(x.start)&&isFinite(x.end)&&x.end>x.start).slice(0,6)
            .map(x=>({start:Math.max(0,Math.round(x.start)),end:Math.min(dur||9999,Math.round(x.end))}));
          if(reelSegs.length<3)reelSegs=clips.slice(0,5).map(c=>({start:c.start,end:Math.min(c.end,c.start+9)}));
          job.status="done"; job.result={title,duration:dur,clips,reel:reelSegs,segments:segs.slice(0,600)};
        }catch(e){job.status="error";job.error=String(e&&e.message||e).slice(0,200)}
        return sendJson(res,200,{ok:true});
      }
      return sendJson(res,404,{error:"not found"});
    }


    if (req.method === "POST" && url.pathname === "/quran-export") {
      if (!checkKey(req)) return sendJson(res, 401, { error: "unauthorized (x-lafzo-key)" });
      const raw = await readBody(req, 5 * 1024 * 1024);
      let meta; try { meta = JSON.parse(raw.toString("utf8")); } catch (e) { return sendJson(res, 400, { error: "invalid JSON" }); }
      if (!meta || !Array.isArray(meta.words) || !meta.words.length) return sendJson(res, 400, { error: "words[] chahiye" });
      if (!Array.isArray(meta.groups) || !meta.groups.length || meta.groups.length > 60) return sendJson(res, 400, { error: "groups sahi nahi" });
      if (!Array.isArray(meta.scenes) || meta.scenes.length > 40) return sendJson(res, 400, { error: "scenes zyada hain" });
      for (const sc of meta.scenes) {
        if (!sc || (sc.kind !== "video" && sc.kind !== "img") || !SCENE_EXTS[String(sc.ext || "").toLowerCase()])
          return sendJson(res, 400, { error: "scene kind/ext sahi nahi" });
        sc.ext = String(sc.ext).toLowerCase();
      }
      if (!(+meta.duration > 0) || +meta.duration > MAX_DURATION_S) return sendJson(res, 400, { error: "duration limit " + MAX_DURATION_S + "s" });
      /* v387: ratio user ki marzi — pehle zabardasti 9:16 kar dete thay, ratio change cloud par asar hi nahi karta tha */
      meta.settings = Object.assign({}, meta.settings || {}, { quality: "1080" });
      if (!["9:16", "16:9", "1:1"].includes(meta.settings.aspect)) meta.settings.aspect = "9:16";
      if (!meta.style) meta.style = {};
      meta.style.layout = "quran";
      const job = newJob(meta, "quran");
      job.status = "awaiting_uploads";
      log("quran job created", job.id, "words", meta.words.length, "groups", meta.groups.length, "scenes", meta.scenes.length);
      return sendJson(res, 200, { jobId: job.id, status: job.status });
    }
    if (req.method === "PUT" && parts[0] === "quran-export" && (parts[2] === "audio" || parts[2] === "scene")) {
      if (!checkKey(req)) return sendJson(res, 401, { error: "unauthorized (x-lafzo-key)" });
      const job = loadJob(parts[1]);
      if (!job || job.kind !== "quran") return sendJson(res, 404, { error: "job nahi mila" });
      if (job.status !== "awaiting_uploads") return sendJson(res, 409, { error: "upload ka waqt guzar gaya (" + job.status + ")" });
      let dest, key;
      if (parts[2] === "audio") { dest = quranPaths(job.id).audio; key = "audio"; }
      else {
        const i = parseInt(parts[3], 10);
        const sc = (job.meta.scenes || [])[i];
        if (!sc) return sendJson(res, 400, { error: "scene number ghalat" });
        dest = scenePath(job.id, i, sc.ext); key = "scene" + i;
      }
      const maxBytes = MAX_UPLOAD_MB * 1024 * 1024;
      const len = parseInt(req.headers["content-length"] || "0", 10);
      if (len > maxBytes) return sendJson(res, 413, { error: "file bari hai (max " + MAX_UPLOAD_MB + "MB)" });
      const ws = fs.createWriteStream(dest);
      let size = 0, tooBig = false;
      req.on("data", (c) => { size += c.length; if (size > maxBytes) tooBig = true; });
      req.pipe(ws);
      ws.on("finish", () => {
        if (tooBig) { try { fs.unlinkSync(dest); } catch (e) {} return sendJson(res, 413, { error: "file bari hai" }); }
        job.uploads[key] = size;
        log("quran upload", job.id, key, (size / 1048576).toFixed(1) + "MB");
        return sendJson(res, 200, { ok: true, key, bytes: size });
      });
      ws.on("error", () => sendJson(res, 500, { error: "upload failed" }));
      return;
    }
    if (req.method === "POST" && parts[0] === "quran-export" && parts[2] === "start") {
      if (!checkKey(req)) return sendJson(res, 401, { error: "unauthorized (x-lafzo-key)" });
      const job = loadJob(parts[1]);
      if (!job || job.kind !== "quran") return sendJson(res, 404, { error: "job nahi mila" });
      if (job.status !== "awaiting_uploads") return sendJson(res, 409, { error: "pehle se shuru hai (" + job.status + ")" });
      if (!job.uploads.audio) return sendJson(res, 400, { error: "audio upload nahi hui" });
      const missing = (job.meta.scenes || []).map((_, i) => i).filter((i) => !job.uploads["scene" + i]);
      if (missing.length) return sendJson(res, 400, { error: "scene upload adhoori: " + missing.join(",") });
      job.status = "queued"; queue.push(job); pumpQueue();
      return sendJson(res, 200, { jobId: job.id, status: job.status });
    }
    if (req.method === "GET" && parts[0] === "quran-export" && parts[1] && !parts[2]) {
      const job = loadJob(parts[1]);
      if (!job || job.kind !== "quran") return sendJson(res, 404, { error: "job nahi mila" });
      return sendJson(res, 200, { jobId: job.id, status: job.status, progress: job.progress,
        error: job.error, duration: job.duration, renderMs: job.renderMs,
        outputBytes: job.outputBytes, downloadUrl: job.status === "done" ? job.downloadUrl : null });
    }
    if (req.method === "GET" && parts[0] === "quran-export" && parts[2] === "download") {
      const job = loadJob(parts[1]);
      if (!job || job.kind !== "quran") return sendJson(res, 404, { error: "job nahi mila" });
      if (job.status !== "done") return sendJson(res, 409, { error: "abhi tayyar nahi (" + job.status + ")" });
      const p = quranPaths(job.id);
      const _qf = job.outFile || p.out;
      const st = fs.statSync(_qf);
      const _qtr = !!(job.meta && job.meta.settings && job.meta.settings.transparent);
      res.writeHead(200, Object.assign({ "Content-Type": _qtr ? "video/webm" : "video/mp4", "Content-Length": st.size,
        "Content-Disposition": 'attachment; filename="quran-' + (_qtr ? "captions-transparent-overlay-" : "reel-") + job.id + (_qtr ? ".webm" : ".mp4") + '"' }, CORS_HEADERS));
      return fs.createReadStream(_qf).pipe(res);
    }

    if (req.method === "POST" && url.pathname === "/export") {
      if (!checkKey(req)) return sendJson(res, 401, { error: "unauthorized (x-lafzo-key)" });
      const raw = await readBody(req, 5 * 1024 * 1024);
      let meta;
      try { meta = JSON.parse(raw.toString("utf8")); }
      catch (e) { return sendJson(res, 400, { error: "invalid JSON" }); }
      if (!meta || !Array.isArray(meta.words) || !meta.words.length) {
        return sendJson(res, 400, { error: "words[] chahiye (kam se kam 1 lafz)" });
      }
      if (meta.words.length > 5000) return sendJson(res, 400, { error: "zyada lafz (max 5000)" });
      const job = newJob(meta);
      log("job created", job.id, "words", meta.words.length, "layout", (meta.style || {}).layout || "phrase");
      if (meta.settings && (meta.settings.green || meta.settings.transparent)) {
        // Green export: video nahi chahiye — color background se render
        job.status = "queued";
        queue.push(job);
        pumpQueue();
        return sendJson(res, 200, { jobId: job.id, uploadUrl: null, status: job.status, note: "green/transparent — no video upload needed" });
      }
      return sendJson(res, 200, { jobId: job.id, uploadUrl: "/export/" + job.id + "/video", status: job.status });
    }

    if (req.method === "PUT" && parts[0] === "export" && parts[2] === "video") {
      if (!checkKey(req)) return sendJson(res, 401, { error: "unauthorized (x-lafzo-key)" });
      const id = parts[1];
      const job = loadJob(id);
      if (!job) return sendJson(res, 404, { error: "job nahi mila" });
      if (job.status !== "awaiting_video") return sendJson(res, 409, { error: "video pehle se mil gayi (status " + job.status + ")" });
      const maxBytes = MAX_UPLOAD_MB * 1024 * 1024;
      const len = parseInt(req.headers["content-length"] || "0", 10);
      if (len > maxBytes) return sendJson(res, 413, { error: "video bari hai (max " + MAX_UPLOAD_MB + "MB)" });
      const p = jobPaths(id);
      const ws = fs.createWriteStream(p.video);
      let size = 0, tooBig = false;
      req.on("data", (c) => { size += c.length; if (size > maxBytes) tooBig = true; });
      req.pipe(ws);
      ws.on("finish", () => {
        if (tooBig) { try { fs.unlinkSync(p.video); } catch (e) {} job.status = "error"; job.error = "video bari hai"; return sendJson(res, 413, { error: "video bari hai (max " + MAX_UPLOAD_MB + "MB)" }); }
        job.status = "queued";
        queue.push(job);
        log("video uploaded", id, (size / 1048576).toFixed(1) + "MB");
        pumpQueue();
        return sendJson(res, 200, { status: job.status, jobId: id });
      });
      ws.on("error", (e) => { job.status = "error"; job.error = "upload failed"; return sendJson(res, 500, { error: "upload failed" }); });
      return;
    }

    if (req.method === "GET" && parts[0] === "export" && parts[1] && !parts[2]) {
      const job = loadJob(parts[1]);
      if (!job) return sendJson(res, 404, { error: "job nahi mila" });
      return sendJson(res, 200, {
        jobId: job.id, status: job.status, progress: job.progress,
        error: job.error, duration: job.duration, renderMs: job.renderMs,
        outputBytes: job.outputBytes, downloadUrl: job.status === "done" ? job.downloadUrl : null,
      });
    }

    if (req.method === "GET" && parts[0] === "export" && parts[2] === "download") {
      const job = loadJob(parts[1]);
      if (!job) return sendJson(res, 404, { error: "job nahi mila" });
      if (job.status !== "done") return sendJson(res, 409, { error: "abhi tayyar nahi (status " + job.status + ")" });
      const p = jobPaths(job.id);
      const _sf = job.outFile || p.out;
      const st = fs.statSync(_sf);
      const _tr = !!(job.meta && job.meta.settings && job.meta.settings.transparent);
      res.writeHead(200, Object.assign({
        "Content-Type": _tr ? "video/webm" : "video/mp4",
        "Content-Length": st.size,
        "Content-Disposition": 'attachment; filename="lafzo-export-' + job.id + (_tr ? '.webm' : '.mp4') + '"',
      }, CORS_HEADERS));
      return fs.createReadStream(_sf).pipe(res);
    }

    return sendJson(res, 404, { error: "not found" });
  } catch (e) {
    log("request error", e && e.message);
    if (!res.headersSent) return sendJson(res, 500, { error: "server error" });
  }
});

server.listen(PORT, () => {
  log("Lafzo Server Export " + VERSION + " listening on :" + PORT,
    "| key:", EXPORT_KEY ? "required" : "not set (dev mode)",
    "| maxUpload:", MAX_UPLOAD_MB + "MB", "| maxDuration:", MAX_DURATION_S + "s",
    "| maxConcurrent:", MAX_CONCURRENT);
  recoverJobsOnStartup(); /* v390 */
});
