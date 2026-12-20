// 1.4.15 caption overlay fix: sequential fade, purani line agli se pehle fade out mukammal (crossfade khatam) Arabic+Roman+Studio
// Lafzo Server Export — captions JSON -> ASS subtitles
// Client (index.html drawCaptions) ka server-side mirror:
//  - v310 SUKOON: har lafz bolne se 0.18s pehle halka ubharta hai,
//    naram fade (chhota .55s / script .65s / keyword .8s) + halki
//    upar slide (\move) + soft scale + halka blur saaf hota hua;
//    purani line .45s fade-out se ghulti hai — preview/offline jaisa
//  - keyword/accent lafz rang wala, baaki safed (template ke mutabiq)
//  - layouts: phrase (default), stacked, twoline, duo, quran
// v319 Premium styles: gradient/rainbow har harf ke rang se, glow
// rang wala shadow, deep shadow, Dollar Hours outline $ peeche.
// KNOWN DIFFERENCES: typewriter/karaoke sweep nahi, underline nahi.
"use strict";

const { mapFont } = require("./fonts");
const fs = require("fs");
const path = require("path");

const CONNECTORS = { jo: 1, keh: 1, ke: 1, aur: 1, albatta: 1, par: 1, mein: 1, hai: 1, hain: 1, to: 1, ka: 1, ki: 1, ne: 1, se: 1, bhi: 1, hi: 1, or: 1, phir: 1, jab: 1, tab: 1, agar: 1, magar: 1, lekin: 1, ek: 1, is: 1, us: 1, ye: 1, wo: 1, liye: 1, allah: 1 };
const VERB_NEXT = { kar: 1, kare: 1, rakha: 1, rakho: 1, hai: 1, ho: 1, tha: 1, thi: 1, gaya: 1, gayi: 1, deta: 1, deti: 1, liya: 1, diya: 1, raha: 1, rahi: 1 };
const VERB_ONLY = { kar: 1, kare: 1, rakha: 1, rakho: 1, kiya: 1, diya: 1, liya: 1, gaya: 1, gayi: 1 };
const URDU_WORDS = {jo:"جو",keh:"کہ",ke:"کے",albatta:"البتہ",aur:"اور",or:"اور",lekin:"لیکن",magar:"مگر",phir:"پھر",jab:"جب",tab:"تب",agar:"اگر",kyun:"کیوں",kya:"کیا",nahi:"نہیں",bhi:"بھی",hi:"ہی",to:"تو",se:"سے",par:"پر",mein:"میں",ka:"کا",ki:"کی",ko:"کو",ne:"نے",hai:"ہے",hain:"ہیں",tha:"تھا",thi:"تھی",ek:"ایک",is:"اس",us:"اس",ye:"یہ",wo:"وہ",yeh:"یہ",woh:"وہ",liye:"لیے",allah:"اللہ",rab:"رب",dil:"دل",mohabbat:"محبت",sukoon:"سکون",yaqeen:"یقین",sabr:"صبر",shukr:"شکر",dua:"دعا",iman:"ایمان",noor:"نور",rehmat:"رحمت",maghfirat:"مغفرت",jannat:"جنت",duniya:"دنیا",aakhirat:"آخرت",zindagi:"زندگی",mout:"موت",haq:"حق",sach:"سچ",bharosa:"بھروسا",umeed:"امید",khauf:"خوف",taqwa:"تقویٰ",namaz:"نماز",quran:"قرآن",ayat:"آیت",surah:"سورہ",banda:"بندہ",insaan:"انسان",log:"لوگ",waqt:"وقت",din:"دن",raat:"رات",subah:"صبح",shaam:"شام",aaj:"آج",kal:"کل",hamesha:"ہمیشہ",kabhi:"کبھی",sab:"سب",har:"ہر",kuch:"کچھ",bohat:"بہت",zyada:"زیادہ",kam:"کم",acha:"اچھا",bura:"برا",bara:"بڑا",chota:"چھوٹا",naya:"نیا",purana:"پرانا",pehla:"پہلا",aakhri:"آخری",sath:"ساتھ",bina:"بنا",waja:"وجہ",tarah:"طرح",jaisa:"جیسا",aisa:"ایسا",waisa:"ویسا",mera:"میرا",tera:"تیرا",uska:"اس کا",hamara:"ہمارا",tumhara:"تمہارا",apna:"اپنا",khud:"خود",sirf:"صرف",bas:"بس",ab:"اب",zaroor:"ضرور",shayad:"شاید",bilkul:"بالکل"};
function urduWord(t){const k=String(t||"").toLowerCase().replace(/[^a-z]/g,"");return URDU_WORDS[k]||null;}
const SCRIPT_FONTS = { "Great Vibes": 1, Allura: 1, "Pinyon Script": 1, "Alex Brush": 1, "Dancing Script": 1, Sacramento: 1, Parisienne: 1, Caveat: 1, Kalam: 1, "Shadows Into Light": 1, Pacifico: 1 };
const CONDENSED_FONTS = { Anton: 1, "Bebas Neue": 1, Oswald: 1, "Barlow Condensed": 1, "Archivo Black": 1, "Archivo Narrow": 1 };

