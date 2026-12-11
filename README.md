# Lafzo Server Export — Phase 1 (Railway Free tier, NO card)

> **Status: tayyar — deploy nahi hua.** Server code Railway ke liye adapt ho
> gaya, local test pass hue (1-CPU par bhi — Railway Free = 1 vCPU, 0.5GB RAM).
> Deploy user ko khud karna hai (uske GitHub account se Railway signup —
> **card NAHI chahiye**). **Koi paid service nahi — sirf free tier.**
> User ka rule: **"Jab earning aaye hi tab paid ki taraf jayenge."**
>
> **Host pick — Railway Free.** Kyun (11 Dec 2026 ko live docs/pricing se
> verify kiya):
> - **Railway Free: $0/month, $5 usage credits, NO card** (railway.com/pricing).
>   1 vCPU / 0.5GB RAM per service, GitHub se deploy, custom Dockerfile,
>   free `*.up.railway.app` domain, 5–10 min idle ke baad sleep, request par
>   wake. 1-CPU par measure kiya: 13.8s video 35s mein render, ffmpeg peak
>   RSS 265MB + Node ~65MB = ~330MB < 512MB — **fits**.
> - **Hugging Face Spaces Docker: FREE NAHI RAHA** (HF ke apne docs, 11 Dec
>   2026): "Gradio and Docker Spaces run on compute and require a paid plan
>   to create: PRO for personal accounts." Docker Space banane ke liye PRO
>   ($9/month) chahiye — card-free option khatam.
> - **Render Free: 512MB RAM theek hai, lekin 0.1 CPU** — 1080p render
>   10x slow hoga, server ka ffmpeg timeout (200s) cross karega. Naamumkin.
> - **Fly.io Free: sirf 7 din, $1 credit** (Nov 2026 relaunch) — card ke
>   baghair machine 5 min ke baad band. Production ke liye nahi.
> - **Google Cloud Run: card lazmi** (billing account ke baghair free tier
>   bhi nahi milta). Blocked — paid option ke tor par neeche dekho.
> - **Oracle Always Free: card lazmi** (signup par verification hold).
>   Blocked — paid/VM option ke tor par neeche dekho.
>
> Matlab: **card-free production ke liye Railway hi ek viable option hai.**
> Uske limits (sleep/wake, $5/month) is workload ke liye kaafi hain —
> neeche cost section dekho.

## 1. Kya ban gaya

Folder: `~/workspace/lafzo-server-export/`

| File | Kaam |
|---|---|
| `server.js` | Zero-dependency Node server. `POST /export` (job banao) → `PUT /export/:id/video` (video upload) → `GET /export/:id` (status poll) → `GET /export/:id/download` (MP4). `GET /health` bhi hai. |
| `ass.js` | Captions JSON → ASS subtitles. Client (`drawCaptions`) ka mirror: har lafz apni timing par fade-in, keyword accent rang, layouts: phrase / stacked / twoline / duo / quran (exact 3-line Quran pattern: script word + huge keyword + neeche line). |
| `fonts.js` | App ke 27 Google Fonts ka map + fallback (DejaVu Sans). |
| `Dockerfile` | node:20-slim + ffmpeg + 34 font files (Google Fonts repo se, OFL/Apache — free). Railway $PORT env deta hai, server usi par sunta hai. |
| `railway.toml` | Railway config: Dockerfile build, `/health` healthcheck, restart on failure, 1 replica. |
| `client-patch.js` | App mein lagane wala snippet — **pehle se LIVE hai (v71)** placeholders ke saath. App pehle server try karti hai, fail ho to local export + saaf message. |
| `PATCH-INSTRUCTIONS.md` | Patch lagane ke exact anchors + verify checklist. |
| `test/` | 2 sample captions (stacked + quran) + green test + `test-export.sh` runner. |

**Render pipeline (ffmpeg):** 1080×1920 (aspect ke mutabiq), 30fps fixed,
libx264 VBR `crf 18, maxrate 12M` (client ka variable-bitrate jaisa),
`yuv420p` limited range (phone-safe — `yuvj420p` fix kiya gaya),
AAC 192k 48kHz stereo, `+faststart`. Audio: original (loudnorm opt-in).
Green export: bina video, color background + silent AAC track.
Limits: video max 200MB / 120s, ek waqt mein 1 render, jobs 1 ghante baad delete.

