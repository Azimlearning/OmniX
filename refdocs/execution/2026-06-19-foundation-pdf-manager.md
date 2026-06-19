# Foundation + PDF Manager (P0 + P1) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (if that skill isn't installed, execute tasks in order with the same task-by-task review/commit discipline).

**Goal:** Stand up the OmniX Next.js shell (module router, SQLite job model, provider router, Docker Compose for Stirling PDF) and prove the whole pattern end-to-end with one real feature: PDF merge (local Stirling PDF) + PDF summarize (cloud Claude), per PRD §9 P0 + P1.

**Architecture:** Next.js 14+ App Router app. Route handlers create a `jobs` row, call either the local Stirling PDF REST API or the Claude provider (via a generic fallback-chain `runChain` executor), write results back to a local workspace folder, and update the job row. No UI state library yet — plain React state is sufficient for this thin slice (Zustand is deferred, see Scope Notes).

**Tech Stack:** Next.js 14+ (App Router, TypeScript), Tailwind CSS, bun (package manager, runtime, and test runner), `bun:sqlite` (built-in), @anthropic-ai/sdk, Docker Compose (Stirling PDF).

> **Amendment 1 (discovered during Task 2):** the plan originally specified `better-sqlite3`. It throws `ERR_DLOPEN_FAILED: 'better-sqlite3' is not yet supported in Bun` ([oven-sh/bun#4290](https://github.com/oven-sh/bun/issues/4290)) — native N-API addons don't load under Bun's own JS engine, which `bun test` runs under. Switched to **`bun:sqlite`** (Bun's built-in, zero dependency). All task text below (Tasks 3-5) reflects this.
>
> **Amendment 2 (discovered during Task 15's end-to-end pass — supersedes part of Amendment 1):** switching everything to `bun:sqlite` fixed the tests but broke the live app — Next.js route handlers load compiled bundles via **genuine Node's `require()`, even when launched with `bun dev`** (confirmed via stack trace showing `node:internal/modules/cjs/loader`), and `bun:sqlite` is unresolvable there. Every request to `/api/pdf/merge`/`/api/pdf/analyze` crashed with HTTP 500. The unit tests never caught this because `bun test` itself runs under Bun's engine, masking the gap. **Final fix:** `lib/db/jobs.ts` is typed against a minimal structural interface (`lib/db/types.ts`) instead of either concrete driver's type; `lib/db/client.ts` (loaded by Next.js, under Node) uses `better-sqlite3`; `lib/db/jobs.test.ts` (run via `bun test`, under Bun) keeps using `bun:sqlite`. Both satisfy the same structural shape. See ADR-011 in `DECISIONS.md` for the full account — **read it before touching `lib/db/` again, this took three iterations to get right.**

---

## Prerequisites (do before Task 1)

1. **Docker Desktop is NOT currently installed on this machine** (verified — `docker --version` fails). Install it from https://www.docker.com/products/docker-desktop/ before Task 7 (Docker Compose) and before any Task 10 manual verification. Tasks 1–6 and 9/11 (provider router, db, stirling *client* logic) do not need Docker — only the actual merge call does.
2. Get an Anthropic API key (console.anthropic.com) — needed for Task 11/12 manual verification. Code in Tasks 11–12 is unit-tested without a real key; you only need the key to manually verify the `/api/pdf/analyze` route.
3. Confirm `bun` and `git` work: `bun --version` (this machine: 1.3.13), `git --version` (this machine: 2.47.0). Already confirmed.

## Scope Notes (read before starting — explains what's deliberately left out)

- **PDF Manager thin slice = merge + summarize only.** Stirling PDF exposes 60+ operations (split, compress, OCR, etc.) and Claude can do Q&A/extract beyond summarize — per CLAUDE.md ("never build the second of anything until the first is green end-to-end"), this plan wires exactly one local op and one AI op all the way through. Add the rest as repeats of Task 9–13's pattern in a follow-up plan.
- **No PDF text auto-extraction yet.** The "Analyze" feature takes pasted/typed text, not text extracted from the uploaded PDF. Real extraction (Stirling's `/api/v1/convert/pdf/text` or similar) is a fast-follow, not in this plan.
- **Zustand is deferred.** The stack commits to Zustand (PRD §6, ADR-008) for later modules with real cross-component shared state (e.g., the video timeline). Wiring it now with nothing to put in it would be dead code — YAGNI. Add it when P2 (Image Editor / Konva canvas state) needs it.
- **Route handlers and UI are verified manually, not unit-tested.** The logic-bearing modules (`jobs.ts`, `router.ts`, `client.ts`, `anthropic.ts`) get full TDD coverage with injected fakes. The route handlers and page component are thin composition over those already-tested units — mocking Next's `NextRequest`/module system to unit-test them would be brittle for little benefit. They're verified with real `curl`/browser steps instead, per the "test the feature in a browser" rule.
- **DB choice: plain `bun:sqlite`, no Drizzle.** PRD §6 left the ORM question open ("better-sqlite3 or Drizzle"); `better-sqlite3` itself turned out to be incompatible with Bun's runtime (see Amendment above) and was replaced with Bun's built-in `bun:sqlite`. For a single-user app with 3 small tables, hand-written SQL is also less coupled and has one fewer dependency to learn than Drizzle — its type-safety/migration tooling isn't earning its weight yet. Logged as ADR-011.

---

## Project layout this plan produces

```
OmniX/
├── package.json
├── tsconfig.json
├── next.config.ts
├── docker-compose.yml
├── .env.local.example
├── app/
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx                 (redirects to /pdf)
│   ├── pdf/page.tsx
│   ├── video/page.tsx            (placeholder)
│   ├── image/page.tsx            (placeholder)
│   ├── face/page.tsx             (placeholder)
│   └── api/pdf/
│       ├── merge/route.ts
│       └── analyze/route.ts
├── config/
│   ├── env.ts
│   └── providers.ts
└── lib/
    ├── db/
    │   ├── schema.sql
    │   ├── client.ts
    │   ├── jobs.ts
    │   └── jobs.test.ts
    ├── providers/
    │   ├── types.ts
    │   ├── router.ts
    │   ├── router.test.ts
    │   ├── anthropic.ts
    │   └── anthropic.test.ts
    └── stirling/
        ├── client.ts
        └── client.test.ts
```

---

## Task 1: Scaffold the Next.js app into the existing project root

The repo already has `CLAUDE.md`, `README.md`, `.gitignore`, `refdocs/`, `scripts/` — `create-next-app` refuses to scaffold into a non-empty directory, so scaffold into a throwaway folder and move the generated files in, without clobbering our existing `README.md`/`.gitignore`.

**Files:** Creates `package.json`, `tsconfig.json`, `next.config.ts`, `app/`, `public/`, plus whatever else this version of `create-next-app` generates.

**Step 1: Scaffold into a temp folder**

```bash
bunx create-next-app@latest _scaffold_tmp --typescript --tailwind --eslint --app --src-dir=false --import-alias "@/*" --use-bun --no-git
```

Expected: a `_scaffold_tmp/` directory is created with the new app.

**Step 2: List what was generated, so you know exactly what you're moving**

```bash
ls -la _scaffold_tmp
```

Expected: something like `app/ public/ package.json tsconfig.json next.config.ts postcss.config.* next-env.d.ts README.md .gitignore` (+ either `tailwind.config.ts` or none, depending on Tailwind v3 vs v4 — both are fine, move whatever's there).

**Step 3: Move everything except `README.md` and `.gitignore` into the project root**

```bash
for f in _scaffold_tmp/*; do
  base=$(basename "$f")
  if [ "$base" != "README.md" ]; then
    mv "$f" ./
  fi
done
shopt -s dotglob
for f in _scaffold_tmp/.*; do
  base=$(basename "$f")
  case "$base" in
    .|..|.gitignore) continue ;;
  esac
  mv "$f" ./
done
rm -rf _scaffold_tmp
```

**Step 4: Merge the new `.gitignore` entries into the existing one**

Next.js's default `.gitignore` adds a few entries ours doesn't have yet. Open `.gitignore` and append:

```
*.tsbuildinfo
next-env.d.ts
.vercel
```

**Step 5: Fix the package name and add the scripts this plan needs**

Open `package.json`, set `"name": "omnix"`, and add to `"scripts"`:

```json
"test": "bun test",
"clone-sources": "bash scripts/clone-sources.sh"
```

**Step 6: Verify the scaffold runs**

```bash
bun install
bun dev
```

Expected: `Local: http://localhost:3000` with no errors. Open it in a browser — the default Next.js starter page should render. Stop the dev server (Ctrl+C) once confirmed.

**Step 7: Commit**

```bash
git add package.json tsconfig.json next.config.ts app public .gitignore bun.lock 2>/dev/null
git add -f next-env.d.ts 2>/dev/null
git commit -m "chore: scaffold Next.js app (bun, TypeScript, Tailwind, App Router)"
```

---

## Task 2: Add dependencies for the Claude layer (DB needs none — `bun:sqlite` is built in)

> Originally this task also added `better-sqlite3` + `@types/better-sqlite3`. Those are no longer needed — see the Amendment note above. If a prior run of this task already installed them, remove them: `bun remove better-sqlite3 @types/better-sqlite3`.

**Step 1: Install the runtime dep**

```bash
bun add @anthropic-ai/sdk
```

**Step 2: Install the dev/type dep**

```bash
bun add -d bun-types
```

**Step 3: Verify**

```bash
bun pm ls | grep -E "@anthropic-ai/sdk|bun-types"
```

Expected: both listed. `better-sqlite3` and `@types/better-sqlite3` should NOT be listed — if they are, run `bun remove better-sqlite3 @types/better-sqlite3`.

**Step 4: Commit**

```bash
git add package.json bun.lock
git commit -m "chore: add @anthropic-ai/sdk; bun:sqlite needs no dependency"
```

---

## Task 3: SQLite schema

**Files:**
- Create: `lib/db/schema.sql`

**Step 1: Write the schema**

```sql
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  module TEXT NOT NULL CHECK(module IN ('pdf','video','image','face')),
  type TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','running','done','failed')) DEFAULT 'pending',
  input_path TEXT,
  output_path TEXT,
  provider TEXT,
  cost_estimate REAL,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  module TEXT NOT NULL,
  path TEXT NOT NULL,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS api_calls (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  provider TEXT NOT NULL,
  function TEXT NOT NULL,
  cost_estimate REAL,
  success INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

No test for raw SQL — it's exercised by Task 4's tests.

**Step 2: Commit**

```bash
git add lib/db/schema.sql
git commit -m "feat: add SQLite schema for jobs, assets, api_calls"
```

---

## Task 4: `jobs` table helpers (TDD)

**Files:**
- Create: `lib/db/jobs.ts`
- Test: `lib/db/jobs.test.ts`

**Step 1: Write the failing tests**

```ts
// lib/db/jobs.test.ts
import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Database } from 'bun:sqlite';
import { createJob, getJob, updateJobStatus } from './jobs';

function freshDb(): Database {
  const db = new Database(':memory:');
  db.exec(readFileSync(join(import.meta.dir, 'schema.sql'), 'utf-8'));
  return db;
}

describe('createJob', () => {
  test('inserts a pending job and returns it', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge', input_path: '/tmp/a.pdf' });
    expect(job.status).toBe('pending');
    expect(job.module).toBe('pdf');
    expect(job.input_path).toBe('/tmp/a.pdf');
  });
});

describe('getJob', () => {
  test('returns the job by id', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge' });
    expect(getJob(db, job.id)?.id).toBe(job.id);
  });

  test('returns undefined for an unknown id', () => {
    const db = freshDb();
    expect(getJob(db, 'does-not-exist')).toBeUndefined();
  });
});

describe('updateJobStatus', () => {
  test('moves a job to done and sets output_path + provider', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge' });
    const updated = updateJobStatus(db, job.id, 'done', { output_path: '/tmp/out.pdf', provider: 'stirling-pdf' });
    expect(updated.status).toBe('done');
    expect(updated.output_path).toBe('/tmp/out.pdf');
    expect(updated.provider).toBe('stirling-pdf');
  });

  test('moves a job to failed and sets error, leaving output_path untouched', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge' });
    const failed = updateJobStatus(db, job.id, 'failed', { error: 'boom' });
    expect(failed.status).toBe('failed');
    expect(failed.error).toBe('boom');
    expect(failed.output_path).toBeNull();
  });
});
```

**Step 2: Run the tests to verify they fail**

```bash
bun test lib/db/jobs.test.ts
```

Expected: FAIL — `Cannot find module './jobs'` (file doesn't exist yet).

**Step 3: Write the implementation**

```ts
// lib/db/jobs.ts
import { randomUUID } from 'crypto';
import type { Database } from 'bun:sqlite';

