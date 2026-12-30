<div align="center">

<img src="docs/brand/kit/favicon.svg" width="88" alt="OmniX order ticket logo">

# OmniX

**PDF, video, image and face tools in one app you run yourself.**<br>
75 tools for one person. The file tools are free and run on your own machine; the AI tools are pay-per-use and show an estimated price first.

<p>
  <img src="https://img.shields.io/badge/Tools-75-c1e82e?style=for-the-badge" alt="75 tools">
  <img src="https://img.shields.io/badge/Tests-147_passing-2ea44f?style=for-the-badge" alt="Tests: 147 passing">
  <img src="https://img.shields.io/badge/Subscription-none-111111?style=for-the-badge" alt="No subscription">
</p>

<sub>built with</sub>

<p>
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-20232a?style=flat&logo=react&logoColor=61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Bun-000000?style=flat&logo=bun&logoColor=white" alt="Bun">
  <img src="https://img.shields.io/badge/SQLite-003b57?style=flat&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/FFmpeg-007808?style=flat&logo=ffmpeg&logoColor=white" alt="FFmpeg">
</p>

</div>

<p align="center"><img src="docs/readme/home.jpg" width="820" alt="OmniX home page with the four counters, the getting started list and the latest files"></p>

---

Shrinking a PDF, cutting a clip and removing a background usually means three websites, three accounts and at least one
subscription. OmniX puts those jobs in one place. File work happens on your own machine. When a tool does send
something to an AI service, its card says so and shows the estimated price before you press the button.

