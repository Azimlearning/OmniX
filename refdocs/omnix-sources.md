# OmniX — Source References & Architecture Guide

> **OmniX** is a local-first, privacy-focused AI creative suite that handles PDF management, video editing, image editing, and AI face features — all under one unified app. No cloud. No subscriptions. No data leaks.

---

## 🧭 Product Vision

One app. Four modules. All local.

| Module | What It Replaces |
|---|---|
| PDF Manager | ilovePDF, Adobe Acrobat, Smallpdf |
| Video Editor | CapCut, Adobe Premiere, Clipchamp |
| Image Editor | Photoshop, Canva, Adobe Firefly |
| Face / AI | FaceApp, Reface, Parallel.Live |

**Core principles:**
- Runs 100% locally — nothing leaves your machine
- AI-powered features using local models or opt-in APIs
- Single Next.js frontend orchestrating multiple backend Docker services
- Open source stack — every component is forkable and auditable

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────┐
│          Next.js Frontend (1 UI)            │
│    PDF | Video | Image | Face Modules       │
└──────────────┬──────────────────────────────┘
               │ REST API calls
┌──────────────▼──────────────────────────────┐
│              Backend Services               │
│  Stirling PDF   │  FFmpeg + Whisper         │
│  ComfyUI / SD   │  FaceFusion               │
│  Claude / OpenAI│  MediaPipe (browser)      │
└─────────────────────────────────────────────┘
         All running locally via Docker