export type Module = 'pdf' | 'video' | 'image' | 'face';
export type JobStatus = 'pending' | 'running' | 'done' | 'failed';

export interface Job {
  id: string;
  module: Module;
  type: string;
  status: JobStatus;
  input_path: string | null;
  output_path: string | null;
  provider: string | null;
  cost_estimate: number | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export function createJob(
  db: Database,
  params: { module: Module; type: string; input_path?: string }
): Job {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO jobs (id, module, type, status, input_path) VALUES (?, ?, ?, 'pending', ?)`
  ).run(id, params.module, params.type, params.input_path ?? null);
  return getJob(db, id)!;
}

export function getJob(db: Database, id: string): Job | undefined {
  return db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(id) as Job | undefined;
}

export function updateJobStatus(
  db: Database,
  id: string,
  status: JobStatus,
  fields: Partial<Pick<Job, 'output_path' | 'provider' | 'cost_estimate' | 'error'>> = {}
): Job {
  db.prepare(
    `UPDATE jobs SET
       status = ?,
       output_path = COALESCE(?, output_path),
       provider = COALESCE(?, provider),
       cost_estimate = COALESCE(?, cost_estimate),
       error = COALESCE(?, error),
       updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    status,
    fields.output_path ?? null,
    fields.provider ?? null,
    fields.cost_estimate ?? null,
    fields.error ?? null,
    id
  );
  return getJob(db, id)!;
}
```

**Step 4: Run the tests to verify they pass**

```bash
bun test lib/db/jobs.test.ts
```

Expected: PASS — 6 tests.

**Step 5: Commit**

```bash
git add lib/db/jobs.ts lib/db/jobs.test.ts
git commit -m "feat: add jobs table helpers (createJob, getJob, updateJobStatus)"
```

---

## Task 5: DB client singleton (used by route handlers, not unit-tested)

**Files:**
- Create: `lib/db/client.ts`

**Step 1: Write the singleton**

```ts
// lib/db/client.ts
import { Database } from 'bun:sqlite';
import { readFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';

const DB_PATH = process.env.OMNIX_DB_PATH ?? join(homedir(), 'OmniX', 'omnix.db');
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(readFileSync(join(import.meta.dir, 'schema.sql'), 'utf-8'));
```

This is a thin wire-up of already-tested SQL (Task 3) and already-tested helpers (Task 4) to a real file path — no new logic to unit test. Verified manually in Task 10 (the dev server creates `~/OmniX/omnix.db` on first request).

**Step 2: Commit**

```bash
git add lib/db/client.ts
git commit -m "feat: add SQLite client singleton at ~/OmniX/omnix.db"
```

---

## Task 6: Env var helper (TDD)

**Files:**
- Create: `config/env.ts`
- Test: `config/env.test.ts`

**Step 1: Write the failing tests**

```ts
// config/env.test.ts
import { describe, test, expect, beforeEach, afterEach } from 'bun:test';
import { env } from './env';

describe('env.anthropicApiKey', () => {
  const original = process.env.ANTHROPIC_API_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = original;
  });

  test('throws a clear error when ANTHROPIC_API_KEY is missing', () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(() => env.anthropicApiKey()).toThrow('Missing required env var: ANTHROPIC_API_KEY');
  });

  test('returns the value when set', () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-123';
    expect(env.anthropicApiKey()).toBe('sk-test-123');
  });
});