**Use it now at [omnix-phi.vercel.app](https://omnix-phi.vercel.app).** No account is needed. The video tools, canvas and camera filters work inside your browser. PDF tools send your file to the server, and it is deleted within two days.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer, [bun](https://bun.sh), and [FFmpeg](https://ffmpeg.org/download.html) on your PATH for the video tools.

```bash
git clone https://github.com/Azimlearning/OmniX.git && cd OmniX
bun install
cp .env.local.example .env.local   # optional: only the AI tools need keys
bun dev
```

Open <http://localhost:3000>. A short tour shows you around on the first visit. Results are saved in `~/OmniX/workspace`.

## What it does

| | |
|---|---|
| **PDF**, 59 tools | Merge, split, reorder, compress, convert to and from Office, read scans (OCR), sign with a certificate, protect, unlock, redact, compare, fill in forms. Redacted words are removed from the file, not just covered. Only "Ask Claude" is paid. |
| **Video**, 10 tools | Trim, join, convert, extract audio and add subtitles with FFmpeg, or open the full timeline editor. AI captions and AI video are paid. |
| **Image**, 3 tools | A layer canvas with crop, eraser, filters and text, free. AI generate and edit are paid. |
| **Face**, 3 tools | Live filters that stay in your browser, free. AI face swaps are paid, always ask you to confirm permission, and label the result as AI. Only the owner can turn the label off. |
| **The Ledger** | Every job with its file, and an estimate of everything the paid services have charged. |

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/readme/pdf.jpg" alt="PDF tools page with search and categories"><br><sub><b>PDF tools.</b> Search by what you want to do, such as "shrink" or "password".</sub></td>
    <td width="50%"><img src="docs/readme/editor.jpg" alt="Timeline video editor"><br><sub><b>Timeline editor.</b> OpenCut, built in, saving to your own folder.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/canvas.jpg" alt="Layer canvas with a text layer selected"><br><sub><b>Layer canvas.</b> Works in the browser, no AI involved.</sub></td>
    <td width="50%"><img src="docs/readme/ledger.jpg" alt="The Ledger with spend, services and recent jobs"><br><sub><b>The Ledger.</b> What ran, where the file is, what it cost.</sub></td>
  </tr>
</table>

## Architecture

<p align="center">
  <img src="docs/readme/architecture.png" width="820" alt="Architecture: the browser calls Next.js routes; file tools run in the app, AI tools go through the provider router, and both are recorded in the jobs database">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```text
flowchart TB
    subgraph web["Browser · Next.js pages"]
        pages["Tool pages<br/>upload, settings, download"]
        inside["Runs here only<br/>canvas, live filters, timeline editor,<br/>and all video tools on the website"]
    end
    subgraph server["Your server · Next.js routes"]
        pdf["lib/boas-pdf<br/>PDF engine"]
        ff["lib/ffmpeg + lib/video<br/>background jobs"]
        router["lib/providers<br/>provider router with fallbacks"]
    end
    ai["Paid AI services<br/>Claude, Gemini, OpenAI,<br/>fal.ai, Hugging Face, RunPod"]
    db[("Jobs and cost ledger<br/>SQLite or Neon")]
    files[("Your files<br/>disk or Vercel Blob")]
    pages --> pdf & ff & router
    inside -- "save" --> server
    router --> ai
    server -- "every job" --> db
    server -- "every result" --> files
```

</details>

Keys stay on the server and are never sent to the browser. Each AI feature has an ordered list of services: if one
fails, the next is tried, and every attempt is written to the ledger with its estimated cost.
The full design is in [`refdocs/OmniX-PRD.md`](refdocs/OmniX-PRD.md), the reasons behind it in [`DECISIONS.md`](refdocs/changelog/DECISIONS.md).

## Honest limits

- **One owner.** There are no accounts. On the public site everyone gets the free tools, and only the owner can sign in.
- **The website makes videos in your browser**, so it needs a current version of Chrome, Edge or Safari, and a long clip depends on how fast your computer is. A local install uses FFmpeg. Video face swap needs a local install.
- **PDF text:** stamped text supports Latin, Greek and Cyrillic letters. OCR reads English. Word and Excel output keeps the text and tables, not the page design.
- **Redact:** on a page that has real text, words that appear only inside a photo are not found. Check the result before you share it.
- **AI tools have not all been run with real credit.** Photo face swap was moved to new services on 2026-12-30 and has not been judged on a real swap yet.
- **Browsers:** tested in Chrome only.
- **Costs are estimates.** Your provider's bill is the real figure.

## Tests

| What | Command |
|---|---|
| Unit and engine tests (147) | `bun run test` |
| 12 PDF tools against the built app | `bun run build && bun run start`, then `bun run smoke http://localhost:3000` |
| Lint | `bun run lint` |

## Deployment

On Vercel, set `OMNIX_OWNER_PASSWORD`, `OMNIX_STORAGE_MODE=blob` and `OMNIX_DB_MODE=neon` with their keys. A long random `CRON_SECRET`
lets the daily clean-up of visitors' files run. Every setting is explained in [`.env.local.example`](.env.local.example). `OMNIX_PUBLIC=1` opens a hosted copy
to everyone: visitors get the free tools, and the owner still signs in for the rest.

## Repository layout

```text
app/          pages and API routes, one folder per tool
components/   screens; components/video/opencut is the embedded editor
lib/          PDF engine, FFmpeg, AI providers, jobs, storage, sign-in
config/       the order in which AI services are tried
deploy/       optional media worker and the Neon schema
Design/       the visual system
refdocs/      status, requirements, decisions, plans, changelog, research
scripts/      smoke test, and a script that fetches the upstream sources
```

## Built on

OmniX joins together work by other people. Thank you.

**Inside the app**

| Project | Licence | Used for |
|---|---|---|
| [OpenCut classic](https://github.com/opencut-app/opencut-classic) | MIT | Timeline editor, embedded and adapted |
| [MotionForge](https://github.com/codedbytahir/motionforge) | MIT | Kinetic text videos, embedded and adapted |
| [FFmpeg](https://github.com/FFmpeg/FFmpeg) | LGPL/GPL | Video and audio work, run as a separate program |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) | Apache-2.0 | Face landmarks for the live filters |
| [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) | MIT | Writing and encrypting PDFs |
| [PDF.js](https://github.com/mozilla/pdf.js) | Apache-2.0 | Reading and drawing PDFs |
| [Tesseract.js](https://github.com/naptha/tesseract.js) | Apache-2.0 | Reading scanned pages |
| [signpdf](https://github.com/vbuch/node-signpdf) | MIT | Certificate signatures |
| [Konva](https://github.com/konvajs/konva) | MIT | Layer canvas |

**Can be added as separate local or rented engines, not part of this repository:**
[ComfyUI](https://github.com/comfyanonymous/ComfyUI) (GPL), [InvokeAI](https://github.com/invoke-ai/InvokeAI) (Apache-2.0),
[FaceFusion](https://github.com/facefusion/facefusion), [Wunjo CE](https://github.com/wunjo-ce/wunjo) (MIT) and
[Deep-Live-Cam](https://github.com/hacksider/Deep-Live-Cam).

**Studied for features and design:** [Stirling PDF](https://github.com/Stirling-Tools/Stirling-PDF),
[JeelizFaceFilter](https://github.com/jeeliz/jeelizFaceFilter) (Apache-2.0),
[GIMP](https://github.com/GNOME/gimp) (GPL) and [Whisper](https://github.com/openai/whisper) (MIT).

[`scripts/clone-sources.sh`](scripts/clone-sources.sh) fetches the upstream sources into folders that git ignores.

## Face swaps

Swapping the face of a real person without their permission can be illegal. OmniX asks for confirmation before every
swap, on the server as well as on the page, and does not support illegal content.

## Author

[Azimlearning](https://github.com/Azimlearning)

## Licence

No open-source licence has been chosen for OmniX's own code, so all rights are reserved. The projects above keep their own licences.