**Fallback logic (user ka faisla):** Export → pehle SERVER → server fail/
timeout ho to user ko SAAF message **"Server export nahi ho rahi, yahan se
kar lo"** → phir LOCAL export khud-ba-khud (LAST RESORT). User ki video kisi
haal mein export hoti hai. Priority list: **Railway → Local**.
Phase 2 mein Oracle beech mein: Railway → Oracle → Local (sirf `endpoints`
list mein ek line).

## 2. Test results

Source video: Quran reference 13.82s, 1080×1920, 30fps, H.264+AAC.

| Test | Natija | Wall time |
|---|---|---|
| TEST 1 — stacked / Creator Blue | **PASS** — 1080×1920, 30fps, yuv420p, AAC 48kHz, 2 streams, 7.6MB | 23.8s |
| TEST 2 — quran / Quran Gulshaan | **PASS** — wahi checks, 7.7MB | 25.2s |
| TEST 3 — green screen (bina video) | **PASS** — 1080×1920, 30fps, yuv420p, 10.5s | 7.3s |

Frames aankh se check kiye: Creator Blue (cyan keyword, stacked lines),
Quran Gulshaan (red script "Jo"/orange "Aur" + huge white keyword + neeche
line), green screen — sab client jaisa dikhta hai. (Test source video mein
pehle se captions burned hain, is liye frames mein source ke captions bhi
naz dikhte hain — wo source ka hissa hai, bug nahi.)

**Fix kiye gaye bugs:** (1) `yuvj420p` → `yuv420p` (libass full-range deta
hai; `scale=in_range=pc:out_range=tv` se limited range wapas). (2) Green
mode mein `[1:a]` ghalat tha — anullsrc input ab har bina-awaz case mein
lagta hai.

### 1-CPU test (Railway Free ka exact size — 11 Dec 2026, taskset -c 0)

| Cheez | Measured |
|---|---|
| 13.8s video render, 1 CPU | **35s wall** (4 cores par 24s thi — render zyada parallel nahi) |
| ffmpeg peak RSS | **265 MB** |
| Node server RSS (idle) | ~65 MB |
| **Total render ke waqt** | **~330 MB < 512 MB limit — FITS** (headroom ~180MB) |
| 60s video ka andaaza | ~150s render (linear) — server timeout (duration×10+60s) ke andar |

**Docker image build is box par test NAHI hua** (docker nahi hai) — pehli
baar Railway ke builder se banega. Dockerfile minimal/standard hai; fonts
ke 34 URLs alag se verify kar liye (31 pehli baar mein OK, 3 ke sahi paths
dhoond kar fix kiye: ShadowsIntoLight.ttf, BricolageGrotesque[opsz,wdth,wght].ttf,
apache/luckiestguy). Railway Free build timeout 10 min hai — is build ka
andaaza 3–6 min (apt-get ffmpeg + 34 font downloads).

## 3. Deploy — user ko kya karna hai (step by step, Railway)

Sirf **GitHub account** chahiye (developer-shani — wahi jismein Lafzo app
hai). **Card NAHI chahiye. Koi billing nahi.**

### Step 1 — Railway account (user khud, ~3 min)
1. https://railway.com kholo → **"Start a New Project"** → **"Login with
   GitHub"** → developer-shani GitHub account se authorize karo.
2. Koi card nahi mangega. Free plan ($5/month usage credits) auto milega.
   (Naye accounts ko pehle 30 din ek trial bhi milta hai — $5 one-time credit,
   thodi zyada limits ke saath.)

### Step 2 — Repo se deploy karo (~5 min + build)
1. Railway dashboard → **New Project** → **"Deploy from GitHub repo"** →
   repo chuno: **`developer-shani/lafzo-server-export`** (public repo).
2. Railway khud Dockerfile detect karega (`railway.toml` bhi hai) aur build
   shuru karega. Build ~3–6 min lagega.
3. Build pass ho to service **"Active"** dikhegi. Koi error ho to build logs
   mein dekho (fonts download ya apt-get ki wajah se ho sakta hai).