describe('env.stirlingBaseUrl', () => {
  test('defaults to http://localhost:8080 when unset', () => {
    delete process.env.STIRLING_PDF_URL;
    expect(env.stirlingBaseUrl()).toBe('http://localhost:8080');
  });

  test('uses STIRLING_PDF_URL when set', () => {
    process.env.STIRLING_PDF_URL = 'http://example.com';
    expect(env.stirlingBaseUrl()).toBe('http://example.com');
    delete process.env.STIRLING_PDF_URL;
  });
});
```

**Step 2: Run to verify failure**

```bash
bun test config/env.test.ts
```

Expected: FAIL — `Cannot find module './env'`.

**Step 3: Implement**

```ts
// config/env.ts
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  anthropicApiKey: () => required('ANTHROPIC_API_KEY'),
  stirlingBaseUrl: () => process.env.STIRLING_PDF_URL ?? 'http://localhost:8080',
};
```

Getters are lazy on purpose — importing this module doesn't throw just because one key isn't set yet; it only throws when that specific provider is actually invoked.

**Step 4: Run to verify pass**

```bash
bun test config/env.test.ts
```

Expected: PASS — 4 tests.

**Step 5: Create the example env file**

```bash
cat > .env.local.example << 'EOF'
# Anthropic (Claude) — required for PDF "Analyze" (P1)
ANTHROPIC_API_KEY=