```

---

## 📦 Module 1 — PDF Manager

### Core Engine
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **Stirling PDF** | [github.com/Stirling-Tools/Stirling-PDF](https://github.com/Stirling-Tools/Stirling-PDF) | ⭐ 76k | MIT | Primary PDF engine — 60+ tools: merge, split, OCR, compress, sign, rotate, convert. Exposes REST API. Runs via Docker. |

### AI Layer
| Tool | Link | Role |
|---|---|---|
| **Claude API** | [anthropic.com/api](https://www.anthropic.com/api) | Summarize PDFs, rewrite sections, extract structured data, Q&A over documents |
| **OpenAI gpt-image-2 API** | [platform.openai.com/docs/guides/images](https://platform.openai.com/docs/guides/images) | Visual AI edits on PDF pages — inpainting, redaction, image enhancement |
| **ComfyUI** (local fallback) | [github.com/comfyanonymous/ComfyUI](https://github.com/comfyanonymous/ComfyUI) | Local Stable Diffusion — AI image features without API costs |

### Key Stirling PDF Features to Leverage
- Split, merge, compress, rotate, reorder pages
- OCR (Tesseract-powered) — make scanned PDFs searchable
- Convert: PDF ↔ Word, PDF ↔ Image, PDF ↔ HTML, Markdown ↔ PDF
- Sign PDFs, add watermarks, redact content
- Batch processing via pipelines
- REST API for programmatic integration into OmniX frontend
- Docker quick start: `docker run -p 8080:8080 docker.stirlingpdf.com/stirlingtools/stirling-pdf`

### Notes
- Stirling PDF went from side project → 76k GitHub stars + 20M downloads in under 3 years
- MIT licensed — commercial use explicitly permitted
- File privacy: all files exist only in server memory during task execution, then deleted
- Desktop app available for Windows, macOS, Linux (no Docker needed for personal use)

---

## 📦 Module 2 — Video Editor

### Core Video Engine
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **OpenCut** | [github.com/OpenCut-app/OpenCut](https://github.com/OpenCut-app/OpenCut) | ⭐ 55.9k | MIT | Core video editor UI — timeline-based, CapCut alternative. Built with Next.js + TypeScript. Fork or embed. |
| **FFmpeg** | [github.com/FFmpeg/FFmpeg](https://github.com/FFmpeg/FFmpeg) | ⭐ 48k | LGPL/GPL | Video processing backbone — cutting, encoding, transcoding, format conversion. Powers almost every video tool. |

### AI Video Features
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **Whisper** | [github.com/openai/whisper](https://github.com/openai/whisper) | ⭐ 80k | MIT | Auto-captions and subtitles, runs fully locally, best-in-class speech-to-text |
| **MotionForge** | [github.com/codedbytahir/motionforge](https://github.com/codedbytahir/motionforge) | — | MIT | Programmatic video creation with React — auto-generate reels, shorts, branded clips via code. Free Remotion alternative. |

### Notes on OpenCut
- Currently being rewritten from ground up; stable version at `opencut-app/opencut-classic`
- `opencut.app` runs the classic version; rewrite at `new.opencut.app`
- Stack: TypeScript, React, Next.js, Bun, Zustand
- MCP server coming soon — will make it programmable by AI agents
- Self-hostable, no account required, no watermarks, files stay on device

### Notes on Remotion (Alternative Reference)
- `github.com/remotion-dev/remotion` — source-available but requires company license for commercial use
- Use **MotionForge** instead for fully free programmatic video
- MotionForge features: 70+ effects, spring physics, 3D transforms, WebCodecs export, Next.js 15, React 19, Three.js + R3F, Framer Motion, deterministic frame-accurate rendering

---

## 📦 Module 3 — Image Editor

### Core Image Editing
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **GIMP** | [github.com/GNOME/gimp](https://github.com/GNOME/gimp) | — | GPL | Full Photoshop-equivalent image editor. Has scripting API (Script-Fu) for headless/programmatic use. Layers, masks, filters, RAW support. |
| **Photopea** | [photopea.com](https://www.photopea.com) | — | Free (not OSS) | Browser-based Photoshop clone — opens .PSD natively, supports smart objects, layers, masks. Reference UI inspiration. |

### AI Image Features
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **ComfyUI** | [github.com/comfyanonymous/ComfyUI](https://github.com/comfyanonymous/ComfyUI) | ⭐ 73k | GPL | Local Stable Diffusion node-based pipeline — inpainting, background removal, img2img, style transfer, upscaling. The local AI image powerhouse. |
| **InvokeAI** | [github.com/invoke-ai/InvokeAI](https://github.com/invoke-ai/InvokeAI) | ⭐ 24k | Apache 2.0 | Polished local AI image editor UI — more user-friendly than ComfyUI, same SD capabilities. Inpainting, prompt-based editing. |
| **Krita** | [github.com/KDE/krita](https://github.com/KDE/krita) | — | GPL | Digital painting + AI Diffusion plugin — sketch-to-render workflow. Reference for AI-assisted creative tools. |

### Notes
- GIMP 3.0/3.2 brought major UI upgrades — now much more approachable
- ComfyUI is the builder's choice: node graph, fully programmable, API-accessible
- InvokeAI better for end-user UX: cleaner interface, same local SD power
- For OmniX: expose ComfyUI/InvokeAI as a backend service, build your own simplified UI on top

---

## 📦 Module 4 — AI Face / Face Swap

### Face Swap (Photos + Videos)
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **FaceFusion** | [github.com/facefusion/facefusion](https://github.com/facefusion/facefusion) | ⭐ 28.8k | — | Industry-leading face swap platform. Supports images + videos. GPU accelerated (NVIDIA CUDA / Apple M-series). v3.6.1 released April 2026. |
| **Deep-Live-Cam** | [github.com/hacksider/Deep-Live-Cam](https://github.com/hacksider/Deep-Live-Cam) | — | — | Real-time face swap — single source image, live webcam or video output. Use OBS to stream. Python, `pip install -r requirements.txt`. |
| **Wunjo CE** | [github.com/wunjo-ce/wunjo](https://github.com/wunjo-ce/wunjo) | ⭐ 1.2k | MIT | All-in-one local AI media suite — face swap + lip sync + voice cloning + background removal + video generation. The Swiss Army knife. |

### Real-Time Browser Face Filters (AR)
| Tool | GitHub | Stars | License | Role |
|---|---|---|---|---|
| **JeelizFaceFilter** | [github.com/jeeliz/jeelizFaceFilter](https://github.com/jeeliz/jeelizFaceFilter) | — | Apache 2.0 | Lightweight WebGL + JS library for real-time AR face filters in browser. Integrates with Three.js, Babylon.js, Canvas2D, CSS3D. React/Three Fiber boilerplate included. |
| **MediaPipe** | [github.com/google-ai-edge/mediapipe](https://github.com/google-ai-edge/mediapipe) | ⭐ 30k | Apache 2.0 | Google's face landmark detection — runs in browser via WASM. Foundation layer for any face feature. Powers most consumer face filter apps. |

### Notes on FaceFusion
- Python-based, GPU accelerated, multiple face swap models: `inswapper_128`, `simswap_256`, `uniface_256`
- Face enhancement models: `gfpgan`, `codeformer`, `gpen_bfr`
- Supports: face debugger, face enhancer, face swapper, frame colorizer, frame enhancer, lip syncer
- Windows Installer available for non-technical users
- Actively maintained — v3.6.1 April 2026

### Notes on Deep-Live-Cam
- Select source image → click "Live" → 10-30 second preview → stream via OBS
- Built-in content restrictions: refuses to process nudity, graphic content, sensitive material
- Single image → full video face swap output saved to named directory

---

## 🔬 Research Sources — Previously Saved Reels

These entries from your Saved Tech Reels Notion database were the starting point for OmniX research:

| Entry # | Title | Instagram Link | Relevance to OmniX |
|---|---|---|---|
| #341 | OpenCut: Free Open-Source Video Editor | [Reel](https://www.instagram.com/reel/DZNiJkKAGM0/) | Video module core UI |
| #10 | Automating Video Edits with Claude Code + Remotion | [Reel](https://www.instagram.com/reel/DYYmLUmR1kJ/) | AI video automation reference |
| #228 | Full-Stack Web App for Short-Form Content Editing | [Reel](https://www.instagram.com/reel/DUarHemAaUG/) | Short-form video editing inspiration |
| #36 | AI Photo Editing Prompts | [Post](https://www.instagram.com/p/DYOCle6AdUL/) | AI image editing prompts layer |
| #33 | Side Hustle: AI Face Swapping | [Reel](https://www.instagram.com/reel/DYQF8MKTnGw/) | Face swap module concept |
| #92 | Parallel.Live App — AI Face Filter | [Reel](https://www.instagram.com/reel/DWlw-BJBhcC/) | Real-time face filter inspiration |

---

## 🛠️ Recommended Tech Stack for OmniX

```
Frontend
├── Next.js 14+ (App Router)
├── TypeScript
├── Tailwind CSS
├── Framer Motion (animations)
└── Zustand (state management)