### Step 3 — EXPORT_KEY set karo (~1 min)
1. Service → **Variables** tab → **New Variable**:
   - `EXPORT_KEY` = ek random key (apne PC/phone par banao:
     `openssl rand -hex 16` — ya koi lamba random password).
   - Yehi key app ke client patch mein bhi dalni hai (Step 5).
2. Variable save karte hi service redeploy hogi (~1 min).

### Step 4 — Public domain lo + health check karo (~2 min)
1. Service → **Settings** → **Networking** → **"Generate Domain"** dabao.
2. URL milegi kuch aisi: `https://lafzo-server-export-xxxx.up.railway.app`
3. Check karo (browser ya curl):
   ```bash
   curl https://lafzo-server-export-xxxx.up.railway.app/health
   # {"ok":true,"version":"1.1.0-railway","jobs":0,"rendering":0,...}
   ```

### Step 5 — App mein URL lagao (Muse karega, user ki haan ke baad)
`index.html` ke `ACS_SERVER_EXPORT` mein:
- endpoint: `{ name: "Railway", url: "https://lafzo-server-export-xxxx.up.railway.app" }`
- `key`: wahi EXPORT_KEY jo Step 3 mein set ki.
Phir push (v72) + live verify: Studio se ek chhoti video export karo —
server render honi chahiye, local fallback nahi.

### Step 6 — Test render verify karo
`test/test-export.sh` ko Railway URL ke saath chalao (script mein
`BASE_URL` env hai) — stacked + quran dono test pass hone chahiye,
output 1080×1920, 30fps, yuv420p.

## 4. Cost estimate (Railway metered rates, railway.com/pricing se — 11 Dec 2026)

Rates: CPU **$0.00000772/vCPU-s**, Memory **$0.00000386/GB-s**,
Egress **$0.05/GB**. Free plan: **$5/month** usage credits, no card.

Measured (1-CPU): 13.8s video ≈ 35 vCPU-s. 60s video ≈ 150 vCPU-s.

| Video length | Cost/render (andaaza) | $5 free credit mein kitne/month |
|---|---|---|
| ~14s | ~$0.0007 | ~7,000 |
| 30s | ~$0.0015 | ~3,300 |
| 60s | ~$0.003 | ~1,600 |

**Matlab: 500–1,000 renders/month aaram se $5 free credit ke andar hain**
(andaaza $1–2/month mixed use par). Free credit khatam ho to (card nahi
hai to) service ruk jayegi — next month phir $5 milega. Koi bill nahi aayega.

**⚠️ EK ZAROORI BAAT — service ko jagta mat rakho:** Railway memory ka
bill tab bhi lagata hai jab container jag raha ho (chahe render na ho).
0.5GB × 24/7 jagna ≈ $5/month — poora free credit sirf idle memory mein
khatam ho jayega. **Is liye koi uptime-pinger / keep-alive NAHI lagana.**
Service 5–10 min idle ke baad khud sleep karegi, request aate hi wake hogi
(~10–30s — client ka 60s timeout sambhal leta hai). Ye by design hai.

**Cloud Run (paid option) ka comparison:** free tier 180,000 vCPU-s/month,
uske baad ~$0.01 per 60s render. Railway se mehnga, lekin 1GB+ RAM aur
lambi renders ke liye behtar. Card chahiye — is liye abhi blocked.

## 5. SAB SE BARA CAVEAT — slow net par server export faida nahi dega

Server ko **poori source video upload** karni parti hai. User ki net
~9–11 KB/s par:
- 13MB video ≈ 20 min upload, 50MB video ≈ 75 min upload.
- Client ka upload timeout 10 min hai — is se zyada lage to upload fail
  hoga aur **fallback local export** chalega (message ke saath).

**Matlab: server export sirf WiFi/achi net par faida dega.** Slow mobile
data par local export hi behtar hai — aur wahi hoga (fallback automatic
hai). Ye koi bug nahi, physics hai — user ko ye baat saaf batani hai.

## 6. Paid options (verify kiye hue, user ko batane ke liye)

User ka rule: earning aane tak paid nahi. Ye sirf maloomat ke liye hain.

