#!/usr/bin/env bash
set -euo pipefail

# Prepare two silent, landscape, ping-pong MP4s and exact-framing AVIF posters.
# Usage: scripts/prepare-ocean-assets.sh source-video.mp4 [output-directory] [segment-seconds]
INPUT="${1:?Usage: $0 source-video.mp4 [output-directory] [segment-seconds]}"
OUT="${2:-ocean-output}"
SEGMENT="${3:-10}"

command -v ffmpeg >/dev/null || { echo "ffmpeg is required" >&2; exit 1; }
command -v ffprobe >/dev/null || { echo "ffprobe is required" >&2; exit 1; }
ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264 || { echo "ffmpeg must include libx264" >&2; exit 1; }
ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libaom-av1 || { echo "ffmpeg must include libaom-av1 for AVIF posters" >&2; exit 1; }
[[ "$SEGMENT" =~ ^[0-9]+$ ]] && (( SEGMENT >= 5 && SEGMENT <= 10 )) || { echo "Segment length must be 5–10 seconds; the ping-pong output will be 10–20 seconds." >&2; exit 1; }

SOURCE_DURATION="$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$INPUT")"
awk -v d="$SOURCE_DURATION" -v s="$SEGMENT" 'BEGIN{exit !(d>=s)}' || { echo "Source video is shorter than the requested segment." >&2; exit 1; }
mkdir -p "$OUT"

encode_loop() {
  local width="$1" height="$2" bitrate="$3" maxrate="$4" bufsize="$5" output="$6"
  ffmpeg -hide_banner -y -i "$INPUT" \
    -filter_complex "[0:v]trim=duration=$SEGMENT,setpts=PTS-STARTPTS,fps=30,scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,split[forward][reverse];[reverse]reverse[backward];[forward][backward]concat=n=2:v=1:a=0[outv]" \
    -map "[outv]" -an -c:v libx264 -preset medium -profile:v high -level 4.1 \
    -pix_fmt yuv420p -r 30 -g 60 -keyint_min 60 -sc_threshold 0 \
    -b:v "$bitrate" -maxrate "$maxrate" -bufsize "$bufsize" \
    -movflags +faststart "$output"
}

encode_loop 1920 1080 2000k 2200k 4000k "$OUT/ocean-desktop.mp4"
encode_loop 1280 720 900k 1000k 1800k "$OUT/ocean-mobile.mp4"

for variant in desktop mobile; do
  if [[ "$variant" == desktop ]]; then WIDTH=1920; HEIGHT=1080; else WIDTH=1280; HEIGHT=720; fi
  ffmpeg -hide_banner -y -ss 0.1 -i "$INPUT" -frames:v 1 \
    -vf "scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},setsar=1" \
    -an -c:v libaom-av1 -still-picture 1 -crf 40 -b:v 0 -f avif "$OUT/ocean-${variant}-poster.avif"
done

desktop_bytes="$(wc -c < "$OUT/ocean-desktop.mp4")"
mobile_bytes="$(wc -c < "$OUT/ocean-mobile.mp4")"
desktop_poster_bytes="$(wc -c < "$OUT/ocean-desktop-poster.avif")"
mobile_poster_bytes="$(wc -c < "$OUT/ocean-mobile-poster.avif")"
(( desktop_bytes >= 2621440 && desktop_bytes <= 6291456 )) || { echo "Desktop MP4 must be 2.5–6 MB; got $desktop_bytes bytes. Adjust the source segment or bitrate." >&2; exit 1; }
(( mobile_bytes <= 2621440 )) || { echo "Mobile MP4 must be at most 2.5 MB; got $mobile_bytes bytes." >&2; exit 1; }
(( desktop_poster_bytes <= 122880 && mobile_poster_bytes <= 122880 )) || { echo "Each AVIF poster must be at most 120 KB." >&2; exit 1; }

cat > "$OUT/ocean-metadata.json" <<EOF
{
  "loopMode": "ping-pong",
  "sourceSegmentSeconds": $SEGMENT,
  "outputDurationSeconds": $((SEGMENT * 2)),
  "frameRate": 30,
  "desktop": {"width": 1920, "height": 1080, "bytes": $desktop_bytes, "file": "ocean-desktop.mp4"},
  "mobile": {"width": 1280, "height": 720, "bytes": $mobile_bytes, "file": "ocean-mobile.mp4"},
  "desktopPoster": {"format": "avif", "bytes": $desktop_poster_bytes, "file": "ocean-desktop-poster.avif"},
  "mobilePoster": {"format": "avif", "bytes": $mobile_poster_bytes, "file": "ocean-mobile-poster.avif"}
}
EOF

echo "Ocean assets prepared in $OUT"
cat "$OUT/ocean-metadata.json"
