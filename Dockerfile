# Lafzo Server Export — Phase 1
# Railway Free tier (no card) par chalne wala image: Node 20 + ffmpeg + Lafzo fonts.
# Build: Railway apne builder se banata hai (Dockerfile auto-detect).
# Port: Railway $PORT env deta hai; server.js usi par sunta hai (default 8080).
FROM node:20-slim

ENV DEBIAN_FRONTEND=noninteractive

# ffmpeg + fontconfig + curl (fonts download ke liye)
RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg curl ca-certificates fontconfig python3 python3-pip git \
    && rm -rf /var/lib/apt/lists/*
RUN pip3 install --break-system-packages -U yt-dlp bgutil-ytdlp-pot-provider
RUN git clone --depth 1 https://github.com/Brainicism/bgutil-ytdlp-pot-provider /opt/bgutil && cd /opt/bgutil/server && npm install && npx tsc

# Lafzo fonts (Google Fonts, OFL/Apache license — free): app ke TEMPLATES wale fonts.
# Koi file 404 ho to build NAHI tootegi (|| true) — us font ka fallback lagega.
RUN mkdir -p /usr/share/fonts/truetype/lafzo && cd /usr/share/fonts/truetype/lafzo && \
  for spec in \
    "ofl/anton Anton-Regular.ttf" \
    "ofl/montserrat Montserrat[wght].ttf" \
    "ofl/archivo Archivo[wdth,wght].ttf" \
    "ofl/archivoblack ArchivoBlack-Regular.ttf" \
    "ofl/bebasneue BebasNeue-Regular.ttf" \
    "ofl/oswald Oswald[wght].ttf" \
    "ofl/barlowcondensed BarlowCondensed-Regular.ttf" \
    "ofl/barlowcondensed BarlowCondensed-Bold.ttf" \
    "ofl/cinzel Cinzel[wght].ttf" \
    "ofl/cormorantgaramond CormorantGaramond[wght].ttf" \
    "ofl/cormorantgaramond CormorantGaramond-Italic[wght].ttf" \
    "ofl/titanone TitanOne-Regular.ttf" \
    "ofl/playfairdisplay PlayfairDisplay[wght].ttf" \
    "ofl/playfairdisplay PlayfairDisplay-Italic[wght].ttf" \
    "ofl/dmserifdisplay DMSerifDisplay-Regular.ttf" \
    "ofl/dmserifdisplay DMSerifDisplay-Italic.ttf" \
    "ofl/greatvibes GreatVibes-Regular.ttf" \
    "ofl/allura Allura-Regular.ttf" \
    "ofl/pinyonscript PinyonScript-Regular.ttf" \
    "ofl/alexbrush AlexBrush-Regular.ttf" \
    "ofl/dancingscript DancingScript[wght].ttf" \
    "ofl/sacramento Sacramento-Regular.ttf" \
    "ofl/parisienne Parisienne-Regular.ttf" \
    "ofl/caveat Caveat[wght].ttf" \
    "ofl/kalam Kalam-Regular.ttf" \
    "ofl/kalam Kalam-Bold.ttf" \
    "ofl/shadowsintolight ShadowsIntoLight.ttf" \
    "ofl/pacifico Pacifico-Regular.ttf" \
    "apache/permanentmarker PermanentMarker-Regular.ttf" \
    "ofl/bricolagegrotesque BricolageGrotesque[opsz,wdth,wght].ttf" \
    "ofl/spacegrotesk SpaceGrotesk[wght].ttf" \
    "apache/luckiestguy LuckiestGuy-Regular.ttf" \
    "ofl/inter Inter[opsz,wght].ttf" \
    "ofl/poppins Poppins-Regular.ttf" \
    "ofl/poppins Poppins-Bold.ttf" \
    "ofl/rubik Rubik[wght].ttf" \
    "ofl/plusjakartasans PlusJakartaSans[wght].ttf" \
    "ofl/notonastaliqurdu NotoNastaliqUrdu[wght].ttf" \
    "ofl/notonaskharabic NotoNaskhArabic[wght].ttf" \
    "ofl/amiri Amiri-Regular.ttf" \
    "ofl/amiri Amiri-Bold.ttf" \
    "ofl/amiriquran AmiriQuran-Regular.ttf" \
    "ofl/scheherazadenew ScheherazadeNew-Regular.ttf" \
    "ofl/gulzar Gulzar-Regular.ttf" \
    "ofl/arefruqaa ArefRuqaa-Regular.ttf" \
    "ofl/arefruqaa ArefRuqaa-Bold.ttf" \
    "ofl/reemkufi ReemKufi[wght].ttf" \
    "ofl/elmessiri ElMessiri[wght].ttf" \
    "ofl/markazitext MarkaziText[wght].ttf" \
    "ofl/lateef Lateef-Regular.ttf" \
    "ofl/lateef Lateef-Bold.ttf" \
    "ofl/harmattan Harmattan-Regular.ttf" \
    "ofl/harmattan Harmattan-Bold.ttf" \
    "ofl/mirza Mirza-Regular.ttf" \
    "ofl/mirza Mirza-Bold.ttf" \
    "ofl/rakkas Rakkas-Regular.ttf" \
    "ofl/lalezar Lalezar-Regular.ttf" \
    "ofl/katibeh Katibeh-Regular.ttf" \
    "ofl/cairo Cairo[wght].ttf" \
    "ofl/tajawal Tajawal-Regular.ttf" \
    "ofl/tajawal Tajawal-Bold.ttf" \
    "ofl/almarai Almarai-Regular.ttf" \
    "ofl/almarai Almarai-Bold.ttf" \
  ; do \
    set -- $spec; \
    url=$(echo "$2" | sed 's/\[/%5B/g; s/\]/%5D/g'); \
    curl -sfL --max-time 30 -o "$2" "https://raw.githubusercontent.com/google/fonts/main/$1/$url" || echo "FONT MISS: $2"; \
  done; \
  curl -sfL --max-time 30 -o "UthmanicHafs1Ver18.ttf" "https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.ttf" || echo "FONT MISS: UthmanicHafs"; \
  fc-cache -f >/dev/null 2>&1; \
  fc-list | grep -ci "lafzo" || true

WORKDIR /app
COPY package.json server.js ass.js fonts.js ./
RUN mkdir -p jobs

# Railway $PORT env deta hai (server.js default 8080). Koi secret yahan nahi —
# EXPORT_KEY Railway dashboard mein Variables se set hoga.
# NOTE: ENV PORT yahan hardcode NAHI karna — Railway ka $PORT override karta hai.
ENV MAX_CONCURRENT=1
ENV MAX_UPLOAD_MB=200
ENV MAX_DURATION_S=120

EXPOSE 8080
CMD ["sh","-c","node /opt/bgutil/server/build/main.js & node server.js"]