# Stirling PDF — defaults to the docker-compose service; override only if you run it elsewhere
STIRLING_PDF_URL=http://localhost:8080

# Optional overrides (default to ~/OmniX/*)
# OMNIX_DB_PATH=
# OMNIX_WORKSPACE_DIR=
EOF
```

**Step 6: Commit**

```bash
git add config/env.ts config/env.test.ts .env.local.example
git commit -m "feat: add env var helper with lazy validation"
```

---

## Task 7: Provider router core — `runChain` (TDD)

**Files:**
- Create: `lib/providers/types.ts`
- Create: `lib/providers/router.ts`
- Test: `lib/providers/router.test.ts`

**Step 1: Write the types (no test needed — pure type definitions)**

```ts
// lib/providers/types.ts
export interface ProviderResult<T> {
  data: T;
  provider: string;
  costEstimate: number;
}

export type ProviderFn<TInput, TOutput> = (input: TInput) => Promise<ProviderResult<TOutput>>;

export interface ProviderChainEntry<TInput, TOutput> {
  name: string;
  kind: 'managed' | 'gpu' | 'local';
  run: ProviderFn<TInput, TOutput>;
}
```

**Step 2: Write the failing tests**

```ts
// lib/providers/router.test.ts
import { describe, test, expect } from 'bun:test';
import { runChain, AllProvidersFailedError } from './router';
import type { ProviderChainEntry } from './types';