| Option | Price (verify kiya) | Kya milega |
|---|---|---|
| **Google Cloud Run** (beyond free tier) | Free tier: 180,000 vCPU-s, 360,000 GiB-s, 2M requests/month (card ke baad). Uske baad CPU $0.000024/vCPU-s + memory $0.0000025/GiB-s → **~$0.01 per 60s render** (cloud.google.com/run/pricing, 11 Dec 2026). | 1 vCPU/1GiB, no sleep (min-instances 0 par bhi cold start), behtareen reliability. Card + billing account lazmi. |
| **Hetzner Cloud CX23** (cheap VPS) | **~€4–6/month** (hetzner.com/cloud se final confirm karna hai — 2026 sources mein €3.79–€5.99 conflict hai, entry plan ab CX23 hai). 2 vCPU, 4GB RAM, 40GB NVMe, 20TB traffic. | Apna server — Docker chalao, koi sleep nahi, 1-CPU se 2x tez renders, ~unlimited renders. Card chahiye. |
| **Railway Hobby** | **$5/month** (includes $5 usage) — Pro $20/month (includes $20 usage). (railway.com/pricing, 11 Dec 2026.) | Free wali limits khatam: zyada RAM/CPU, no sleep option, priority. Sirf tab jab $5 free credit kam parne lage. |
| **Hugging Face PRO** | **$9/month** (hf.co/pricing) | Docker Space + CPU Basic (2 vCPU, 16GB) — Railway se zyada RAM, lekin $9/month card ke saath. |
| **Oracle Always Free** | $0 (2 OCPUs / 12GB Ampere A1) — **lekin signup par card lazmi** (verification hold). | Hamesha-free VM, koi sleep nahi. Card block ki wajah se abhi nahi. |

## 7. Phase 2 (Oracle Always Free VM) ke liye kya tayyar hai

- Client patch mein `endpoints` list hai — Oracle URL ek line mein add hoga,
  priority ban jayegi: **Railway → Oracle → Local**.
- Server code mein koi Railway-specific cheez nahi hai (sirf `$PORT` env) —
  wahi code + Dockerfile Oracle VM par bhi chalega (docker run ya systemd).
  Oracle par ffmpeg + fonts install karne honge (Dockerfile ke steps).
- Oracle ka kaam tab karna hai jab Railway deploy ho jaye aur user kahe —
  pehle ek method (Railway) live ho, phir dusra. Oracle signup ke liye
  card chahiye — user ko wo step khud karna hoga.

## 8. Known limitations (Phase 1, imaandari se)

- **Animations nahi:** pop/scale/slide/typewriter/gradient/glow/underline
  server par nahi bante — per-word fade + static colours hain. Layout,
  fonts, sizes, position client jaisi hai.
- **Word positioning estimate hai:** lafz ki chaudi ka andaza lagaya jata
  hai (font metrics ka conservative estimate) — visual test mein spacing
  saaf thi, overlap nahi. Bohat lambi line ho to font auto-chhota hota hai.
- **Quran generator ka alag export** (line ~12143 wala, SFX mix) is Phase 1
  mein nahi — sirf Studio export (`exportVideo`) ka server rasta banaya hai.
  Quran generator ke liye server ko SFX mix + scene images bhi chahiye honge
  (Phase 2 ka kaam).
- **Security halki hai:** `EXPORT_KEY` sirf casual abuse rokta hai (key
  client JS mein nazar aati hai). Asli auth (Firebase Auth token verify)
  Phase 2 mein aayega. Tab tak key ko public mat karo.
- **Docker image build untested** (is box par docker nahi) — pehla build
  Railway ke builder par hoga; fonts ke URLs verify hain.
- **Sleep/wake:** 5–10 min idle ke baad service sleep karti hai; pehli
  request par wake ~10–30s lagta hai (client 60s timeout ke andar). Agar
  pehli request timeout ho jaye to client local fallback chala dega —
  dobara try karne par server jag chuka hoga.
- **Free plan limits:** 1 project, 3 services, 0.5GB volume (hamein nahi
  chahiye — jobs ephemeral hain, 1 ghante mein delete), 4GB build image
  limit, 10-min build timeout. 200MB upload Railway ke proxy se guzarta
  hai — pehli baar test karna hoga.
