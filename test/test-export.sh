#!/bin/bash
# Lafzo Server Export — local end-to-end test
# Server start karo, 2 test renders (stacked + quran), ffprobe verify, frames nikalo.
set -u
DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"
VIDEO="$HOME/workspace/user/media_library/video/7a/7a78ff6715275528dc3952f61913316ce255433b2ab4e07dafb79a2f0cdfd6ef.mp4"
PORT="${PORT:-8091}"
BASE="http://127.0.0.1:$PORT"
mkdir -p test/frames test/jobs
rm -rf test/jobs/* test/frames/* 2>/dev/null

echo "== server start (port $PORT) =="
PORT=$PORT JOBS_DIR="$DIR/test/jobs" node server.js > test/server.log 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
for i in $(seq 1 30); do
  curl -sf "$BASE/health" >/dev/null 2>&1 && break
  sleep 0.5
done
curl -sf "$BASE/health" || { echo "FAIL: server health nahi"; cat test/server.log; exit 1; }
echo "health OK"

run_test() {
  local name="$1" meta="$2" out="$3"
  echo ""
  echo "== $name =="
  local t0=$(date +%s%N)
  local resp job up
  resp=$(curl -sf -X POST "$BASE/export" -H 'Content-Type: application/json' --data-binary "@$meta") \
    || { echo "FAIL: POST /export"; return 1; }
  job=$(echo "$resp" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).jobId))")
  echo "job: $job"
  curl -sf -X PUT "$BASE/export/$job/video" -H 'Content-Type: video/mp4' --data-binary "@$VIDEO" >/dev/null \
    || { echo "FAIL: PUT video"; return 1; }
  echo "video uploaded"
  local status="" tries=0
  while [ $tries -lt 120 ]; do
    status=$(curl -sf "$BASE/export/$job")
    st=$(echo "$status" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(j.status+'|'+Math.round(j.progress*100))})")
    echo "  poll: $st"
    case "$st" in done*|error*) break;; esac
    tries=$((tries+1)); sleep 2
  done
  local t1=$(date +%s%N)
  local wall_ms=$(( (t1-t0)/1000000 ))
  echo "wall time: ${wall_ms}ms"
  case "$st" in
    done*) ;;
    *) echo "FAIL: status $st"; echo "$status"; return 1;;
  esac
  curl -sf "$BASE/export/$job/download" -o "$out" || { echo "FAIL: download"; return 1; }
  echo "downloaded: $(stat -c%s "$out") bytes"
  echo "-- ffprobe --"
  ffprobe -v error -show_entries stream=codec_name,codec_type,width,height,r_frame_rate,pix_fmt,sample_rate,channels -show_entries format=duration -of default=noprint_wrappers=1 "$out"
  # checks
  local w h fps pix sr
  w=$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 "$out")
  h=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$out")
  fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$out")
  pix=$(ffprobe -v error -select_streams v:0 -show_entries stream=pix_fmt -of csv=p=0 "$out")
  sr=$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "$out")
  local nstreams
  nstreams=$(ffprobe -v error -show_entries stream=codec_type -of csv=p=0 "$out" | wc -l)
  echo "CHECK size=${w}x${h} fps=$fps pix=$pix audio_sr=$sr streams=$nstreams"
  [ "$w" = "1080" ] && [ "$h" = "1920" ] && [ "$fps" = "30/1" ] && [ "$pix" = "yuv420p" ] && [ "$sr" = "48000" ] \
    && echo "PASS: $name ($((wall_ms/1000)).$((wall_ms%1000/100))s wall)" \
    || echo "FAIL-CHECKS: $name"
}

run_test "TEST 1 — stacked / Creator Blue" "test/sample-captions-stacked.json" "test/out-stacked.mp4"
run_test "TEST 2 — quran / Quran Gulshaan" "test/sample-captions-quran.json" "test/out-quran.mp4"

# TEST 3 — green export (bina video upload)
echo ""
echo "== TEST 3 — green screen (no video) =="
node -e "
const fs=require('fs');
const m=JSON.parse(fs.readFileSync('test/sample-captions-stacked.json','utf8'));
m.settings.green=true; m.settings.bgColor='#00b140';
fs.writeFileSync('test/sample-captions-green.json', JSON.stringify(m));
"
resp=$(curl -sf -X POST "$BASE/export" -H 'Content-Type: application/json' --data-binary "@test/sample-captions-green.json") \
  && echo "green job: $resp" \
  || echo "FAIL: green POST"
job=$(echo "$resp" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).jobId))")
for i in $(seq 1 60); do
  st=$(curl -sf "$BASE/export/$job" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(j.status)})")
  echo "  poll: $st"
  [ "$st" = "done" ] && break
  [ "$st" = "error" ] && break
  sleep 2
done
curl -sf "$BASE/export/$job/download" -o test/out-green.mp4 && ffprobe -v error -show_entries stream=codec_name,codec_type,width,height,r_frame_rate,pix_fmt -show_entries format=duration -of default=noprint_wrappers=1 test/out-green.mp4 && echo "PASS: TEST 3 green"

echo ""
echo "== frames (visual check ke liye) =="
for f in 2 6 9.5; do
  ffmpeg -y -v error -ss "$f" -i test/out-stacked.mp4 -frames:v 1 -q:v 3 "test/frames/stacked-t$f.jpg"
  ffmpeg -y -v error -ss "$f" -i test/out-quran.mp4 -frames:v 1 -q:v 3 "test/frames/quran-t$f.jpg"
done
ls -la test/frames/
echo ""
echo "== server log (tail) =="
tail -20 test/server.log
echo "done."
