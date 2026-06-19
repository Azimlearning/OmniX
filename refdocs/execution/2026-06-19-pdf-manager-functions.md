# PDF Manager — Remaining Functions Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans / subagent-driven-development to implement this plan task-by-task (if not installed, execute tasks in order with the same task-by-task review/commit discipline used for the foundation plan).

**Goal:** Finish P1's backend function set (PRD §5.1) — the 8 remaining Stirling PDF operations — completing "function first" for the PDF Manager before any UI work. The 3 remaining Claude operations (Q&A, Extract, Rewrite) need **no new backend code** (see Scope Notes) — they reuse `/api/pdf/analyze` with a different instruction, which is purely a UI concern deferred to the eventual UI pass.

**Architecture:** Extend `lib/stirling/client.ts` with one method per operation, all sharing a new private `postMultipart` helper (DRY refactor of the existing `mergePdfs` logic). Add one Next.js route per operation, each following the exact job-lifecycle pattern already proven by `/api/pdf/merge` (create job → call Stirling → write result to workspace → mark done/failed).

**Tech Stack:** Same as the foundation plan — no new dependencies needed.

---

## Source of truth for endpoints (researched and cited 2026-06-19)

All endpoints verified against the live `Stirling-Tools/Stirling-PDF` GitHub source (`main` branch). No auth needed (matches our `DOCKER_ENABLE_SECURITY=false` docker-compose setup). All use `fileInput` as the file field name (same as `merge-pdfs`), POST, and — unless noted — return the raw output file directly in the response body (same shape as `merge-pdfs`).

