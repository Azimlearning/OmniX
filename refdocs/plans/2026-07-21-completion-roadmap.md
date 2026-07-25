# Plan — Completion roadmap: everything between here and "OmniX is done"

> Written 2026-07-21, from the state at commit `068d678`. This is the umbrella plan for finishing the
> project; each non-trivial phase below still gets (or already has) its own plan/execution doc per
> CLAUDE.md rule 2. "Done" is defined at the bottom — against the PRD's own scope (§5, §9), not an
> open-ended wishlist.

## Where the project stands (honest snapshot)

| Phase | State |
|---|---|
| P0 Foundation | ✅ Done |
| P1 PDF Manager | ✅ Done, except 3 functions (sign, HTML→PDF, Markdown→PDF) never live-verified — needs Docker up once |
| P2 Image Editor | ✅ Done; Gemini-primary blocked on Google billing (falls to OpenAI); multi-image blend deferred |
| P3 Video Editor | ✅ Done + browser-verified; `generate` blocked on fal balance only |
| P3.5 Cloud-GPU | 🔶 Built + schema confirmed (ADR-020); live GPU call needs a deployed RunPod endpoint |
| P4 Face/AR | 🔶 Stage A ✅; Stage B built, live-gated on fal (+ ADR-019 schema check); Stage C not started |
| P5 Polish | ⬜ Not started |

Every remaining blocker is one of two kinds: **(a) account/billing actions only the user can do**, or
**(b) planned code work**. Nothing is mid-broken; `tsc`/`build` clean, 90/90 own-code tests pass.

---

## Phase 1 — The Gate-Closing Session (user actions + live verification, ~1 session)

One sitting, user + agent together. This converts five "built, not live-verified" items to done and
is the highest-leverage remaining work. Tracked in memory as the batched API-key pass.

**User actions (in any order):**
1. **fal.ai top-up** — fal.ai/dashboard/billing (a few dollars).
2. **Gemini billing** — enable billing on the OmniX Google AI Studio project.
3. **RunPod deploy** — Serverless endpoint from `runpod/worker-comfyui:5.8.6-flux1-schnell`
   (min workers 0, 16GB+ VRAM GPU); put `RUNPOD_API_KEY` + `RUNPOD_IMAGE_ENDPOINT_ID` in `.env.local`.
4. **Rotate the HF token** (it was pasted in chat once — security hygiene, 2 minutes).
5. **Start Docker Desktop** (for the P1 Stirling checks).

**Agent verification per action (immediately after each):**
- fal → live-run `/api/video/generate` AND `/api/face/swap`; the swap run also settles ADR-019's
  ASSUMED `fal-ai/face-swap` field names (fix `fal-faceswap.ts`'s mapping if wrong — isolated by design).
- Gemini → re-run `/api/image/generate`, confirm `provider: gemini-2.5-flash-image`.
- RunPod → `force:'gpu'` generate; first call is slow (32GB image pull), confirm a real FLUX PNG +
  per-second cost in the ledger. Closes P3.5 execution task G7.
- Docker → live-run `/api/pdf/sign`, `/api/pdf/convert-from-html`, `/api/pdf/convert-from-markdown`
  (expect the Stirling defaults-not-applied pattern may need one debugging pass, per P1 history).
- Update STATUS/CHANGELOG; **P1, P2, P3, P3.5 all flip to fully-done** and P4 Stage B goes live.

## Phase 2 — P4 Stage C: video face swap + Cloud-GPU FaceFusion (~1–2 sessions, needs Phase 1's RunPod + fal)

Per the P4 plan (2026-06-24) and PRD §5.4. Own execution doc required before code.
- **C1 — Video swap via fal** (managed default): extend `swapFaceChain` usage with a video variant —
  fal's video face-swap/animation endpoint (async/queue), new `/api/face/swap-video` through
  `startJob` (this one is genuinely long-running, unlike the photo swap), same consent+watermark
  boundary in the route. Research the current fal video-swap model id first (the model catalog has
  churned — see the deprecated easel lesson, ADR-019).
- **C2 — Cloud-GPU FaceFusion entry**: a second RunPod endpoint (FaceFusion worker) appended
  `kind:'gpu'` to the face chains; reuses `filterChainByForce` for "use unrestricted" on faces.
  Watermark/consent still apply — lane-independent by design (ADR-007).
- **Out of scope, stays out**: real-time streaming swap (PRD marks it aspirational, Phase 4+).

## Phase 3 — P5 Polish (~2–3 sessions, no external gates — can interleave with Phase 2)

PRD §9's P5 row: "Cost dashboard, 'spend so far', history, unified export, provider-chain toggles,
cost + consent guardrails." Own plan/execution docs when started. Suggested cut:
- **5a — Cost dashboard + history** (highest value): a `/dashboard` (or home-page) view over the
  existing SQLite jobs/cost ledger — spend so far (total, per module, per provider), job history with
  outputs, re-open/reveal-in-folder links. Pure read-side UI; the data has been accumulating since P0.
- **5b — Unified export + workspace browser**: one place to browse `~/OmniX/workspace/*` outputs
  across modules and copy/export them.
- **5c — Provider-chain visibility/toggles**: show each function's chain order + which lanes are
  configured (env-key presence), per-function "prefer X" overrides if wanted — read `config/providers.ts`
  as the source of truth rather than duplicating it.
- **5d — Guardrail polish**: surface per-job cost at submit time where estimable; consent/watermark
  UX review on the face flows.
- **5e — Housekeeping**: `.env.local.example` audit, README refresh, prune dead code, one full
  regression pass (bun test + build + a browser click-through of all four modules).

## Phase 4 — Deferred fast-follows (optional, post-"done"; do only if wanted)

None of these block completion — the PRD lists them as deferred/optional:
- P2 **multi-image blend** (generalize `sourceImage` → array through the chain).
- **Jeeliz GL filters** on /face (Stage A fast-follow; MediaPipe loop already proves the pipeline).
- **MotionForge effect registry** (expose the other 8 effects data-driven; render pipeline is done).
- **PDF batch pipelines** (deliberately deferred — Stirling reliability concerns, ADR/P1 notes).
- **Local engine lane** (`engines/*`) — only meaningful if a GPU box is ever added (D-19).
- **Full C2PA signing** upgrade to the watermark module (ADR-019 flagged as a separate spec).

## Definition of done (PRD-scoped)

OmniX is **complete** when:
1. All four modules' PRD §5 function tables are ✅ **live-verified** (not just built) — the only
   remaining ones are enumerated in Phase 1 + Phase 2.
2. All three lanes work end-to-end for at least one function each: managed ✅ (many), Cloud-GPU
   (Phase 1 RunPod run), browser ✅ (AR). Local lane explicitly excluded (D-19, no GPU).
3. P5's polish list (Phase 3) is delivered.
4. Docs current: STATUS reflects reality, every ADR-flagged ASSUMED is either confirmed or
   consciously carried, CHANGELOG has the closing entries.

**Estimated remaining effort:** Phase 1 ≈ one focused session (mostly waiting on account setups);
Phases 2–3 ≈ 3–5 working sessions total. The project is roughly **85% done** by function count, with
the remaining 15% dominated by P5 UI work and the two face Stage C integrations.