/* v343: katay Roman lafz (mhrban/szaoar) sahi spelling par — client jaisa map */
const ROMAN_FIX={mhrban:"meharban",nhaiit:"nihayat",szaoar:"sazawar",prordgar:"parwardigar",khda:"khuda",tarif:"tareef",trh:"tarah",rhm:"reham",rhmt:"rehmat",qiamt:"qayamat",malk:"maalik",hakm:"haakim",ibadt:"ibadat",mdd:"madad",mangty:"mangte",sedha:"seedha",rasth:"rasta",dkha:"dikha",inam:"inaam",frmaya:"farmaya",ghzb:"ghazab",gmrah:"gumrah",nazl:"naazil",ktab:"kitaab",hdayt:"hidayat",mtqi:"muttaqi",ghib:"ghaib",nmaz:"namaz",qaim:"qaim",rzq:"rizq",khrch:"kharch",akhart:"aakhirat",iqin:"yaqeen",kamiab:"kamyab",kafr:"kaafir",azab:"azaab",drdnak:"dardnaak",mnafq:"munafiq",fsad:"fasaad",zmin:"zameen",asman:"aasman",aslah:"islaah",krny:"karne",walo:"wale",wqof:"waqoof",janty:"jante",momn:"momin",shitan:"shaitan",akily:"akele",mzaq:"mazaaq",araty:"urate",mhlt:"mohlat",srkshi:"sarkashi",bhtkty:"bhatakte",gmrahi:"gumrahi",khridi:"khareedi",tjart:"tijarat",nfa:"nafa",jlai:"jalai",roshni:"roshni",andhira:"andhera",bhry:"behre",gongy:"goonge",andhy:"andhe",wapsi:"wapsi",barsh:"barish",bjli:"bijli",grj:"garaj",mot:"maut",dr:"dar",qrib:"qareeb",ankhin:"aankhein",achkny:"uchakne",chmk:"chamak",chlty:"chalte",khry:"khare",taqt:"taaqat",smaat:"samaat",bsart:"basarat",qadr:"qaadir",logo:"logo",pida:"paida",bcho:"bacho",bchona:"bichhauna",brsaya:"barsaya",shrik:"shareek",thhrao:"thehrao",shk:"shak",bndy:"bande",sort:"surat",msl:"misal",mddgar:"madadgar",schy:"sachche",indhn:"eendhan",insan:"insaan",pthr:"patthar",tiar:"tayyar",jnt:"jannat",bagh:"baagh",nhrin:"nehrin",bhti:"behti",pakiza:"pakeeza",biwian:"biwiyan",rhin:"rahen",msal:"misal",bian:"bayan",shrmata:"sharmata",mchhr:"machhar",fasq:"faasiq",ahd:"ehad",torty:"torte",qta:"qata",hkm:"hukum",jorny:"jorne",kfr:"kufr",mrda:"murda",znda:"zinda",lotay:"lotaye",tmam:"tamaam",alm:"ilm",frshton:"farishton",khlifa:"khalifa",khon:"khoon",bhay:"bahaye",tsbih:"tasbeeh",tqdis:"taqdees",skhay:"sikhaye",pish:"pesh",sjda:"sajda",ablis:"iblees",ankar:"inkaar",tkbr:"takabbur",khao:"khao",drkht:"darakht",zalm:"zaalim",phsla:"phisla",nkala:"nikala",dshmn:"dushman",thkana:"thikana",mdt:"muddat",klmat:"kalimaat",toba:"tauba",qbol:"qabool",pairvi:"pairvi",khf:"khauf",ghm:"gham",jhthlaya:"jhutlaya",nshanian:"nishaniyan",dozkh:"dozakh",asrail:"israel",namt:"naimat",iad:"yaad",pora:"poora",dro:"daro",haq:"haq",batl:"baatil",mlao:"milao",chhpao:"chhupao",zkat:"zakat",rko:"ruku",niki:"neki",bhol:"bhool",aql:"aqal",sbr:"sabr",mshkl:"mushkil",bhari:"bhaari",aajizi:"aajizi",mlaqat:"mulaqaat",fzilt:"fazeelat",bdla:"badla",sfarsh:"sifarish",njat:"nijaat",fraon:"firaun",skht:"sakht",biton:"beton",aurton:"aurton",azmaish:"azmaish",smndr:"samandar",ghrq:"gharq",mosi:"musa",chalis:"chalees",ratin:"raatein",bchhra:"bachhra",maaf:"maaf",shkr:"shukr",frqan:"furqan",qom:"qaum",janon:"jaanon",qtl:"qatal",badl:"badal",saia:"saya",sloa:"salwa",nafrmani:"nafarmani",bsti:"basti",dakhl:"daakhil",drwazy:"darwaze",gnah:"gunah",bkhsh:"bakhsh",ankhon:"aankhon",prd:"parda",brha:"bara",chhota:"chhota",lmba:"lamba",oncha:"ooncha",nicha:"neecha",nrm:"naram",grm:"garam",thnda:"thanda",roshn:"roshan",tarik:"taareek",scha:"sachcha",jhota:"jhoota",nik:"nek",pak:"paak",napak:"napaak",hlal:"halaal",hram:"haraam",wajib:"waajib",frz:"farz",snt:"sunnat",zkr:"zikr",tlaot:"tilawat",qran:"quran",hdith:"hadees",rsol:"rasool",shaba:"sahaba",amt:"ummat",din:"deen",aslam:"islam",mslman:"musalman",msjd:"masjid",azan:"azaan",roza:"roza",haj:"hajj",amra:"umrah",jhad:"jihad",shhid:"shaheed",alm:"aalim",astad:"ustaad",shagrd:"shaagird",mhbt:"mohabbat",nfrt:"nafrat",ghsa:"ghussa",khshi:"khushi",dkh:"dukh",skh:"sukh",aram:"aaraam",tklif:"takleef",bimari:"bimari",sht:"sehat",alaj:"ilaaj",dwa:"dawa",shfa:"shifa",zndgi:"zindagi",qbr:"qabar",hshr:"hashar",jhnm:"jahannum",srat:"siraat",mizan:"meezan",hsab:"hisaab",amal:"aamaal",swab:"sawaab",mafi:"maafi",astghfar:"astaghfaar",mghfrt:"maghfirat",fzl:"fazal",krm:"karam",hsan:"ehsaan",ansaf:"insaaf",adl:"adal",zlm:"zulm",jhot:"jhoot",wada:"waada",amant:"amanat",khianat:"khayanat",sdqa:"sadqa",khirat:"khairaat",mal:"maal",dolt:"daulat",ghrbt:"ghurbat",amir:"ameer",ghrib:"ghareeb",mskin:"miskeen",itim:"yateem",biwa:"bewa",mzloom:"mazloom",badshah:"badshah",hkumt:"hukumat",mlk:"mulk",shhr:"sheher",gaon:"gaon",ghr:"ghar",drwaza:"darwaza",diwar:"deewar",sorj:"sooraj",chand:"chaand",stary:"sitaare",hawa:"hawa",pani:"pani",mitti:"mitti",phol:"phool",phl:"phal",nhr:"nehar",dria:"darya",pahad:"pahaar",wadi:"waadi",mnzl:"manzil",sfr:"safar",msafr:"musafir",sathi:"saathi",dost:"dost",bhai:"bhai",bhn:"behan",bap:"baap",bita:"beta",biti:"beti",biwi:"biwi",shhr:"shohar",bcha:"bachcha",bzrg:"buzurg",jwan:"jawaan",borha:"boorha",aurt:"aurat",mrd:"mard",admi:"aadmi",log:"log",jmat:"jamaat",groh:"giroh",bndgi:"bandagi",bnda:"banda",krta:"karta",krti:"karti",krty:"karte",hota:"hota",hoti:"hoti",hoty:"hote",ata:"aata",ati:"aati",jata:"jata",jati:"jati",dita:"deta",lita:"leta",khta:"kehta",khti:"kehti",kha:"kaha",rhta:"rehta",rhti:"rehti",lgta:"lagta",lgti:"lagti",chahty:"chahte",skta:"sakta",skti:"sakti",skty:"sakte",wla:"wala",wli:"wali",jisa:"jaisa",jisi:"jaisi",atna:"itna",atni:"itni",jtna:"jitna",abhi:"abhi",kbhi:"kabhi",hmisha:"hamesha",shaid:"shayad",waqai:"waqai",blkl:"bilkul",tqriban:"taqreeban",asl:"asal",mtlb:"matlab",wja:"wajah",baton:"baaton",logon:"logon",dikh:"dekh",son:"sun",bol:"bol",rin:"rahen",krlo:"kar lo",krdo:"kar do",dikhain:"dekhein",sonain:"sunein",btaein:"bataein",rkho:"rakho",rkha:"rakha",chlo:"chalo",chla:"chala",kholo:"kholo",bnd:"band",khla:"khula",khosh:"khush",naraz:"naraz",prishan:"pareshan",msla:"masla",hal:"hal",swal:"sawal",jwab:"jawab",khbr:"khabar",khani:"kahani",sal:"saal",mhina:"mahina",hfta:"hafta",sbh:"subah",sham:"shaam",dophr:"dopahar",waldin:"walidain",bcha:"bacha",bchon:"bachon",walda:"walida",mohabbat:"mohabbat",mohbbat:"mohabbat",rehman:"rehman",raheem:"raheem",rheem:"raheem",rhim:"raheem",rahman:"rehman",bismillah:"bismillah",bsm:"bism",alhamd:"alhamd",hamd:"hamd",sirat:"siraat",mustaqeem:"mustaqeem",mstaqim:"mustaqeem",maghdoob:"maghdoob",mghdoob:"maghdoob",zaaleen:"zaaleen",zalin:"zaaleen",daleen:"zaaleen"};
function fixRomanWord(t){const m=String(t||"").match(/^([^A-Za-z]*)([A-Za-z']+)([^A-Za-z]*)$/);if(!m)return t;const c=m[2].toLowerCase();return ROMAN_FIX[c]?m[1]+ROMAN_FIX[c]+m[3]:t;}
function clean(w) { return (w.text || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function hexToAss(hex, alpha01) {
  // #RRGGBB -> ASS &HAABBGGRR& (alpha 00 = opaque)
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "#ffffff");
  const n = m ? parseInt(m[1], 16) : 0xffffff;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const a = alpha01 == null ? 0 : Math.round((1 - alpha01) * 255);
  const h = (x) => x.toString(16).toUpperCase().padStart(2, "0");
  return "&H" + h(a) + h(b) + h(g) + h(r) + "&";
}

function assTime(sec) {
  sec = Math.max(0, sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
  const s = Math.floor(sec) % 60, cs = Math.floor((sec - Math.floor(sec)) * 100);
  const p = (x) => String(x).padStart(2, "0");
  return h + ":" + p(m) + ":" + p(s) + "." + p(cs);
}

function escAss(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
}

function applyCase(text, style, forceCase) {
  if (forceCase === "upper") return text.toUpperCase();
  if (forceCase === "title") return text.split(/\s+/).map((p) => p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : p).join(" ");
  if (style.upper) return text.toUpperCase();
  if (style.low) return text.toLowerCase();
  return text;
}

// Conservative text-width estimate (px). Thora zyada estimate karta hai
// taaki lafz kabhi overlap na karein — spacing halki si zyada ho sakti hai,
// overlap nahi. Visual test se verify kiya jata hai.
function charFactor(font, ch) {
  const isUpper = ch >= "A" && ch <= "Z";
  const isDigit = ch >= "0" && ch <= "9";
  /* v345: asal ink naap kar factor — Playfair uppercase ~0.44px/harf,
     purana 0.66 estimate lafzon ko 55-160px phaila deta tha */
  if (/Playfair|Cormorant|DM Serif|Cinzel|Georgia/.test(font || "")) return isUpper ? 0.47 : 0.42;
  if (SCRIPT_FONTS[font]) return isUpper ? 0.52 : 0.46;
  if (font === "Archivo Black") return isUpper ? 0.68 : 0.56;
  if (CONDENSED_FONTS[font]) return isUpper ? 0.46 : 0.42;
  if (isDigit) return 0.54;
  return isUpper ? 0.58 : 0.48;
}
function estimateWidth(text, px, font) {
  let w = 0;
  for (const ch of String(text)) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x064b && cp <= 0x065f || cp === 0x0670 || cp >= 0x06d6 && cp <= 0x06ed) continue; // tashkeel
    if (cp >= 0x0600 && cp <= 0x06ff) { w += 0.22 * px; continue; } /* v345 Nastaliq ink */
    w += charFactor(font, ch) * px;
  }
  return w; /* v345 estimate asal ink ke qareeb, lafz phailen nahi */
}

// Ek line ko center mein lagao: har lafz ka center-x nikalo.
function layoutLine(words, px, font, gap, W, cx) {
  const items = words.map((w) => ({ w, width: estimateWidth(w.text, px, font) }));
  let total = items.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, items.length - 1);
  let x = (cx == null ? W / 2 : cx) - total / 2;
  return items.map((it) => {
    const cx = x + it.width / 2;
    x += it.width + gap;
    return { word: it.w, cx, width: it.width };
  });
}

function keyIndex(words) {
  let best = words.length - 1, bestScore = -1;
  words.forEach((w, i) => {
    const len = clean(w).length;
    const score = len + (w.imp ? 3 : 0) + (i === words.length - 1 ? 1 : 0);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

// Client groups() ka simplified mirror.
function groupWords(words, style) {
  const isQuran = style.layout === "quran";
  const g = isQuran ? (style.art ? 7 : 18) : Math.max(1, style.wordsPerLine || style.g || 3);
  const gapLimit = isQuran ? 0.85 : (style.clone ? 0.65 : 0.45);
  const charLimit = isQuran ? (style.art ? 52 : 96) : (style.clone ? 64 : 36);
  const STARTERS = { albatta: 1, aur: 1, lekin: 1, magar: 1, jab: 1, agar: 1, phir: 1, verily: 1, indeed: 1, but: 1, then: 1 };
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    if (isQuran && cur.length >= 8) {
      const cw = clean(w);
      if (STARTERS[cw] || w.end - cur[0].start > 5.6) {
        out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
        cur = [];
      }
    }
    cur.push(w);
    const next = words[i + 1];
    const gap = next ? next.start - w.end : 0;
    const chars = cur.map((x) => x.text).join(" ").length;
    const punct = /[.!?…]$/.test(w.text) && (!isQuran || cur.length >= 7);
    const lastQ = isQuran ? clean(w) : "";
    const quranSplit = isQuran && (cur.length >= g || chars >= charLimit ||
      (gap > gapLimit && cur.length >= 5) || punct ||
      (cur.length >= 9 && /^(hai|hain|tha|thi|gaya|gayi)$/.test(lastQ) && gap > 0.1 && w.end - cur[0].start > 3.6));
    if (!next || (isQuran ? quranSplit :
      (cur.length >= g || gap > gapLimit || punct || (cur.length >= 2 && chars >= charLimit)))) {
      out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
      cur = [];
    }
  });
  if (cur.length) out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
  return out;
}

function activeWords(words, style) {
  if (style.mode === "important") {
    const imp = words.filter((w) => w.imp);
    return imp.length ? imp : words;
  }
  return words;
}

// ---- event builder -------------------------------------------------------
function makeEvent(W, o) {
  // o: {start,end,word,px,font,italic,weight,color,x,yCenter,fadeMs,alpha,outline,shadow}
  // v310 sukoon: fadeOutMs, dy (halki slide), scaleFrom, blurFrom, colorTo
  const tags = [];
  // v330 Sukoon Motion: centre anchor (\an5) — lafz apne centre se
  // bara hota hai, jagah nahi hilti. Baaki animations \an8 waisi.
  tags.push(o.anchorMid ? "\\an5" : "\\an8");
  const yTop = o.yCenter - o.px * 0.5;
  const yAnchor = o.anchorMid ? o.yCenter : yTop;
  if (o.dy) tags.push("\\move(" + Math.round(o.x) + "," + Math.round(yAnchor + o.dy) + "," +
    Math.round(o.x) + "," + Math.round(yAnchor) + ",0," + Math.round(o.fadeMs || 550) + ")");
  else tags.push("\\pos(" + Math.round(o.x) + "," + Math.round(yAnchor) + ")");
  if (o.fadeMs > 0 || o.fadeOutMs > 0)
    tags.push("\\fad(" + Math.round(o.fadeMs || 0) + "," + Math.round(o.fadeOutMs || 0) + ")");
  tags.push("\\fn" + mapFont(o.font));
  tags.push("\\fs" + Math.round(o.px));
  if (o.weight >= 700) tags.push("\\b1");
  if (o.italic) tags.push("\\i1");
  tags.push("\\1c" + hexToAss(o.color, o.alpha == null ? 1 : o.alpha));
  if (o.colorTo) tags.push("\\t(0,350,\\1c" + hexToAss(o.colorTo, o.alpha == null ? 1 : o.alpha) + ")");
  if (o.scaleFrom && o.scaleFrom !== 1) {
    const sc0 = Math.round(o.scaleFrom * 1000) / 10;
    tags.push("\\fscx" + sc0 + "\\fscy" + sc0);
    tags.push("\\t(0," + Math.round(o.scaleMs || o.fadeMs || 550) + ",\\fscx100\\fscy100)");
  }
  const r1 = (x) => Math.round((x || 0) * 10) / 10;
  tags.push("\\bord" + r1(o.outline));
  if (o.outline) tags.push("\\3c" + hexToAss(o.outlineColor || "#000000", o.outlineAlpha == null ? 0.72 : o.outlineAlpha));
  if (o.blurFrom) {
    tags.push("\\blur" + r1(o.blurFrom));
    tags.push("\\t(0," + Math.round(o.fadeMs || 550) + ",\\blur0)");
  } else if (o.blur) tags.push("\\blur" + r1(o.blur));
  tags.push("\\shad" + r1(o.shadow));
  if (o.shadow) tags.push("\\4c" + hexToAss(o.shadowColor || "#000000", o.shadowAlpha == null ? 0.55 : o.shadowAlpha));
  const evEnd = o.motionEnd && o.end > o.motionEnd ? o.motionEnd : o.end;
  return "Dialogue: " + (o.layer || 0) + "," + assTime(o.start) + "," + assTime(evEnd) + ",Lafzo,,0,0,0,,{" + tags.join("") + "}" + (o.richText || escAss(o.word));
}

// Outline/shadow client ke mutabiq: stroke toggle / contrast / quran.
function strokeFor(style, px, font) {
  const isScript = !!SCRIPT_FONTS[font];
  if (style.contrast) {
    return { bord: Math.max(1.2, px * (isScript ? 0.075 : 0.15)), alpha: 0.9, shad: Math.max(1, px * 0.07) };
  }
  if (style.layout === "quran") {
    return { bord: 0, alpha: 0.72, shad: Math.max(1, px * 0.045) };
  }
  const wantStroke = style.stroke;
  return {
    bord: wantStroke ? Math.max(1.2, px * (isScript ? 0.035 : 0.07)) : 0,
    alpha: 0.72,
    shad: style.shadow === false ? 0 : Math.max(1, px * 0.04),
  };
}

// v310 SUKOON animation — client preview/offline ke wohi number:
// chhota .55s, script .65s, keyword .8s, bolne se .18s pehle shuru,
// purani line .45s fade-out. capAnim: slide=Sukoon (default),
// fade=sirf fade, pop=Halka Pop.
// v330 Sukoon Motion ke number client jaisay: scale 94%->100% line ke
// end tak, fade 420ms capped (line ka 30% se zyada nahi).
function motionAnim(grp, grpEnd, wordStart) {
  const gs = grp ? grp.start : (wordStart || 0);
  const ge = grp ? grp.end : gs + 2;
  // v334 overlay fix: fade out agli line shuru honay se pehle
  // mukammal (grpEnd = agli start - 0.03), crossfade khatam.
  const lineEnd = Math.min(ge + 0.42, grpEnd && grpEnd > gs ? grpEnd : ge + 0.42);
  const dur = Math.max(0.2, lineEnd - gs);
  const fade = Math.round(Math.min(350, Math.max(120, dur * 300)));
  const startAt = Math.max(0, wordStart == null ? gs : wordStart);
  const p = Math.max(0, Math.min(1, (startAt - gs) / dur));
  return {
    pre: 0, fadeMs: fade,
    fadeOutMs: 220, motionEnd: lineEnd,
    dy: 0, scaleFrom: 0.90 + 0.10 * p /* v341 */,
    scaleMs: Math.max(50, Math.round((lineEnd - startAt) * 1000)),
    blurFrom: 0, anchorMid: true,
  };
}
function sukoonAnim(style, kind, px, grp, grpEnd, wordStart) {
  // v330: Quran layout par user ki capAnim choice, baaki layouts par
  // style ki apni anim — preview jaisa hi faisla.
  let mode = style.layout === "quran"
    ? (style.capAnim || "slide")
    : (style.anim || "slide");
  if (mode === "mix") mode = ["motion", "slideup", "fade", "pop"][(((grp && grp._gi) || 0) % 4 + 4) % 4]; /* v343 Mix Motion */
  if (mode === "motion") return motionAnim(grp, grpEnd, wordStart);
  const mul = style.fadeMul == null ? 1 : +style.fadeMul;
  const base = kind === "key" ? 450 : kind === "script" ? 500 : kind === "phrase" ? 420 : 380; /* v343 tez saaf fade */
  const fadeMs = Math.round(base * mul);
  if (fadeMs < 20) return { pre: 0, fadeMs: 0, fadeOutMs: 220, dy: 0, scaleFrom: 1, blurFrom: 0 };
  const dy = mode === "fade" ? 0
    : mode === "slideup" ? (kind === "key" ? Math.min(72, px * 0.28) : kind === "script" ? 52 : 38)
    : kind === "key" ? Math.min(14, px * 0.07)
    : kind === "script" ? 10 : 7;
  const scaleFrom = mode === "fade" ? 1 : mode === "pop" ? 0.965
    : kind === "key" ? 0.985 : 0.99;
  const blurFrom = kind === "key" ? 3 : kind === "script" ? 2 : 1.2;
  return { pre: 0.05, fadeMs, fadeOutMs: 220, dy, scaleFrom, blurFrom };
}

// ---- layouts -------------------------------------------------------------
function buildPhraseEvents(W, H, grp, grpEnd, style, base) {
  const evs = [];
  const px0 = base;
  const font = style.font;
  const gap = px0 * 0.4;
  // shrink: line 92% se zyada chaudi na ho
  let px = px0;
  let line = layoutLine(grp.words.map((w) => ({ text: applyCase(w.text, style, null) })), px, font, gap, W);
  let total = line.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, line.length - 1);
  while (px > 20 && total > W * 0.92) {
    px -= 3;
    line = layoutLine(grp.words.map((w) => ({ text: applyCase(w.text, style, null) })), px, font, gap, W);
    total = line.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, line.length - 1);
  }
  const cy = H * style.posY;
  const isDuo = style.layout === "duo";
  const ki = isDuo ? (style.dm === "first" ? 0 : keyIndex(grp.words)) : -1;
  grp.words.forEach((w, i) => {
    const isKey = i === ki;
    const wFont = isKey ? style.font2 : font;
    let wPx = isKey ? px * (SCRIPT_FONTS[wFont] ? 1.55 : 1.3) : px;
    const st = strokeFor(style, wPx, wFont);
    const an = sukoonAnim(style, isKey ? "key" : "phrase", wPx, grp, grpEnd, w.start);
    evs.push(makeEvent(W, {
      start: Math.max(0, w.start - an.pre), end: grpEnd,
      word: applyCase(w.text, style, null),
      px: wPx, font: wFont, italic: isKey ? (SCRIPT_FONTS[wFont] || false) : style.italic,
      weight: isKey ? null : style.weight,
      color: isKey ? style.accent : style.color,
      x: line[i].cx, yCenter: cy, fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs,
      dy: an.dy, scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom,
      outline: st.bord, outlineAlpha: st.alpha, shadow: style.shadow === false ? 0 : st.shad,
    }));
  });
  return evs;
}

// v319 Premium: har harf ka rang — Rainbow palette ya gradient ke do
// rangon ke beech interpolation (ASS mein asal gradient nahi hota).
const RAINBOW = ["#ff5c39", "#ffb703", "#ffe600", "#2ee66b", "#00c2ff", "#7c5cff", "#ff4fd8"];
function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function letterRichText(text, style) {
  const chars = String(text).split("");
  if (!chars.length) return null;
  if (style.rainbow)
    return chars.map((ch, i) => "{\\1c" + hexToAss(RAINBOW[i % RAINBOW.length]) + "}" + escAss(ch)).join("");
  if (style.grad && style.grad.length >= 2)
    return chars.map((ch, i) => "{\\1c" + hexToAss(lerpColor(style.grad[0], style.grad[style.grad.length - 1], chars.length < 2 ? 0 : i / (chars.length - 1))) + "}" + escAss(ch)).join("");
  return null;
}

function buildStackedEvents(W, H, grp, grpEnd, style, base) {
  const evs = [];
  const ki = keyIndex(grp.words);
  const pre = grp.words.slice(0, ki), key = grp.words[ki], post = grp.words.slice(ki + 1);
  const smallFont = style.dm === "small" ? style.font2 : style.font;
  const keyFont = style.dm === "hook" ? style.font2 : style.font;
  let keyPx = base * (style.sig ? 1.42 : 1.5);
  let smallPx = base * (style.sig ? 0.52 : 0.5);
  const cy = H * style.posY;
  const gapK = keyPx * 0.4, gapS = smallPx * 0.4;
  // shrink key
  let keyLine = layoutLine([{ text: applyCase(key.text, style, style.sig ? "upper" : null) }], keyPx, keyFont, 0, W);
  while (keyPx > 20 && keyLine[0].width > W * 0.92) {
    keyPx -= 3;
    keyLine = layoutLine([{ text: applyCase(key.text, style, style.sig ? "upper" : null) }], keyPx, keyFont, 0, W);
  }
  function smallLine(list) {
    let px = smallPx;
    let ln = layoutLine(list.map((w) => ({ text: applyCase(w.text, style, style.sig ? "title" : null) })), px, smallFont, gapS, W);
    let tot = ln.reduce((a, it) => a + it.width, 0) + gapS * Math.max(0, ln.length - 1);
    while (px > 14 && tot > W * 0.92) {
      px -= 2;
      ln = layoutLine(list.map((w) => ({ text: applyCase(w.text, style, style.sig ? "title" : null) })), px, smallFont, gapS, W);
      tot = ln.reduce((a, it) => a + it.width, 0) + gapS * Math.max(0, ln.length - 1);
    }
    return { line: ln, px };
  }
  const preL = pre.length ? smallLine(pre) : null;
  const postL = post.length ? smallLine(post) : null;
  const preH = pre.length ? (preL.px * 1.34) : 0;
  const postH = post.length ? (postL.px * 1.34) : 0;
  const keyH = keyPx * 1.14;
  const totalH = preH + keyH + postH;
  let y = cy - totalH / 2;
  function emit(list, ln, px, font, color, isKeyLine) {
    list.forEach((w, i) => {
      const st = strokeFor(style, px, font);
      const an = sukoonAnim(style, isKeyLine ? "key" : "small", px, grp, grpEnd, w.start);
      const word = applyCase(w.text, style, isKeyLine ? (style.sig ? "upper" : null) : (style.sig ? "title" : null));
      const yC = y + (isKeyLine ? keyH / 2 : (list === pre ? preH / 2 : postH / 2));
      // v319 Dollar Hours: keyword ke peeche bare outline $ nishan
      if (isKeyLine && style.bgSym) {
        evs.push(makeEvent(W, {
          start: Math.max(0, w.start - an.pre), end: grpEnd,
          word: style.bgSym + "   " + style.bgSym + "   " + style.bgSym,
          px: px * 1.45, font: "Archivo", italic: false, weight: 900,
          color: "#7dd3fc", alpha: 0, x: ln[i].cx, yCenter: yC,
          fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs, dy: an.dy,
          outline: Math.max(2, px * 0.03), outlineColor: "#7dd3fc", outlineAlpha: 0.45,
          shadow: 0, layer: 0,
        }));
      }
      const premKey = isKeyLine && style.prem;
      evs.push(makeEvent(W, {
        start: Math.max(0, w.start - an.pre), end: grpEnd,
        word, richText: premKey ? letterRichText(word, style) : null,
        px, font, italic: premKey ? !!style.italic : false,
        weight: premKey ? (style.weight || 900) : (isKeyLine ? null : 600),
        color, x: ln[i].cx, yCenter: yC,
        fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs, dy: an.dy,
        scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom,
        outline: st.bord, outlineAlpha: st.alpha,
        shadow: style.shadow === false ? 0
          : premKey && style.glow ? Math.max(2, px * 0.09)
          : premKey && style.deepShadow ? Math.max(2, px * 0.07)
          : premKey && style.min ? Math.max(1, px * 0.025)
          : st.shad,
        shadowColor: premKey && style.glow ? style.accent : "#000000",
        shadowAlpha: premKey && style.glow ? 0.85
          : premKey && style.deepShadow ? 0.95 : undefined,
        layer: premKey ? 1 : 0,
      }));
    });
  }
  if (pre.length) { emit(pre, preL.line, preL.px, smallFont, style.color, false); y += preH; }
  emit([key], keyLine, keyPx, keyFont, style.accent, true);
  y += keyH;
  if (post.length) emit(post, postL.line, postL.px, smallFont, style.color, false);
  return evs;
}

function buildTwolineEvents(W, H, grp, grpEnd, style, base) {
  const evs = [];
  const split = grp.words.length === 1 ? 1 : Math.ceil(grp.words.length / 2);
  let l1 = grp.words.slice(0, split), l2 = grp.words.slice(split);
  if (!l2.length) { l2 = l1; l1 = []; }
  let px = base;
  const f2 = style.dm === "line2" ? style.font2 : style.font;
  const cy = H * style.posY;
  function build(pxv) {
    const a = l1.length ? layoutLine(l1.map((w) => ({ text: applyCase(w.text, style, null) })), pxv * (style.l1s || 0.75), style.font, pxv * (style.l1s || 0.75) * 0.4, W) : [];
    const b = layoutLine(l2.map((w) => ({ text: applyCase(w.text, style, null) })), pxv * (style.l2s || 1.05), f2, pxv * (style.l2s || 1.05) * 0.4, W);
    const wA = a.reduce((s, it) => s + it.width, 0);
    const wB = b.reduce((s, it) => s + it.width, 0);
    return { a, b, wA, wB };
  }
  let built = build(px);
  while (px > 20 && (built.wA > W * 0.92 || built.wB > W * 0.92)) { px -= 3; built = build(px); }
  const h1 = l1.length ? px * (style.l1s || 0.75) * 1.24 : 0;
  const h2 = px * (style.l2s || 1.05) * 1.24;
  const y2 = cy - (h1 + h2) / 2;
  function emit(list, ln, pxv, font, color, yCenter) {
    list.forEach((w, i) => {
      const st = strokeFor(style, pxv, font);
      const an = sukoonAnim(style, "phrase", pxv, grp, grpEnd, w.start);
      evs.push(makeEvent(W, {
        start: Math.max(0, w.start - an.pre), end: grpEnd, word: applyCase(w.text, style, null),
        px: pxv, font, italic: style.italic, weight: style.weight, color,
        x: ln[i].cx, yCenter, fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs,
        dy: an.dy, scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom,
        outline: st.bord, outlineAlpha: st.alpha, shadow: style.shadow === false ? 0 : st.shad,
      }));
    });
  }
  if (l1.length) emit(l1, built.a, px * (style.l1s || 0.75), style.font, style.color, y2 + h1 / 2);
  emit(l2, built.b, px * (style.l2s || 1.05), f2, style.accent, y2 + h1 + h2 / 2);
  return evs;
}


// v282: V2 glyph ki asal ink width font file se naapo. Pehle width
// andazay se thi (asal ink se takreeban aadhi) — lafz ek doosre par
// charhte thay. Minimal TTF parser: cmap + hmtx + glyf bbox.
const _v2FontCache = {};
function v2Font(file) {
  if (_v2FontCache[file]) return _v2FontCache[file];
  const b = fs.readFileSync(file);
  const u16 = (o) => b.readUInt16BE(o), i16 = (o) => b.readInt16BE(o);
  const u32 = (o) => b.readUInt32BE(o);
  const tables = {};
  const n = u16(4);
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    tables[b.toString("ascii", o, o + 4)] = { off: u32(o + 8), len: u32(o + 12) };
  }
  const upem = u16(tables.head.off + 18);
  const locFmt = i16(tables.head.off + 50);
  const numGlyphs = u16(tables.maxp.off + 4);
  const numH = u16(tables.hhea.off + 34);
  // cmap: unicode subtable (format 12 pehle, warna 4)
  let cmapOff = 0, cmapFmt = 0;
  const nSub = u16(tables.cmap.off + 2);
  for (let i = 0; i < nSub; i++) {
    const o = tables.cmap.off + 4 + i * 8;
    const sub = tables.cmap.off + u32(o + 4);
    const fmt = u16(sub);
    if (fmt === 12) { cmapOff = sub; cmapFmt = 12; break; }
    if (fmt === 4 && !cmapOff) { cmapOff = sub; cmapFmt = 4; }
  }
  function glyphId(cp) {
    if (cmapFmt === 12) {
      const ng = u32(cmapOff + 12);
      let lo = 0, hi = ng - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1, o = cmapOff + 16 + mid * 12;
        const a = u32(o), z = u32(o + 4);
        if (cp < a) hi = mid - 1;
        else if (cp > z) lo = mid + 1;
        else return u32(o + 8) + (cp - a);
      }
      return 0;
    }
    if (cmapFmt === 4 && cp <= 0xffff) {
      const segX2 = u16(cmapOff + 6), seg = segX2 / 2;
      const endOff = cmapOff + 14, startOff = endOff + segX2 + 2;
      const deltaOff = startOff + segX2, rangeOff = deltaOff + segX2;
      for (let i = 0; i < seg; i++) {
        if (cp <= u16(endOff + i * 2)) {
          const start = u16(startOff + i * 2);
          if (cp < start) return 0;
          const ro = u16(rangeOff + i * 2);
          if (!ro) return (cp + i16(deltaOff + i * 2)) & 0xffff;
          const go = rangeOff + i * 2 + ro + (cp - start) * 2;
          const gid = u16(go);
          return gid ? (gid + i16(deltaOff + i * 2)) & 0xffff : 0;
        }
      }
    }
    return 0;
  }
  function glyphOff(gid) {
    if (gid >= numGlyphs) return 0;
    return locFmt === 0 ? u16(tables.loca.off + gid * 2) * 2 : u32(tables.loca.off + gid * 4);
  }
  const font = {
    metrics(code, px) {
      // code_v2 aam taur par ek glyph hai; zyada hon to jod do
      let adv = 0, xMin = Infinity, xMax = -Infinity, pen = 0;
      for (const ch of String(code)) {
        const gid = glyphId(ch.codePointAt(0));
        const a = u16(tables.hmtx.off + Math.min(gid, numH - 1) * 4);
        const go = glyphOff(gid), go2 = glyphOff(gid + 1);
        if (go2 > go) {
          const gx0 = i16(tables.glyf.off + go + 2), gx1 = i16(tables.glyf.off + go + 6);
          xMin = Math.min(xMin, pen + gx0); xMax = Math.max(xMax, pen + gx1);
        }
        pen += a; adv = pen;
      }
      const sc = px / upem;
      if (!isFinite(xMin)) { xMin = 0; xMax = adv; }
      return {
        ink: (xMax - xMin) * sc,
        adv: adv * sc,
        // ASS center (advance center) se ink center ka farq
        shift: ((xMin + xMax) / 2 - adv / 2) * sc,
      };
    },
  };
  _v2FontCache[file] = font;
  return font;
}
function v2WordMetrics(meta, w, px) {
  try {
    if (meta && meta._v2FontsDir) {
      const f = path.join(meta._v2FontsDir, "p" + w.page + ".ttf");
      if (fs.existsSync(f)) return v2Font(f).metrics(w.code, px);
    }
  } catch (e) { /* neeche conservative estimate */ }
  const est = estimateWidth(w.text, px, "UthmanicHafs") * 0.8;
  return { ink: est, adv: est, shift: 0 };
}
// v282: line ayat par tootti hai (marker ayat ke saath), har ayat ke
// andar barabar chunks max 5 — agli ayat ka lafz pehle kabhi nahi.
function arabicChunks(words, perLine) {
  perLine = Math.max(1, Math.min(10, Math.round(perLine || 5))); // v289 words 1-10
  const segs = []; let seg = [];
  words.forEach((w, i) => { seg.push(i); if (w.endMark) { segs.push(seg); seg = []; } });
  if (seg.length) segs.push(seg);
  const chunks = [];
  segs.forEach((sg) => {
    const nc = Math.ceil(sg.length / perLine), bs = Math.floor(sg.length / nc), rm = sg.length % nc;
    let at = 0;
    for (let c = 0; c < nc; c++) { const sz = bs + (c < rm ? 1 : 0); chunks.push(sg.slice(at, at + sz)); at += sz; }
  });
  return chunks;
}