| # | Operation | Endpoint | Extra multipart fields | Response | Source file |
|---|---|---|---|---|---|
| 1 | Split (by page numbers) | `POST /api/v1/general/split-pages` | `pageNumbers` (string, e.g. `"1,3,5-10"`) | **ZIP** of split PDFs | `SplitPDFController.java` |
| 2 | Compress | `POST /api/v1/misc/compress-pdf` | `optimizeLevel` (string `"1"`–`"9"`) | PDF | `CompressController.java` |
| 3 | Rotate | `POST /api/v1/general/rotate-pdf` | `angle` (string, multiple of 90) | PDF | `RotationController.java` |
| 4 | Reorder pages | `POST /api/v1/general/rearrange-pages` | `pageNumbers` (string, explicit new order e.g. `"3,1,2"`) | PDF | `RearrangePagesPDFController.java` |
| 5 | OCR | `POST /api/v1/misc/ocr-pdf` | `languages` (multi-value, default `["eng"]`), `ocrType` (`"Normal"`) | PDF (only a ZIP if `sidecar=true`, which we don't use) | `OCRController.java` |
| 6 | Convert PDF → Word | `POST /api/v1/convert/pdf/word` | `outputFormat` (`"docx"`) | `.docx` | `ConvertPDFToOffice.java` |
| 7 | Convert PDF → Image | `POST /api/v1/convert/pdf/img` | `imageFormat` (`"png"`), `colorType` (`"color"`), `dpi` (`"300"`), `singleOrMultiple` (`"single"` — combines all pages into one image, avoiding ZIP complexity) | image | `ConvertImgPDFController.java` |
| 8 | Watermark (text) | `POST /api/v1/security/add-watermark` | `watermarkType` (`"text"`), `watermarkText`, `fontSize` (`"30"`), `rotation` (`"45"`), `opacity` (`"50"`), `widthSpacer` (`"50"`), `heightSpacer` (`"50"`) | PDF | `WatermarkController.java` |
| 9 | Redact (auto, by text match) | `POST /api/v1/security/auto-redact` | `listOfText` (string, comma-joined terms) | PDF | `RedactController.java` |

**Note on defaults:** every parameter above except the user-facing one (page numbers, angle, watermark text, redact terms) is a fixed sensible default — no need to expose tuning knobs in the UI for a personal tool. If you want them tunable later, that's a UI-only change; the route signatures already accept the value as a parameter.

---

## Scope Notes

- **Q&A, Extract, Rewrite/condense need zero new code.** All three are just different prompts to the already-existing `/api/pdf/analyze` route (built in the foundation plan). "Extract as JSON" works by instructing Claude to return JSON as plain text — no schema validation, no Anthropic structured-outputs API — a human reads the result on a personal tool, so that complexity isn't earning its keep yet (YAGNI). STATUS.md already reflects these 3 as backend-complete.
- **Convert PDF → HTML and Markdown↔PDF** (mentioned in the PRD's feature list) are NOT in this plan — they weren't in the original PRD-cited Stirling feature list's *primary* set and add more surface area for marginal personal-tool value. Add them later via the exact same pattern (one more Stirling client method + one more route) if actually needed.
- **No UI in this plan.** Per STATUS.md's function-first philosophy, this plan is 100% backend. The UI pass happens once this plan's tasks are done.
- **Runtime verification is still partially blocked** — Docker Desktop is not installed and there's no real `ANTHROPIC_API_KEY` (same external-dependency gap as the foundation plan). Each task still gets full TDD unit coverage with injected fakes; live verification against a real Stirling container happens once Docker is available.

---

## Task 16: Extend `lib/stirling/client.ts` with 8 new operations (TDD)

**Files:**
- Modify: `lib/stirling/client.ts`
- Modify: `lib/stirling/client.test.ts`

**Step 1: Refactor `mergePdfs` onto a shared private helper, keeping its existing tests passing unchanged**

The existing `mergePdfs` posts a multipart form and returns the body as a `Buffer`, or throws `` `Stirling ${label} failed: ${status} ${body}` `` on a non-2xx response. Every new operation below needs the exact same logic, just a different path/label/fields. Extract a private helper:

```ts
// lib/stirling/client.ts
export interface StirlingFile {
  name: string;
  buffer: Buffer;
}

export interface StirlingClientOptions {
  baseUrl: string;
  fetchFn?: typeof fetch;
}

export function createStirlingClient({ baseUrl, fetchFn = fetch }: StirlingClientOptions) {
  async function postMultipart(
    path: string,
    label: string,
    files: StirlingFile[],
    fields: Record<string, string | string[]> = {}
  ): Promise<Buffer> {
    const form = new FormData();
    for (const f of files) {
      form.append('fileInput', new Blob([Uint8Array.from(f.buffer)]), f.name);
    }
    for (const [key, value] of Object.entries(fields)) {
      if (Array.isArray(value)) {
        for (const v of value) form.append(key, v);
      } else {
        form.append(key, value);
      }
    }
    const res = await fetchFn(`${baseUrl}${path}`, { method: 'POST', body: form });
    if (!res.ok) {
      throw new Error(`Stirling ${label} failed: ${res.status} ${await res.text()}`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  return {
    mergePdfs: (files: StirlingFile[]) => postMultipart('/api/v1/general/merge-pdfs', 'merge-pdfs', files),

    splitPages: (file: StirlingFile, pageNumbers: string) =>
      postMultipart('/api/v1/general/split-pages', 'split-pages', [file], { pageNumbers }),

    compress: (file: StirlingFile, optimizeLevel: number) =>
      postMultipart('/api/v1/misc/compress-pdf', 'compress-pdf', [file], { optimizeLevel: String(optimizeLevel) }),

    rotate: (file: StirlingFile, angle: number) =>
      postMultipart('/api/v1/general/rotate-pdf', 'rotate-pdf', [file], { angle: String(angle) }),

    rearrangePages: (file: StirlingFile, pageNumbers: string) =>
      postMultipart('/api/v1/general/rearrange-pages', 'rearrange-pages', [file], { pageNumbers }),

    ocr: (file: StirlingFile, languages: string[] = ['eng']) =>
      postMultipart('/api/v1/misc/ocr-pdf', 'ocr-pdf', [file], { languages, ocrType: 'Normal' }),

    convertPdfToWord: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/pdf/word', 'convert-pdf-to-word', [file], { outputFormat: 'docx' }),

    convertPdfToImage: (file: StirlingFile, imageFormat: string = 'png') =>
      postMultipart('/api/v1/convert/pdf/img', 'convert-pdf-to-image', [file], {
        imageFormat,
        colorType: 'color',
        dpi: '300',
        singleOrMultiple: 'single',
      }),

    addWatermark: (file: StirlingFile, watermarkText: string) =>
      postMultipart('/api/v1/security/add-watermark', 'add-watermark', [file], {
        watermarkType: 'text',
        watermarkText,
        fontSize: '30',
        rotation: '45',
        opacity: '50',
        widthSpacer: '50',
        heightSpacer: '50',
      }),

    autoRedact: (file: StirlingFile, listOfText: string) =>
      postMultipart('/api/v1/security/auto-redact', 'auto-redact', [file], { listOfText }),
  };
}
```

**Step 2: Write tests for each new method (TDD — write these before/alongside refactoring, confirm they fail first if written before the implementation, per the project's established TDD discipline)**

For each method, verify: (a) the correct path is called, (b) the correct fields end up in the FormData, (c) a successful response's bytes are returned as a `Buffer`, (d) a non-2xx response throws `` `Stirling <label> failed: <status> ...` ``. One example (write the analogous test for all 8 — `splitPages`, `compress`, `rotate`, `rearrangePages`, `ocr`, `convertPdfToWord`, `convertPdfToImage`, `addWatermark`, `autoRedact`):

```ts
// lib/stirling/client.test.ts (add alongside the existing mergePdfs describe block)
describe('createStirlingClient().rotate', () => {
  test('POSTs to /api/v1/general/rotate-pdf with the angle field', async () => {
    let capturedUrl = '';
    let capturedAngle = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedAngle = form.get('angle') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.rotate({ name: 'a.pdf', buffer: Buffer.from('a') }, 90);

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/rotate-pdf');
    expect(capturedAngle).toBe('90');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad angle', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.rotate({ name: 'a.pdf', buffer: Buffer.from('a') }, 90)
    ).rejects.toThrow('Stirling rotate-pdf failed: 400');
  });
});
```

Repeat this exact two-test shape (happy path checking the URL + at least one distinguishing field, plus an error-path test) for all 8 new methods. For `ocr`, check that `languages` (an array field) round-trips correctly via `form.getAll('languages')`. For `convertPdfToImage` and `addWatermark`/`autoRedact`, spot-check at least one field each (e.g. `imageFormat`, `watermarkText`, `listOfText`) — you don't need to assert every single fixed-default field, just enough to prove the wiring is correct; that's proportionate test coverage for boilerplate defaults that don't vary.

**Step 3: Run the full test file, confirm all pass**

```bash
bun test lib/stirling/client.test.ts
```

Expected: the original 2 `mergePdfs` tests still pass (refactor didn't change behavior), plus 16 new tests (2 per new method × 8 methods) = 18 total in this file.

**Step 4: Run `bunx tsc --noEmit`, confirm clean.**

**Step 5: Commit**

```bash
git add lib/stirling/client.ts lib/stirling/client.test.ts
git commit -m "feat: add split/compress/rotate/reorder/ocr/convert/watermark/redact to Stirling client"
```

---

## Task 17: Routes — rotate, compress, watermark, redact (4 "single PDF in, single PDF out, one extra param" operations)

**Files:**
- Create: `app/api/pdf/rotate/route.ts`
- Create: `app/api/pdf/compress/route.ts`
- Create: `app/api/pdf/watermark/route.ts`
- Create: `app/api/pdf/redact/route.ts`

These four are shaped identically to `/api/pdf/merge` (Task 11 of the foundation plan) — formData in, one Stirling call, one file written out, job lifecycle around it — except each takes exactly one file plus one extra string/number field instead of 2+ files. Use `/api/pdf/merge`'s route as your template; here is `rotate` fully worked out, the other three follow the same shape with a different Stirling method and field name:

```ts
// app/api/pdf/rotate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const angle = Number(formData.get('angle'));
  if (!file || ![90, 180, 270].includes(angle)) {
    return NextResponse.json({ error: 'Provide a PDF file and angle (90, 180, or 270)' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'rotate' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const rotated = await stirling.rotate({ name: file.name, buffer }, angle);

    const outDir = join(WORKSPACE, 'pdf');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `rotated-${job.id}.pdf`);
    await writeFile(outPath, rotated);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
```

For the other three, apply the exact same structure, changing only: job `type`, the validated field(s), the Stirling client call, and the output filename prefix/extension.

- **`compress`**: field `optimizeLevel` (number 1-9, validate `Number.isInteger(level) && level >= 1 && level <= 9`), calls `stirling.compress(file, optimizeLevel)`, output `compressed-<jobId>.pdf`.
- **`watermark`**: field `watermarkText` (non-empty string), calls `stirling.addWatermark(file, watermarkText)`, output `watermarked-<jobId>.pdf`.
- **`redact`**: field `listOfText` (non-empty string — comma-joined terms, document this in the validation error message: "Provide a PDF file and comma-separated terms to redact"), calls `stirling.autoRedact(file, listOfText)`, output `redacted-<jobId>.pdf`.

Each route also needs the malformed-form-data guard shown above (learned the hard way in the foundation plan's Task 12 fix — don't repeat that bug here).

**Step: Commit** (one commit for all 4, since they're identical in shape and reviewed as one coherent unit)

```bash
git add app/api/pdf/rotate/route.ts app/api/pdf/compress/route.ts app/api/pdf/watermark/route.ts app/api/pdf/redact/route.ts
git commit -m "feat: add /api/pdf/rotate, /compress, /watermark, /redact routes"
```

No test files — route handlers are manually-verified composition per the foundation plan's established testing approach (the underlying Stirling client calls are already TDD-covered in Task 16). Verify with `bunx tsc --noEmit` before committing.

---

## Task 18: Routes — split, reorder (page-list operations)

**Files:**
- Create: `app/api/pdf/split/route.ts`
- Create: `app/api/pdf/reorder/route.ts`

Same shape as Task 17, but note the field name is `pageNumbers` for both, and **split's output is a ZIP, not a PDF** (Stirling returns multiple files zipped together) — write it with a `.zip` extension and don't assume single-PDF semantics.

- **`split`**: field `pageNumbers` (non-empty string, e.g. `"1,3,5-10"`), calls `stirling.splitPages(file, pageNumbers)`, output `split-<jobId>.zip`.
- **`reorder`**: field `pageNumbers` (non-empty string, e.g. `"3,1,2"` — the new explicit order), calls `stirling.rearrangePages(file, pageNumbers)`, output `reordered-<jobId>.pdf`.

**Step: Commit**

```bash
git add app/api/pdf/split/route.ts app/api/pdf/reorder/route.ts
git commit -m "feat: add /api/pdf/split, /reorder routes"
```

---

## Task 19: Routes — OCR, convert-to-word, convert-to-image

**Files:**
- Create: `app/api/pdf/ocr/route.ts`
- Create: `app/api/pdf/convert-to-word/route.ts`
- Create: `app/api/pdf/convert-to-image/route.ts`

Same job-lifecycle pattern again. These three have no extra required field beyond the file itself (the plan's chosen defaults — `languages=['eng']`, `outputFormat=docx`, `imageFormat=png` — are fixed, not user-supplied, per the Scope Notes above).

- **`ocr`**: only field is `file`. Calls `stirling.ocr({name, buffer})` (default `['eng']`). Output `ocr-<jobId>.pdf`.
- **`convert-to-word`**: only field is `file`. Calls `stirling.convertPdfToWord({name, buffer})`. Output `converted-<jobId>.docx`.
- **`convert-to-image`**: only field is `file`. Calls `stirling.convertPdfToImage({name, buffer})` (default `'png'`). Output `converted-<jobId>.png`.

**Step: Commit**

```bash
git add app/api/pdf/ocr/route.ts app/api/pdf/convert-to-word/route.ts app/api/pdf/convert-to-image/route.ts
git commit -m "feat: add /api/pdf/ocr, /convert-to-word, /convert-to-image routes"
```

---

## Task 20: Update STATUS.md, full verification pass

**Step 1:** Flip all 8 Stirling rows in `refdocs/STATUS.md`'s P1 function table to ✅, each noting its route path (e.g. "✅ Done — `/api/pdf/rotate`").

**Step 2: Full automated verification**

```bash
bun test        # confirm all pass (foundation suite + Task 16's 18 new stirling client tests)
bunx tsc --noEmit   # confirm clean
```

**Step 3: Live verification, same honesty constraint as the foundation plan's Task 15**

Docker still isn't installed as of this plan (re-check: `docker --version`). If it still isn't:
- Start `bun dev`, POST a small dummy PDF to each of the 9 new routes (rotate/compress/watermark/redact/split/reorder/ocr/convert-to-word/convert-to-image) plus re-confirm `/api/pdf/merge` still works.
- Expect every one of them to reach a clean `job.status: "failed"` with a `fetch failed`-style error (Stirling unreachable) — NOT a 500/crash. This proves the full routing + job-lifecycle + Stirling-client wiring for all 9 endpoints, same proof-of-pattern logic as the foundation plan, just not the full happy path.
- If Docker Desktop *has* been installed by the time this task runs: run `docker compose up -d` first and actually verify each operation produces a real, openable output file in `~/OmniX/workspace/pdf/` — this is strictly better evidence, do it if available.

**Step 4: Commit**

```bash
git add refdocs/STATUS.md
git commit -m "docs: mark P1 Stirling functions complete in STATUS.md"
```
