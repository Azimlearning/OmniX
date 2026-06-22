#!/usr/bin/env bash
# OmniX — clone external source projects.
# See refdocs/OmniX-PRD.md §7 (Repository Sourcing Plan) for what each repo is and why.
# Shallow clones (--depth 1) to save disk on a laptop. Add vendor/, engines/, reference/ to .gitignore.
set -euo pipefail

# ── 🔧 FORK/EMBED — code becomes part of OmniX ──────────────────────────────
mkdir -p vendor
git clone --depth 1 https://github.com/opencut-app/opencut-classic.git      vendor/opencut       # video timeline UI — CLASSIC/stable repo (the rewrite lives at opencut-app/opencut). PRD OQ-6/D-20. The editor we embed is apps/web.
git clone --depth 1 https://github.com/codedbytahir/motionforge.git         vendor/motionforge   # programmatic video gen (free Remotion alt)
git clone --depth 1 https://github.com/jeeliz/jeelizFaceFilter.git          vendor/jeeliz        # browser AR face filters

# ── 🖥️ OPTIONAL LOCAL ENGINES — private/free generation, GPU-recommended ────
# Off by default on CPU-only hardware (slow). Same engines power the rented Cloud-GPU lane.
mkdir -p engines
git clone --depth 1 https://github.com/comfyanonymous/ComfyUI.git           engines/comfyui      # local image gen/edit (GPL — kept as separate engine, not linked into app)
git clone --depth 1 https://github.com/invoke-ai/InvokeAI.git               engines/invokeai     # friendlier local image UI
git clone --depth 1 https://github.com/facefusion/facefusion.git            engines/facefusion   # local face swap (photo+video)
git clone --depth 1 https://github.com/wunjo-ce/wunjo.git                   engines/wunjo        # local lip-sync / voice / extras
git clone --depth 1 https://github.com/hacksider/Deep-Live-Cam.git          engines/deep-live-cam # local real-time swap (future)

# ── 📖 REFERENCE — study only (optional, large) ─────────────────────────────
mkdir -p reference
# git clone --depth 1 https://github.com/GNOME/gimp.git                     reference/gimp

# ── 🐳 RUN AS SERVICE — prefer Docker image; clone only to customize ────────
# Stirling PDF runs via:  docker run -p 8080:8080 docker.stirlingpdf.com/stirlingtools/stirling-pdf:latest
# git clone --depth 1 https://github.com/Stirling-Tools/Stirling-PDF.git    reference/stirling-pdf

echo "✅ Done."
echo "   • MediaPipe → @mediapipe/tasks-vision npm package (no clone)."
echo "   • Whisper   → OpenAI API by default; engines/whisper optional if a GPU is added."
echo "   • FFmpeg    → install the system binary; called via fluent-ffmpeg."