describe('runChain', () => {
  test('returns the first successful provider result', async () => {
    const chain: ProviderChainEntry<string, string>[] = [
      { name: 'a', kind: 'managed', run: async () => { throw new Error('nope'); } },
      { name: 'b', kind: 'managed', run: async (input) => ({ data: input.toUpperCase(), provider: 'b', costEstimate: 0 }) },
    ];
    const result = await runChain(chain, 'hi');
    expect(result.provider).toBe('b');
    expect(result.data).toBe('HI');
  });

  test('does not call later providers once one succeeds', async () => {
    let calledC = false;
    const chain: ProviderChainEntry<string, string>[] = [
      { name: 'a', kind: 'managed', run: async (input) => ({ data: input, provider: 'a', costEstimate: 0 }) },
      { name: 'c', kind: 'managed', run: async (input) => { calledC = true; return { data: input, provider: 'c', costEstimate: 0 }; } },
    ];
    await runChain(chain, 'hi');
    expect(calledC).toBe(false);
  });

  test('throws AllProvidersFailedError listing every attempt when all fail', async () => {
    const chain: ProviderChainEntry<string, string>[] = [
      { name: 'a', kind: 'managed', run: async () => { throw new Error('boom-a'); } },
      { name: 'b', kind: 'managed', run: async () => { throw new Error('boom-b'); } },
    ];
    await expect(runChain(chain, 'hi')).rejects.toBeInstanceOf(AllProvidersFailedError);
    try {
      await runChain(chain, 'hi');
    } catch (err) {
      expect((err as AllProvidersFailedError).attempts).toEqual([
        { name: 'a', error: 'boom-a' },
        { name: 'b', error: 'boom-b' },
      ]);
    }
  });
});
```

**Step 3: Run to verify failure**

```bash
bun test lib/providers/router.test.ts
```

Expected: FAIL — `Cannot find module './router'`.

**Step 4: Implement**

```ts
// lib/providers/router.ts
import type { ProviderChainEntry, ProviderResult } from './types';

export class AllProvidersFailedError extends Error {
  attempts: { name: string; error: string }[];
  constructor(attempts: { name: string; error: string }[]) {
    super(`All providers failed: ${attempts.map((a) => `${a.name} (${a.error})`).join(', ')}`);
    this.attempts = attempts;
  }
}

export async function runChain<TInput, TOutput>(
  chain: ProviderChainEntry<TInput, TOutput>[],
  input: TInput
): Promise<ProviderResult<TOutput>> {
  const attempts: { name: string; error: string }[] = [];
  for (const entry of chain) {
    try {
      return await entry.run(input);
    } catch (err) {
      attempts.push({ name: entry.name, error: err instanceof Error ? err.message : String(err) });
    }
  }
  throw new AllProvidersFailedError(attempts);
}
```

**Step 5: Run to verify pass**

```bash
bun test lib/providers/router.test.ts
```

Expected: PASS — 3 tests.

**Step 6: Commit**

```bash
git add lib/providers/types.ts lib/providers/router.ts lib/providers/router.test.ts
git commit -m "feat: add provider router (runChain) with ordered fallback"
```

---

## Task 8: Stirling PDF client wrapper (TDD)

Verified against Stirling-PDF's actual API: merge endpoint is `POST /api/v1/general/merge-pdfs`, multipart field name `fileInput` ([source](https://github.com/Stirling-Tools/Stirling-PDF/issues/663), [API overview](https://deepwiki.com/Stirling-Tools/Stirling-PDF/6.1-api-overview)). No `X-API-KEY` header needed — our docker-compose (Task 12) runs with `security.enableLogin=false`, the default for simple single-user deployments ([source](https://deepwiki.com/Stirling-Tools/Stirling-PDF/6.1-api-overview)).

**Files:**
- Create: `lib/stirling/client.ts`
- Test: `lib/stirling/client.test.ts`

**Step 1: Write the failing tests**

```ts
// lib/stirling/client.test.ts
import { describe, test, expect } from 'bun:test';
import { createStirlingClient } from './client';

describe('createStirlingClient().mergePdfs', () => {
  test('POSTs to /api/v1/general/merge-pdfs and returns the merged bytes', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      capturedMethod = init.method ?? '';
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.mergePdfs([
      { name: 'a.pdf', buffer: Buffer.from('a') },
      { name: 'b.pdf', buffer: Buffer.from('b') },
    ]);

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/merge-pdfs');
    expect(capturedMethod).toBe('POST');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad request', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });

    await expect(
      client.mergePdfs([{ name: 'a.pdf', buffer: Buffer.from('a') }])
    ).rejects.toThrow('Stirling merge-pdfs failed: 400');
  });
});
```

**Step 2: Run to verify failure**

```bash
bun test lib/stirling/client.test.ts
```

Expected: FAIL — `Cannot find module './client'`.

**Step 3: Implement**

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
  return {
    async mergePdfs(files: StirlingFile[]): Promise<Buffer> {
      const form = new FormData();
      for (const f of files) {
        form.append('fileInput', new Blob([f.buffer]), f.name);
      }
      const res = await fetchFn(`${baseUrl}/api/v1/general/merge-pdfs`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        throw new Error(`Stirling merge-pdfs failed: ${res.status} ${await res.text()}`);
      }
      return Buffer.from(await res.arrayBuffer());
    },
  };
}
```

**Step 4: Run to verify pass**

```bash
bun test lib/stirling/client.test.ts
```

Expected: PASS — 2 tests.

**Step 5: Commit**

```bash
git add lib/stirling/client.ts lib/stirling/client.test.ts
git commit -m "feat: add Stirling PDF client (mergePdfs)"
```

---

