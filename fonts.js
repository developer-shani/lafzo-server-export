// Lafzo Server Export — font map
// App ke Google Fonts (index.html TEMPLATES) -> server par fontconfig family.
// Docker image build ke waqt ye fonts google/fonts repo se download hote hain
// (Dockerfile dekho). Koi font na mile to neeche diya fallback lagta hai.
"use strict";

const FONT_MAP = {
  "Anton": "Anton",
  "Montserrat": "Montserrat",
  "Archivo": "Archivo",
  "Archivo Black": "Archivo Black",
  "Bebas Neue": "Bebas Neue",
  "Oswald": "Oswald",
  "Barlow Condensed": "Barlow Condensed",
  "Cinzel": "Cinzel",
  "Cormorant Garamond": "Cormorant Garamond",
  "Titan One": "Titan One",
  "Playfair Display": "Playfair Display",
  "DM Serif Display": "DM Serif Display",
  "Great Vibes": "Great Vibes",
  "Allura": "Allura",
  "Pinyon Script": "Pinyon Script",
  "Alex Brush": "Alex Brush",
  "Dancing Script": "Dancing Script",
  "Sacramento": "Sacramento",
  "Parisienne": "Parisienne",
  "Caveat": "Caveat",
  "Kalam": "Kalam",
  "Shadows Into Light": "Shadows Into Light",
  "Pacifico": "Pacifico",
  "Permanent Marker": "Permanent Marker",
  "Bricolage Grotesque": "Bricolage Grotesque",
  "Space Grotesk": "Space Grotesk",
  "Luckiest Guy": "Luckiest Guy",
  "Inter": "Inter",
  "Poppins": "Poppins",
  "Rubik": "Rubik",
  "Plus Jakarta Sans": "Plus Jakarta Sans",
  "Noto Nastaliq Urdu": "Noto Nastaliq Urdu",
  "Noto Naskh Arabic": "Noto Naskh Arabic",
  "UthmanicHafs": "KFGQPC HAFS Uthmanic Script",
  "Amiri": "Amiri", "Amiri Quran": "Amiri Quran", "Scheherazade New": "Scheherazade New",
  "Gulzar": "Gulzar", "Aref Ruqaa": "Aref Ruqaa", "Reem Kufi": "Reem Kufi",
  "El Messiri": "El Messiri", "Markazi Text": "Markazi Text", "Lateef": "Lateef",
  "Harmattan": "Harmattan", "Mirza": "Mirza", "Rakkas": "Rakkas",
  "Lalezar": "Lalezar", "Katibeh": "Katibeh", "Cairo": "Cairo",
  "Tajawal": "Tajawal", "Almarai": "Almarai",
  // Aam fallback (har system par maujood)
  "DejaVu Sans": "DejaVu Sans",
};

// Google Fonts repo (github.com/google/fonts) se Dockerfile mein download
// hone wali files — path = ofl|apache/<slug>/<file>. Variable fonts ka default
// instance istemal hota hai (libass/fontconfig support karta hai).
const FONT_FILES = [
  ["anton", "Anton-Regular.ttf"],
  ["montserrat", "Montserrat[wght].ttf"],
  ["archivo", "Archivo[wdth,wght].ttf"],
  ["archivoblack", "ArchivoBlack-Regular.ttf"],
  ["bebasneue", "BebasNeue-Regular.ttf"],
  ["oswald", "Oswald[wght].ttf"],
  ["barlowcondensed", "BarlowCondensed-Regular.ttf"],
  ["barlowcondensed", "BarlowCondensed-Bold.ttf"],
  ["cinzel", "Cinzel[wght].ttf"],
  ["cormorantgaramond", "CormorantGaramond[wght].ttf"],
  ["cormorantgaramond", "CormorantGaramond-Italic[wght].ttf"],
  ["titanone", "TitanOne-Regular.ttf"],
  ["playfairdisplay", "PlayfairDisplay[wght].ttf"],
  ["playfairdisplay", "PlayfairDisplay-Italic[wght].ttf"],
  ["dmserifdisplay", "DMSerifDisplay-Regular.ttf"],
  ["dmserifdisplay", "DMSerifDisplay-Italic.ttf"],
  ["greatvibes", "GreatVibes-Regular.ttf"],
  ["allura", "Allura-Regular.ttf"],
  ["pinyonscript", "PinyonScript-Regular.ttf"],
  ["alexbrush", "AlexBrush-Regular.ttf"],
  ["dancingscript", "DancingScript[wght].ttf"],
  ["sacramento", "Sacramento-Regular.ttf"],
  ["parisienne", "Parisienne-Regular.ttf"],
  ["caveat", "Caveat[wght].ttf"],
  ["kalam", "Kalam-Regular.ttf"],
  ["kalam", "Kalam-Bold.ttf"],
  ["shadowsintolight", "ShadowsIntoLight.ttf"],
  ["pacifico", "Pacifico-Regular.ttf"],
  ["apache/permanentmarker", "PermanentMarker-Regular.ttf"],
  ["bricolagegrotesque", "BricolageGrotesque[opsz,wdth,wght].ttf"],
  ["spacegrotesk", "SpaceGrotesk[wght].ttf"],
  ["apache/luckiestguy", "LuckiestGuy-Regular.ttf"],
  ["inter", "Inter[opsz,wght].ttf"],
  ["poppins", "Poppins-Regular.ttf"],
  ["poppins", "Poppins-Bold.ttf"],
  ["rubik", "Rubik[wght].ttf"],
  ["plusjakartasans", "PlusJakartaSans[wght].ttf"],
  ["notonastaliqurdu", "NotoNastaliqUrdu[wght].ttf"],
  ["notonaskharabic", "NotoNaskhArabic[wght].ttf"],
];

const FALLBACK_FONT = "DejaVu Sans";

function mapFont(name) {
  if (!name) return FALLBACK_FONT;
  // King Fahad Complex V2 per-page glyph font: asal family naam
  // QCF2 + 3-digit page hai (p1.ttf = "QCF2001"), QCF21 likhne se
  // libass font nahi dhoond pata tha aur ghalat glyph banta tha.
  const qcf = /^QCF2(\d+)$/.exec(name);
  if (qcf) return "QCF2" + String(+qcf[1]).padStart(3, "0");
  return FONT_MAP[name] || FALLBACK_FONT;
}

module.exports = { FONT_MAP, FONT_FILES, FALLBACK_FONT, mapFont };