// v265 Arabic LINE-BY-LINE (cloud export): ek line 4-5 lafz barabar size,
// full center 50% (horizontal+vertical), White default ya Sunehra,
// King Fahad Complex V2 glyph font (code_v2 + page lazmi).
// v283: asal ink width, natural gap (overlap nahi), line ayat par
// tootti hai; maujooda line ke saare lafz ek saath dikhte hain,
// sirf bola jane wala highlight hota hai — koi khaali waqfa nahi.
function buildArabicLineEvents(W, H, grp, grpEnd, style, meta) {
  const evs = [];
  const words = grp.words;
  if (words.some((w) => !w.code || !w.page))
    throw new Error("King Fahad Complex V2 glyph nahi mila — dobara Analyze karo");
  const eff = words.map((w, i) => (w.endMark && i > 0 ? Math.max(w.start, words[i - 1].end) : w.start));
  const chunks = arabicChunks(words, style.wordsPerLine); // v286
  chunks.forEach((chunk, ci) => {
    const line = chunk.map((i) => words[i]);
    let px = 92 * (Math.max(0.5, Math.min(1.5, style.sizeMul || 0.78)) / 0.78); // v285 default scale kam + size slider
    const layout = () => {
      const gap = px * 0.22; // v285 saaf word gap — lafz jurte nahi
      const ms = line.map((w) => v2WordMetrics(meta, w, px));
      // v285: slot font ki asal ADVANCE width par (preview jaisa).
      // Pehle ink*0.62 tha — cloud text preview se aadha chhota aata tha.
      const widths = ms.map((m) => Math.max(m.adv, m.ink) + px * 0.06); // v286 highlight size wahi
      const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, line.length - 1);
      return { gap, ms, widths, total };
    };
    let lay = layout();
    while (px > 24 && lay.total > W * 0.86) { px -= 2; lay = layout(); } // v289 10 lafz fit
    const centers = [];
    let x = (W + lay.total) / 2;
    line.forEach((w, i) => { x -= lay.widths[i]; centers.push(x + lay.widths[i] / 2); x -= lay.gap; });
    const nextChunk = chunks[ci + 1];
    const lineEndRaw = nextChunk ? eff[nextChunk[0]] : grpEnd;
    /* v334 overlay fix: purani Arabic line agli se pehle fade out
       mukammal, dono ek sath kabhi nahi */
    const lineEnd = nextChunk ? lineEndRaw - 0.12 : grpEnd;
    const lineStart = eff[chunk[0]];
    line.forEach((w, ai) => {
      const start = eff[chunk[ai]];
      if (lineEnd <= lineStart) return;
      const activeEnd = ai + 1 < line.length ? eff[chunk[ai + 1]] : lineEndRaw;
      const gold = style.arColor === "gold";
      // v330 Arabic Sukoon Motion: poori line 94%->100%, fade in/out
      // line par; har segment ka initial scale uniform line progress
      // par — saare lafz barabar size, highlight sirf rang.
      const _animArC = (style.capAnim === "mix" || style.anim === "mix") ? ["motion","slideup","fade","pop"][((ci % 4) + 4) % 4] : (style.capAnim || style.anim);
      const motionAr = _animArC === "motion";
      const chunkEndAr = words[chunk[chunk.length - 1]].end;
      const mEndAr = nextChunk ? Math.min(chunkEndAr + 0.42, lineEnd) : chunkEndAr + 0.42;
      const mDurAr = Math.max(0.2, mEndAr - lineStart);
      const mFadeAr = Math.round(Math.min(350, Math.max(120, mDurAr * 300)));
      const emit = (s, e, on, isFirst, isLast) => {
        if (e <= s) return;
        const evStart = isFirst ? s + 0.02 : s;
        const mScaleFrom = motionAr
          ? 0.90 + 0.10 * Math.max(0, Math.min(1, (evStart - lineStart) / mDurAr)) : 1;
        const mScaleMs = motionAr ? Math.max(50, Math.round((mEndAr - evStart) * 1000)) : 0;
        const mFadeIn = motionAr ? mFadeAr : 400;
        const mFadeOut = 220;
        const drawPx = px; // v286 highlight sirf rang, bara/upar jump nahi
        const m = v2WordMetrics(meta, w, drawPx);
        // v285: libass V2 glyph ko ASS fontsize ke ~0.475 guna render
        // karta hai (p519 par naapa: fs116 -> ink 31/77/82/65/55px).
        // Preview jaisa size chahiye to fontsize bara rakho.
        const fs = drawPx / 0.475;
        const cxA = centers[ai] - m.shift;
        const cyA = H * Math.max(0, Math.min(1, style.posY == null ? 0.5 : style.posY)) + fs * 0.07;
        if (!gold) {
          // v288 White: peeche naram gehra drop-shadow layer (kala
          // glyph, blur, halka neeche) — ASS ka apna shadow sakht
          // hota hai, ye layer usay soft perfect banati hai.
          evs.push(makeEvent(W, {
            start: evStart, end: e, layer: 0,
            fadeMs: isFirst ? mFadeIn : 0, fadeOutMs: isLast ? mFadeOut : 0,
            scaleFrom: mScaleFrom, scaleMs: mScaleMs, anchorMid: motionAr, motionEnd: motionAr && isLast ? mEndAr : null,
            word: w.code,
            px: fs,
            font: "QCF2" + w.page, italic: false, weight: 400,
            color: "#000000", alpha: 0.55,
            x: cxA, yCenter: cyA + px * 0.045, dy: isFirst && _animArC === "slideup" ? 46 : isFirst && _animArC === "pop" ? 10 : 0,
            outline: 0, blur: Math.max(2, px * 0.07),
            shadow: 0,
          }));
        }
        evs.push(makeEvent(W, {
          start: evStart, end: e, layer: 1,
          fadeMs: isFirst ? mFadeIn : 0, fadeOutMs: isLast ? mFadeOut : 0,
          scaleFrom: mScaleFrom, scaleMs: mScaleMs, anchorMid: motionAr, motionEnd: motionAr && isLast ? mEndAr : null,
          word: w.code,
          px: fs,
          font: "QCF2" + w.page, italic: false, weight: 400,
          // v288 White full white: saare lafz pure white, highlight
          // bhi white (jump nahi). Sunehra waisa hi.
          /* v310: sunehra rang naram ghule (safed->sunehra->safed) */
          color: gold && on ? "#FFFFFF" : (gold && s >= activeEnd && start < activeEnd ? "#FFD97A" : "#FFFFFF"),
          colorTo: gold && on ? "#FFD97A" : (gold && s >= activeEnd && start < activeEnd ? "#FFFFFF" : null),
          alpha: 1,
          // ink center slot center par — advance center ka farq hatao
          x: cxA, yCenter: cyA, dy: isFirst && _animArC === "slideup" ? 46 : isFirst && _animArC === "pop" ? 10 : 0,
          outline: 0, blur: 0,
          shadow: gold ? Math.max(1, px * 0.035) : Math.max(1.5, px * 0.04),
          shadowAlpha: gold ? 0.72 : 0.92,
        }));
      };
      const segs = [
        [lineStart, Math.min(start, lineEnd), false],
        [start, Math.min(activeEnd, lineEnd), true],
        [Math.max(start, activeEnd), lineEnd, false],
      ].filter((sg) => sg[1] > sg[0]);
      segs.forEach((sg, si) => emit(sg[0], sg[1], sg[2], si === 0, si === segs.length - 1));
    });
  });
  return evs;
}