Backend Services (Docker Compose)
├── Stirling PDF          → :8080  (PDF operations)
├── ComfyUI / InvokeAI    → :7860  (AI image processing)
├── FaceFusion            → :7865  (face swap)
├── Whisper API server    → :9000  (transcription/captions)
└── FFmpeg                → (CLI, called directly)

AI / LLM Layer
├── Claude API            → PDF intelligence, content generation
├── OpenAI gpt-image-2    → AI image edits (opt-in, cloud)
└── Local SD via ComfyUI  → AI image edits (default, private)

Video Core
├── OpenCut (forked)      → Timeline UI
├── FFmpeg                → Processing
├── MotionForge           → Programmatic generation
└── Whisper               → Auto-captions

Face / AR
├── FaceFusion            → Photo + video face swap
├── Deep-Live-Cam         → Real-time webcam swap
├── Wunjo CE              → Extended: lip sync, voice clone
├── JeelizFaceFilter      → Browser AR filters
└── MediaPipe             → Face landmark foundation
```

---

## 📋 Tools Cut / Not Included

| Tool | Reason |
|---|---|
| Shotcut / Kdenlive | Desktop NLE apps — not embeddable as components |
| Photopea | Closed source, cannot self-host or integrate |
| Krita | Digital painting focus, not core to OmniX use case |
| OpenCut-AI fork (Ekaanth) | Experimental/early — use official OpenCut + own AI layer |
| Void IDE | Code editor, not relevant to OmniX |
| Remotion | Commercial license required — use MotionForge instead |

---

## 📝 Naming Decision

**OmniX** — chosen for:
- "Omni" = everything in one (all modules)
- "X" = tech-forward, AI, extensible
- Short, brandable, domain-friendly
- Conveys power without being category-specific

Rejected alternatives: LocalForge, Creo, Nexora, Lumaris, Vaultix

---

*Last updated: June 2026*
*Reference compiled from: Saved Tech Reels Notion DB + open source research*
