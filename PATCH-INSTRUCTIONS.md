# Lafzo Server Export — Client Patch Instructions (Phase 1)

> **Builder ke liye:** ye patch `client-patch.js` ko `index.html` mein lagata hai.
> Preview file ko HAATH SE edit mat karo — artifact workflow se lagao, phir
> preview + mobile/desktop verify karo, aur push SIRF user ki "haan" ke baad.
> **Live site / GitHub push is patch ka hissa NAHI hai.**

## Kya karta hai ye patch

Export ka flow badal jata hai — user ka faisla (2026-12-11 04:09 PKT):

```
Export dabao
  → 1. SERVER try karo (Cloud Run — endpoints tartib se)
  → 2. Server done = file download, kaam khatam
  → 3. Server fail/timeout = user ko SAAF message:
       "Server export nahi ho rahi, yahan se kar lo"
       phir LOCAL export khud-ba-khud shuru (LAST RESORT backup)
  → 4. User ki video KISI HAAL mein export hoti hai
```

Priority: **Cloud Run → Local** (Phase 2 mein: Cloud Run → Oracle → Local —
sirf `endpoints` list mein ek line add karni hai, logic wahi).

**Server set nahi hai** (URL khaali / `PASTE-YOUR...`) to chup-chaap local
chalta hai — koi error NAHI. Error message SIRF tab jab configured server
try hua aur fail hua.

## Anchor 1 — snippet paste karo (line ~5983 se pehle)

File: `~/workspace/ts-spaces/animated-caption-studio/index.html`
(dheyaan: fix pass ke baad line numbers badal gaye hain — anchor TEXT se dhoondo,
line number se nahi.)

`client-patch.js` ka POORA content is line se JUST PEHLE paste karo:

```js
async function exportVideo(green,bgColor){
```

Matlab snippet `exportVideo` ki definition se pehle aaye. Snippet mein
`window.ACS_SERVER_EXPORT` config + `acsTryServerExport` + helpers hain.

## Anchor 2 — exportVideo ke shuru mein call lagao

`exportVideo` ke andar, is block ke BEECH mein call insert karo:

```js
async function exportVideo(green,bgColor){
  if(state.exporting)return;
  if(!captionsGuard())return;
  // ↓↓↓ YAHAN INSERT KARO ↓↓↓
  if(window.acsTryServerExport){
    try{
      var srv=await window.acsTryServerExport({green:green});
      if(srv&&srv.done)return; // server export complete — local nahi chahiye
    }catch(e){ /* server fail -> neeche local export chalega */ }
  }
  // ↑↑↑ YAHAN TAK ↑↑↑
  if(!window.VideoEncoder&&(!window.MediaRecorder||!cv.captureStream)){
```

**Kyun yahan?** `captionsGuard()` ke baad (captions lazmi hain) aur
VideoEncoder check se PEHLE — taaki server export un browsers par bhi
chale jin mein VideoEncoder nahi hai. `state.exporting=true` se pehle hai,
is liye local flow ki state kharab nahi hoti.

## Anchor 3 — deploy ke baad URL + key bharo

`window.ACS_SERVER_EXPORT` mein:

```js
endpoints: [
  { name: "Cloud Run", url: "https://lafzo-export-XXXX-uc.a.run.app" }, // asli URL
],
key: "wohi-EXPORT_KEY-jo-deploy-mein-di", // agar server par EXPORT_KEY set hai
```

Testing ke liye URL `localStorage` se bhi override ho sakta hai:
`localStorage.setItem("acsServerUrl", "https://...")`.

## Verify karna (preview par, phone + desktop)

1. **Server set nahi:** Export dabao → local export waisi hi chale, koi
   server error/message NA aaye.
2. **Server set + chal raha:** Export dabao → status mein "Server par
   upload/render ho raha hai… %" dikhe → file download ho, naam
   `video-with-captions-<stamp>.mp4`, Export History mein record ho.
3. **Server set + band (ghalat URL):** Export dabao → status mein SAAF
   "Server export nahi ho rahi, yahan se kar lo" dikhe → phir local
   export khud shuru ho aur complete ho.
4. **Green export:** green dabao → server se green MP4 aaye (video upload
   nahi hota), ya fail ho to local green chale.
5. **Demo mode (bina video):** server skip ho, local demo export chale.

## Note — CapCut overlay wale fix se takrao

Isi waqt ek alag fix pass mein export progress ka CapCut-style overlay
(`acsExpOverlayShow()`) ban raha hai. Agar wo pehle lag jaye to patch
lagate waqt check karo ke `$("expProgBar")` / `$("expStatus")` abhi bhi
progress dikhate hain ya overlay ke apne hooks hain — zaroorat pade to
`acsServerSetProgress()` mein overlay ke hooks bhi update karo. Dono
kaam ek saath test karo, alag-alag nahi.