/* v345: Roman Urdu block words-per-line ke hisaab se chhote blocks mein —
   pehle poora scene (14-15 lafz) ek block tha, post line screen se bahar
   phail jati thi aur alfaaz ki tarteeb bigar jati thi. Ab har block
   max wordsPerLine lafz, keyword beech mein, pehle wale oopar, baad
   wale neeche — asal jumle wali tarteeb. */
function buildQuranEvents(W, H, grp, grpEnd, style, gi, meta) {
  if (style.arabic || grp.words.some((w) => /[\u0600-\u06FF]/.test(w.text || "")))
    return buildQuranBlock(W, H, grp, grpEnd, style, gi, meta);
  const per = Math.max(1, Math.min(10, Math.round(style.wordsPerLine || 5)));
  const ws = grp.words;
  if (ws.length <= per) return buildQuranBlock(W, H, grp, grpEnd, style, gi, meta);
  const nc = Math.ceil(ws.length / per), bs = Math.floor(ws.length / nc), rm = ws.length % nc;
  const evs = []; let at = 0;
  for (let c = 0; c < nc; c++) {
    const sz = bs + (c < rm ? 1 : 0);
    const chunk = ws.slice(at, at + sz); at += sz;
    const sub = { words: chunk, start: chunk[0].start, end: chunk[chunk.length - 1].end };
    const nextStart = at < ws.length ? ws[at].start : null;
    const subEnd = nextStart ? Math.max(sub.start + 0.2, nextStart - 0.12) : grpEnd;
    evs.push(...buildQuranBlock(W, H, sub, subEnd, style, gi + c, meta));
  }
  return evs;
}
function buildQuranBlock(W, H, grp, grpEnd, style, gi, meta) {
  const words = grp.words;
  if (style.arabic || words.some((w) => /[\u0600-\u06FF]/.test(w.text || "")))
    return buildArabicLineEvents(W, H, grp, grpEnd, style, meta);
  const evs = [];
  const lay = style.qLayers || {};
  const L = { main: lay.main !== false, small: lay.small !== false, urdu: lay.urdu !== false };
  const qScale = style.sizeMul * (style.aspect === "16:9" ? 0.74 : 1);
  let topPx = W * (style.qt || 0.045) * qScale;
  const postPx0 = W * (style.qb || 0.036) * qScale;
  let scriptPx = W * (style.qs || 0.175) * qScale;
  const gapTop = W * 0.045 * qScale * 0.34; /* v345 tight gap */
  const paletteQ = style.qcyc || ["#FB3238", "#FF8604", "#F5A9C6"];
  const accentQ = style.quranCycle === false ? style.accent : paletteQ[gi % paletteQ.length];
  // keyword: client scoring ka mirror
  let kiQ = -1, bestQ = -1e9;
  words.forEach((w, i) => {
    const c = clean(w), len = c.length;
    if (len < 4 || (CONNECTORS[c] && !(style.art && c === "allah")) || VERB_ONLY[c]) return; // v303 art: Allah keyword
    let score = Math.min(len, 7) + (len >= 6 ? 1 : 0) - Math.abs(i - (words.length - 1) / 2) * 0.22 + (style.art && c === "allah" ? 4 : 0);
    if (words[i + 1] && VERB_NEXT[clean(words[i + 1])]) score += 2;
    if (score > bestQ) { bestQ = score; kiQ = i; }
  });
  if (kiQ < 0) kiQ = words.length - 1;
  /* v345: pre = keyword se pehle wale, post = baad wale — asal tarteeb.
     Script lafz sirf pre mein se, idhar udhar displacement khatam. */
  let preWords = words.slice(0, kiQ), postWords = words.slice(kiQ + 1);
  let scriptWord = null;
  const scriptFirst = { jo: 1, keh: 1, albatta: 1 };
  preWords.forEach((w) => { if (!scriptWord && scriptFirst[clean(w)]) scriptWord = w; });
  if (!scriptWord) preWords.forEach((w) => {
    const c = clean(w);
    if (!scriptWord && CONNECTORS[c] && c !== "allah" && c !== "hai" && c !== "tha" && c !== "thi") scriptWord = w;
  });
  // v295 layers: small band ho to sirf Urdu lafz upar; urdu band ho to
  // script lafz chhota Roman ban kar line mein rehta hai
  preWords = preWords.filter((w) => L.small || (L.urdu && w === scriptWord));
  if (!L.small) postWords = [];
  const smallFont = style.font3 || "Archivo";
  const cxQ = W / 2; /* v345 full centre, qx offset se line left phailti thi */
  const smallCase = style.art ? "title" : "upper";
  const smallWeight = style.weight3 || 800;
  // keyword size: width -> qkw, cap qk
  let keyPx = W * 0.2 * qScale;
  const keyText = applyCase(words[kiQ].text, style, "upper");
  let keyW = estimateWidth(keyText, keyPx, style.font) * (style.qkx || 1);
  if (keyW > 0) keyPx = clamp(keyPx * (W * (style.qkw || 0.85) / keyW), W * 0.10 * qScale, W * (style.qk || 0.262) * qScale);
  keyW = estimateWidth(keyText, keyPx, style.font) * (style.qkx || 1);
  while (keyPx > 24 && keyW > W * 0.92) {
    keyPx -= 4;
    keyW = estimateWidth(keyText, keyPx, style.font) * (style.qkx || 1);
  }
  // top line shrink (script size)
  let preW = preWords.reduce((s, w) => s + estimateWidth(w === scriptWord ? applyCase(w.text, style, "title") : applyCase(w.text, style, smallCase), w === scriptWord ? scriptPx : topPx, w === scriptWord ? (style.font2 || "Great Vibes") : smallFont), 0) + gapTop * Math.max(0, preWords.length - 1);
  while (preWords.length > 1 && preW > W * 0.92 && (scriptPx > topPx * 1.6 || topPx > 24)) {
    if (scriptPx > topPx * 1.6) scriptPx -= 4; else topPx -= 2;
    preW = preWords.reduce((s, w) => s + estimateWidth(w === scriptWord ? applyCase(w.text, style, "title") : applyCase(w.text, style, smallCase), w === scriptWord ? scriptPx : topPx, w === scriptWord ? (style.font2 || "Great Vibes") : smallFont), 0) + gapTop * Math.max(0, preWords.length - 1);
  }
  // post lines: wrap
  let postPx = postPx0;
  function buildPost(pxv) {
    const lines = [[]];
    const gapQ = pxv * 0.30; /* v345 tight */
    postWords.forEach((w) => {
      const it = { text: applyCase(w.text, style, smallCase) };
      const cur = lines[lines.length - 1];
      const curW = cur.reduce((s, x) => s + estimateWidth(x.text, pxv, smallFont), 0) + gapQ * Math.max(0, cur.length);
      if (cur.length && curW + estimateWidth(it.text, pxv, smallFont) + gapQ > W * 0.94) lines.push([it]);
      else cur.push(it);
    });
    return { lines: postWords.length ? lines : [], gap: gapQ };
  }
  let bpQ = buildPost(postPx);
  while (bpQ.lines.length > 1 && postPx > 30) { postPx -= 2; bpQ = buildPost(postPx); }
  while (bpQ.lines.length > 2 && postPx > 16) { postPx -= 2; bpQ = buildPost(postPx); }
  // positions
  const cyQ = clamp(style.posY == null ? 0.465 : style.posY, 0.25, 0.8) * H;
  const keyCap = keyPx * (style.qcap || 0.72);
  const topCenterY = L.main ? cyQ - keyCap / 2 - W * 0.058 * qScale - topPx * 0.36 : cyQ - W * 0.05 * qScale;
  const postFirstCenterY = L.main ? cyQ + keyCap / 2 + W * 0.052 * qScale : cyQ + W * 0.055 * qScale;
  // top line events (per word, apni size/font)
  if (preWords.length) {
    // top line layout: har lafz ki apni width (script bara, baaki chhote)
    const items = preWords.map((w) => {
      const isScript = w === scriptWord && (style.art || L.urdu);
      const uw = isScript && !style.art ? urduWord(w.text) : null;
      const px = isScript ? (uw ? scriptPx * (style.art ? 0.55 : 0.58) : scriptPx) : topPx; /* v343 Urdu slot tang, lafz phailen nahi */
      const font = isScript ? (uw ? "Noto Nastaliq Urdu" : (style.font2 || "Great Vibes")) : smallFont;
      const text = uw || (isScript ? applyCase(w.text, style, "title") : applyCase(w.text, style, smallCase));
      return { w, px, font, text, width: estimateWidth(text, px, font) };
    });
    let total = items.reduce((a, it) => a + it.width, 0) + gapTop * Math.max(0, items.length - 1);
    let x = cxQ - total / 2;
    items.forEach((it) => {
      const cx = x + it.width / 2;
      x += it.width + gapTop;
      const isScript = it.w === scriptWord && (style.art || L.urdu);
      const st = strokeFor(style, it.px, it.font);
      const an = sukoonAnim(style, isScript ? "script" : "small", it.px, grp, grpEnd, it.w.start);
      evs.push(makeEvent(W, {
        start: Math.max(0, it.w.start - an.pre), end: grpEnd,
        word: it.text, px: it.px, font: it.font, italic: false,
        weight: isScript ? (!style.art && urduWord(it.w.text) ? 500 : (style.sw || null)) : smallWeight,
        color: isScript ? accentQ : (style.art ? "#ffffff" : (style.color || "#ffffff")),
        x: cx, yCenter: topCenterY - (isScript ? scriptPx * 0.13 : 0),
        fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs, dy: an.dy,
        scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom,
        outline: 0, shadow: st.shad,
      }));
    });
    // v303 art: Urdu layer script ke oopar chhota sa
    if (style.art && L.urdu && scriptWord && urduWord(scriptWord.text)) {
      const anU = sukoonAnim(style, "script", scriptPx * 0.55, grp, grpEnd, scriptWord.start);
      evs.push(makeEvent(W, {
        start: Math.max(0, scriptWord.start - anU.pre), end: grpEnd,
        word: urduWord(scriptWord.text), px: scriptPx * 0.55, font: "Noto Nastaliq Urdu", italic: false,
        weight: 500, color: accentQ, x: cxQ, yCenter: topCenterY - scriptPx * 0.62,
        fadeMs: anU.fadeMs, fadeOutMs: anU.fadeOutMs, dy: anU.dy,
        scaleFrom: anU.scaleFrom, scaleMs: anU.scaleMs, anchorMid: anU.anchorMid, motionEnd: anU.motionEnd, blurFrom: anU.blurFrom,
        outline: 0, shadow: Math.max(1, scriptPx * 0.04),
      }));
    }
  }
  // keyword event (v295 main layer)
  const anK = sukoonAnim(style, "key", keyPx, grp, grpEnd, words[kiQ].start);
  if (L.main) evs.push(makeEvent(W, {
    start: Math.max(0, words[kiQ].start - anK.pre), end: grpEnd,
    word: keyText, px: keyPx, font: style.font, italic: false,
    weight: style.weight, color: style.color || "#ffffff",
    x: cxQ, yCenter: cyQ, fadeMs: anK.fadeMs, fadeOutMs: anK.fadeOutMs,
    dy: anK.dy, scaleFrom: anK.scaleFrom, scaleMs: anK.scaleMs, anchorMid: anK.anchorMid, motionEnd: anK.motionEnd, blurFrom: anK.blurFrom, alpha: 1, /* v343 keyword saaf safed */
    outline: 0, shadow: Math.max(1, keyPx * 0.045),
  }));
  // post lines events
  bpQ.lines.forEach((lineQ, li) => {
    const ln = layoutLine(lineQ, postPx, smallFont, bpQ.gap, W, cxQ);
    const yCenter = postFirstCenterY + li * postPx * 1.36;
    lineQ.forEach((it, i) => {
      // postWords mein tartib se word object (lines wrap hone par bhi sahi)
      const wObj = postWords[bpQ.lines.slice(0, li).reduce((a, l) => a + l.length, 0) + i];
      const st = strokeFor(style, postPx, smallFont);
      const an = sukoonAnim(style, "small", postPx, grp, grpEnd, wObj.start);
      evs.push(makeEvent(W, {
        start: Math.max(0, wObj.start - an.pre), end: grpEnd,
        word: it.text, px: postPx, font: smallFont, italic: false,
        weight: smallWeight, color: style.art ? "#ffffff" : (style.color || "#ffffff"),
        x: ln[i].cx, yCenter, fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs,
        dy: an.dy, scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom,
        outline: 0, shadow: st.shad,
      }));
    });
  });
  return evs;
}