## Task 9: Anthropic `analyzeDocument` provider (TDD)

**Files:**
- Create: `lib/providers/anthropic.ts`
- Test: `lib/providers/anthropic.test.ts`

The function is built as a factory taking an injected client, so tests don't need a real API key or network access.

**Step 1: Write the failing test**

```ts
// lib/providers/anthropic.test.ts
import { describe, test, expect } from 'bun:test';
import { createAnthropicAnalyzeDocument } from './anthropic';

describe('createAnthropicAnalyzeDocument', () => {
  test('extracts the text block and computes a cost estimate from token usage', async () => {
    const fakeClient = {
      messages: {
        create: async () => ({
          content: [{ type: 'text', text: 'Summary: hello' }],
          usage: { input_tokens: 1000, output_tokens: 100 },
        }),
      },
    };
    const analyze = createAnthropicAnalyzeDocument(fakeClient as any);
    const result = await analyze({ text: 'hello world', instruction: 'Summarize' });

    expect(result.data).toBe('Summary: hello');
    expect(result.provider).toBe('anthropic-claude-sonnet');
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('passes the instruction and text into the prompt', async () => {
    let capturedMessages: any;
    const fakeClient = {
      messages: {
        create: async (args: any) => {
          capturedMessages = args.messages;
          return { content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 1, output_tokens: 1 } };
        },
      },
    };
    const analyze = createAnthropicAnalyzeDocument(fakeClient as any);
    await analyze({ text: 'doc body', instruction: 'Extract dates' });

    expect(capturedMessages[0].content).toContain('Extract dates');
    expect(capturedMessages[0].content).toContain('doc body');
  });
});
```

**Step 2: Run to verify failure**

```bash
bun test lib/providers/anthropic.test.ts
```

Expected: FAIL — `Cannot find module './anthropic'`.

**Step 3: Implement**

```ts
// lib/providers/anthropic.ts
import Anthropic from '@anthropic-ai/sdk';
import type { ProviderResult } from './types';

// NOTE: placeholder per-token rate for the cost estimate shown in the UI — it is
// not used for billing, only as a rough heads-up. Check console.anthropic.com/settings/billing
// for current pricing before relying on it for budgeting.
const RATE_PER_MILLION_INPUT = 3;
const RATE_PER_MILLION_OUTPUT = 15;

type MessagesClient = { messages: { create: (args: any) => Promise<any> } };

export function createAnthropicAnalyzeDocument(client: MessagesClient) {
  return async function analyzeDocument(input: {
    text: string;
    instruction: string;
  }): Promise<ProviderResult<string>> {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: `${input.instruction}\n\n---\n\n${input.text}` }],
    });

    const data = message.content
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('\n');

    const costEstimate =
      (message.usage.input_tokens / 1_000_000) * RATE_PER_MILLION_INPUT +
      (message.usage.output_tokens / 1_000_000) * RATE_PER_MILLION_OUTPUT;

    return { data, provider: 'anthropic-claude-sonnet', costEstimate };
  };
}

function realClient(): MessagesClient {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

export const anthropicAnalyzeDocument = createAnthropicAnalyzeDocument(realClient());
```

**Step 4: Run to verify pass**

```bash
bun test lib/providers/anthropic.test.ts
```

Expected: PASS — 2 tests.

> Note: `realClient()` reads `process.env.ANTHROPIC_API_KEY` at import time without throwing if it's missing (the SDK itself doesn't validate eagerly) — the key is only required when `anthropicAnalyzeDocument` actually runs, in Task 11's route handler.

**Step 5: Commit**

```bash
git add lib/providers/anthropic.ts lib/providers/anthropic.test.ts
git commit -m "feat: add Anthropic analyzeDocument provider"
```

---

## Task 10: `config/providers.ts` — the analyzeDocument chain

**Files:**
- Create: `config/providers.ts`

**Step 1: Write the chain config**

```ts
// config/providers.ts
import type { ProviderChainEntry } from '@/lib/providers/types';
import { anthropicAnalyzeDocument } from '@/lib/providers/anthropic';

export const analyzeDocumentChain: ProviderChainEntry<{ text: string; instruction: string }, string>[] = [
  { name: 'anthropic-claude-sonnet', kind: 'managed', run: anthropicAnalyzeDocument },
  // TODO acquire: OpenAI GPT fallback, OpenRouter cheap-text last resort — PRD §4.3.
  // Add entries here when those API keys are acquired; runChain (Task 7) needs no changes.
];
```

No test — this is config wiring already-tested pieces (`runChain` in Task 7, `anthropicAnalyzeDocument` in Task 9) together; nothing new to verify in isolation.

**Step 2: Commit**

```bash
git add config/providers.ts
git commit -m "feat: configure analyzeDocument provider chain"
```

---

## Task 11: `/api/pdf/merge` route

**Files:**
- Create: `app/api/pdf/merge/route.ts`

**Step 1: Implement**