// ---- main ----------------------------------------------------------------
function buildAss(meta) {
  const style = Object.assign({
    layout: "phrase", font: "Anton", font2: "Poppins", font3: "Archivo",
    weight: 900, weight3: 800, size: 1, sizeMul: 1,
    color: "#ffffff", accent: "#ff1f2c", posY: 0.78,
    upper: false, low: false, italic: false,
    stroke: true, shadow: true, contrast: false,
    wordsPerLine: 5, mode: "full", quranCycle: true,
  }, meta.style || {});
  const settings = Object.assign({ aspect: "9:16", quality: "1080" }, meta.settings || {});
  let W, H;
  if (settings.aspect === "16:9") { W = settings.quality === "720" ? 1280 : 1920; H = settings.quality === "720" ? 720 : 1080; }
  else if (settings.aspect === "1:1") { W = settings.quality === "720" ? 720 : 1080; H = W; }
  else { W = settings.quality === "720" ? 720 : 1080; H = settings.quality === "720" ? 1280 : 1920; }
  style.aspect = settings.aspect;
  const words = (meta.words || []).filter((w) => w && w.text).map((w) => ({
    text: fixRomanWord(String(w.text)), code: w.code || "", page: +w.page || 0, endMark: !!w.endMark,
    start: +w.start || 0, end: (+w.end || 0) > (+w.start || 0) ? +w.end : (+w.start || 0) + 0.3, imp: !!w.imp,
  }));
  /* v275 Arabic: sirf Arabic V2 line — Roman/small/script layout band */
  if (style.arabic || words.some((w) => /[\u0600-\u06FF]/.test(w.text || ""))) {
    style.arabic = true; style.layout = "quran"; if (!meta.style || meta.style.posY == null) style.posY = 0.5; // v285 position slider
    style.upper = false; style.mode = "full";
  }
  const active = activeWords(words, style);
  const groups = (meta.groups && meta.groups.length)
    ? meta.groups.map((g) => ({ words: (g.words||[]).map((w)=>Object.assign({},w,{text:fixRomanWord(String(w.text||""))})), start: g.start, end: g.end })) /* v343 groups bhi */
    : groupWords(active, style);
  const base = W * 0.082 * (style.size || 1) * style.sizeMul * (style.mode === "important" ? 1.18 : 1) * (settings.aspect === "16:9" ? 0.74 : 1);
  const events = [];
  groups.forEach((grp, gi) => { grp._gi = gi; /* v343 Mix */
    if (!grp.words || !grp.words.length) return;
    const next = groups[gi + 1];
    const hold = style.layout === "quran" ? 30 : 0.35;
    /* v334 overlay fix: purani line agli shuru honay se pehle
       khatam (fade out 220ms usi ke andar), crossfade nahi */
    const grpEnd = next ? Math.max(grp.start + 0.2, next.start - 0.12) : grp.end + hold;
    let evs = [];
    if (style.layout === "stacked") evs = buildStackedEvents(W, H, grp, grpEnd, style, base);
    else if (style.layout === "twoline") evs = buildTwolineEvents(W, H, grp, grpEnd, style, base);
    else if (style.layout === "quran") evs = buildQuranEvents(W, H, grp, grpEnd, style, gi, meta);
    else evs = buildPhraseEvents(W, H, grp, grpEnd, style, base); // phrase + duo
    events.push(...evs);
  });
  // v250 Quran cloud: header (Surah+ayat) + watermark, poori duration
  (meta.overlayTexts || []).forEach((o) => {
    if (!o || !o.text) return;
    events.push(makeEvent(W, {
      start: 0, end: Math.max(1, +meta.duration || 3600), word: String(o.text).slice(0, 80),
      px: Math.max(14, +o.size || 30), font: o.font || "Archivo", weight: o.weight || 700, italic: !!o.italic,
      color: o.color || "#ffffff", alpha: o.opacity == null ? 0.92 : Math.max(0, Math.min(1, +o.opacity)),
      x: W / 2, yCenter: Math.max(20, Math.min(H - 20, +o.y || 96)), fadeMs: 0, outline: 0, shadow: 2,
    }));
  });
  events.sort((a, b) => {
    const ta = a.match(/Dialogue: 0,(\d+:\d\d:\d\d\.\d\d)/);
    const tb = b.match(/Dialogue: 0,(\d+:\d\d:\d\d\.\d\d)/);
    return (ta ? ta[1] : "").localeCompare(tb ? tb[1] : "");
  });
  const head = [
    "[Script Info]",
    "Title: Lafzo Server Export",
    "ScriptType: v4.00+",
    "PlayResX: " + W,
    "PlayResY: " + H,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "YCbCr Matrix: TV.709",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Lafzo," + mapFont(style.font) + "," + Math.round(base) + ",&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,8,0,0,0,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  return { ass: head.join("\n") + "\n" + events.join("\n") + "\n", width: W, height: H, groups: groups.length, events: events.length };
}

module.exports = { buildAss, groupWords, keyIndex, hexToAss, assTime };