```ts
// app/api/pdf/merge/route.ts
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
  const formData = await req.formData();
  const files = formData.getAll('files') as File[];
  if (files.length < 2) {
    return NextResponse.json({ error: 'Provide at least 2 PDF files to merge' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'merge' });

  try {
    updateJobStatus(db, job.id, 'running');
    const buffers = await Promise.all(
      files.map(async (f) => ({ name: f.name, buffer: Buffer.from(await f.arrayBuffer()) }))
    );
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const merged = await stirling.mergePdfs(buffers);

    const outDir = join(WORKSPACE, 'pdf');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `merged-${job.id}.pdf`);
    await writeFile(outPath, merged);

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

**Step 2: Commit**

```bash
git add app/api/pdf/merge/route.ts
git commit -m "feat: add /api/pdf/merge route"
```

(Manual verification happens in Task 14, after Docker is up.)

---

## Task 12: `/api/pdf/analyze` route

**Files:**
- Create: `app/api/pdf/analyze/route.ts`

**Step 1: Implement**

```ts
// app/api/pdf/analyze/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { runChain } from '@/lib/providers/router';
import { analyzeDocumentChain } from '@/config/providers';

export async function POST(req: NextRequest) {
  const { text, instruction } = await req.json();
  if (!text || !instruction) {
    return NextResponse.json({ error: 'text and instruction are required' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'analyze' });
  try {
    updateJobStatus(db, job.id, 'running');
    const result = await runChain(analyzeDocumentChain, { text, instruction });
    const done = updateJobStatus(db, job.id, 'done', {
      provider: result.provider,
      cost_estimate: result.costEstimate,
    });
    return NextResponse.json({ job: done, result: result.data });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
```

**Step 2: Commit**

```bash
git add app/api/pdf/analyze/route.ts
git commit -m "feat: add /api/pdf/analyze route"
```

---

## Task 13: Docker Compose for Stirling PDF

**Files:**
- Create: `docker-compose.yml`

**Step 1: Write the compose file**

```yaml
services:
  stirling-pdf:
    image: docker.stirlingpdf.com/stirlingtools/stirling-pdf:latest
    container_name: omnix-stirling-pdf
    ports:
      - "8080:8080"
    environment:
      - DOCKER_ENABLE_SECURITY=false
    volumes:
      - stirling-data:/usr/share/tessdata
    restart: unless-stopped

volumes:
  stirling-data:
```

**Step 2: Start it (requires Docker Desktop installed per Prerequisites)**

```bash
docker compose up -d
```

Expected: `omnix-stirling-pdf` container running.

**Step 3: Verify it answers**

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080
```

Expected: `200`.

**Step 4: Commit**

```bash
git add docker-compose.yml
git commit -m "feat: add docker-compose for Stirling PDF"
```

---

## Task 14: Module nav + PDF Manager page

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`
- Create: `app/video/page.tsx`, `app/image/page.tsx`, `app/face/page.tsx` (placeholders)
- Create: `app/pdf/page.tsx`

**Step 1: Add module nav to the root layout**

Edit `app/layout.tsx` — wrap `{children}` with a header containing links to the 4 modules:

```tsx
import Link from 'next/link';
import './globals.css';

export const metadata = { title: 'OmniX' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b p-4 flex gap-6">
          <strong>OmniX</strong>
          <nav className="flex gap-4">
            <Link href="/pdf">PDF</Link>
            <Link href="/video">Video</Link>
            <Link href="/image">Image</Link>
            <Link href="/face">Face</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
```

**Step 2: Redirect the home page to `/pdf`**

```tsx
// app/page.tsx
import { redirect } from 'next/navigation';

export default function Home() {
  redirect('/pdf');
}
```

**Step 3: Add placeholder pages**

```tsx
// app/video/page.tsx
export default function VideoPage() {
  return <main className="p-8">Video Editor — coming in P3.</main>;
}
```

Repeat the same pattern for `app/image/page.tsx` ("Image Editor — coming in P2.") and `app/face/page.tsx` ("Face / AI — coming in P4.").

**Step 4: Build the PDF Manager page**

```tsx
// app/pdf/page.tsx
'use client';
import { useState } from 'react';

export default function PdfManagerPage() {
  return (
    <main className="p-8 space-y-12 max-w-2xl">
      <h1 className="text-2xl font-semibold">PDF Manager</h1>
      <MergeSection />
      <AnalyzeSection />
    </main>
  );
}

function MergeSection() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');

  async function handleMerge() {
    if (!files || files.length < 2) {
      setStatus('Select at least 2 PDF files.');
      return;
    }
    setStatus('Merging…');
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append('files', f));
    const res = await fetch('/api/pdf/merge', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) {
      setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
      return;
    }
    setStatus('Done.');
    setOutputPath(data.job.output_path);
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">Merge PDFs</h2>
      <input type="file" accept="application/pdf" multiple onChange={(e) => setFiles(e.target.files)} />
      <button className="px-4 py-2 bg-blue-600 text-white rounded" onClick={handleMerge}>
        Merge
      </button>
      <p>{status}</p>
      {outputPath && <p className="text-sm text-gray-500">Saved to: {outputPath}</p>}
    </section>
  );
}

function AnalyzeSection() {
  const [text, setText] = useState('');
  const [instruction, setInstruction] = useState('Summarize this document in 3 bullet points.');
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');

  async function handleAnalyze() {
    setStatus('Asking Claude…');
    const res = await fetch('/api/pdf/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, instruction }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
      return;
    }
    setStatus(`Done (provider: ${data.job.provider}, est. cost: $${data.job.cost_estimate?.toFixed(4)})`);
    setResult(data.result);
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">Summarize (paste text)</h2>
      <textarea
        className="w-full border p-2"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste document text here…"
      />
      <input className="w-full border p-2" value={instruction} onChange={(e) => setInstruction(e.target.value)} />
      <button className="px-4 py-2 bg-blue-600 text-white rounded" onClick={handleAnalyze}>
        Analyze
      </button>
      <p>{status}</p>
      {result && <pre className="whitespace-pre-wrap border p-3 bg-gray-50">{result}</pre>}
    </section>
  );
}
```

**Step 5: Commit**

```bash
git add app/layout.tsx app/page.tsx app/video/page.tsx app/image/page.tsx app/face/page.tsx app/pdf/page.tsx
git commit -m "feat: add module nav and PDF Manager UI (merge + analyze)"
```

---

## Task 15: End-to-end manual verification

This is the "one file → one job → one provider call → one result written back locally" proof CLAUDE.md requires before scaling out.

**Step 1: Set up env and start everything**

```bash
cp .env.local.example .env.local
# edit .env.local — fill in ANTHROPIC_API_KEY
docker compose up -d
bun dev
```

**Step 2: Run the full automated test suite**

```bash
bun test
```

Expected: all tests pass (jobs: 6, env: 4, router: 3, stirling client: 2, anthropic: 2 — 17 total).

**Step 3: Verify merge in the browser**

1. Open http://localhost:3000 — should redirect to `/pdf`.
2. Under "Merge PDFs", select 2+ real PDF files, click **Merge**.
3. Expected: status shows "Done.", and a `Saved to: ...` path appears.
4. Confirm the file exists: `ls ~/OmniX/workspace/pdf/` (Windows: `%USERPROFILE%\OmniX\workspace\pdf\`) — should contain `merged-<job-id>.pdf`.
5. Confirm the job row: query `~/OmniX/omnix.db` with any SQLite viewer, or:
   ```bash
   sqlite3 ~/OmniX/omnix.db "SELECT id, module, type, status, provider FROM jobs ORDER BY created_at DESC LIMIT 1;"
   ```
   Expected: one row, `status = done`, `provider = stirling-pdf`.

**Step 4: Verify analyze in the browser**

1. Paste a few paragraphs of text into the "Summarize" box, click **Analyze**.
2. Expected: status shows `Done (provider: anthropic-claude-sonnet, est. cost: $0.00xx)` and a summary renders below.
3. Confirm the `api_calls`-equivalent record: the same `jobs` query as above should show a second row with `provider = anthropic-claude-sonnet` and a non-null `cost_estimate`.

**Step 5: Update the changelog**

Append to `refdocs/changelog/CHANGELOG.md` (newest entry on top, under the header line):

```
### 2026-06-19 — P0 Foundation + P1 PDF Manager thin slice
- **Changed:** Scaffolded Next.js app (bun, TypeScript, Tailwind). Added SQLite job model (`lib/db/`, on `bun:sqlite`), provider router (`lib/providers/`), Stirling PDF client (`lib/stirling/`), Anthropic analyzeDocument provider, `/api/pdf/merge` + `/api/pdf/analyze` routes, PDF Manager UI, Docker Compose for Stirling PDF. Initialized OmniX's own git repo (was previously inheriting a corrupted `.git/config` from the parent user-home directory) and wired remote to https://github.com/Azimlearning/OmniX.
- **Decided:** `bun:sqlite` (not `better-sqlite3`, not Drizzle) for the job/cost store (ADR-011) — `better-sqlite3`'s native binding doesn't load under Bun's runtime (confirmed, tracked Bun limitation), discovered mid-Task-2. Zustand deferred until a module has real cross-component shared state (P2). PDF Manager thin slice = merge + summarize only; other Stirling operations and PDF text auto-extraction are fast-follows, not in this pass.
- **Deviations:** None from the PRD; implementation-level choices not yet in the Decision Log were added as ADR-011/012.
- **Known issues / next steps:** Docker Desktop was not installed on the dev machine as of this plan — install before running Task 13/15. Next: repeat the Stirling-client + route pattern (Tasks 8–12) for split/compress/OCR, or move to P2 (Image Editor).
```

**Step 6: Commit the changelog**

```bash
git add refdocs/changelog/CHANGELOG.md
git commit -m "docs: log P0+P1 session in changelog"
```
