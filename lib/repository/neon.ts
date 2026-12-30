import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { neon } from '@neondatabase/serverless';
import type { Job, JobSummary } from '@/lib/db/jobs';
import type { JobRepository } from './types';

type Row = Record<string, unknown>;

function asJob(row: Row): Job {
  return {
    id: String(row.id), module: row.module as Job['module'], type: String(row.type), status: row.status as Job['status'],
    input_path: row.input_path == null ? null : String(row.input_path), output_path: row.output_path == null ? null : String(row.output_path),
    provider: row.provider == null ? null : String(row.provider), cost_estimate: row.cost_estimate == null ? null : Number(row.cost_estimate),
    error: row.error == null ? null : String(row.error), created_at: String(row.created_at), updated_at: String(row.updated_at),
  };
}

// Creates the tables the first time a server uses the database, so connecting one is all it takes.
let ready: Promise<void> | undefined;
async function createTables(run: (statement: string) => Promise<unknown>) {
  const file = readFileSync(join(/* turbopackIgnore: true */ process.cwd(), 'deploy/neon/001_omnix.sql'), 'utf-8');
  const statements = file.replace(/^--.*$/gm, '').split(';').map((statement) => statement.trim()).filter(Boolean);
  for (const statement of statements) await run(statement);
}

export function createNeonJobRepository(connectionString: string): JobRepository {
  const client = neon(connectionString);
  const sql = {
    async query(text: string, params?: unknown[]) {
      ready ??= createTables((statement) => client.query(statement)).catch((error) => {
        ready = undefined;
        throw error;
      });
      await ready;
      return client.query(text, params);
    },
  };
  return {
    async create(input) {
      const id = randomUUID();
      const rows = await sql.query(
        `INSERT INTO jobs (id, module, type, status, input_path, request_json)
         VALUES ($1, $2, $3, 'pending', $4, $5::jsonb) RETURNING *`,
        [id, input.module, input.type, input.inputAssetKey ?? null, JSON.stringify(input.requestJson ?? {})]
      );
      return asJob(rows[0] as Row);
    },
    async get(id) {
      const rows = await sql.query('SELECT * FROM jobs WHERE id = $1', [id]);
      return rows[0] ? asJob(rows[0] as Row) : undefined;
    },
    async updateStatus(id, status, fields = {}) {
      const rows = await sql.query(
        `UPDATE jobs SET status = $2, output_path = COALESCE($3, output_path), provider = COALESCE($4, provider),
         cost_estimate = COALESCE($5, cost_estimate), error = COALESCE($6, error), progress = COALESCE($7, progress),
         updated_at = NOW()::text WHERE id = $1 RETURNING *`,
        [id, status, fields.outputAssetKey ?? null, fields.provider ?? null, fields.costEstimate ?? null, fields.error ?? null, fields.progress ?? null]
      );
      if (!rows[0]) throw new Error(`Job not found: ${id}`);
      return asJob(rows[0] as Row);
    },
    async list(limit = 100) {
      const rows = await sql.query('SELECT * FROM jobs ORDER BY created_at DESC LIMIT $1', [Math.max(1, Math.min(Math.floor(limit), 500))]);
      return rows.map((row) => asJob(row as Row));
    },
    async summary() {
      const [totals, modules, providers] = await Promise.all([
        sql.query('SELECT COUNT(*)::int AS "totalJobs", COALESCE(SUM(cost_estimate), 0) AS "totalCost", COUNT(output_path)::int AS "savedOutputs" FROM jobs'),
        sql.query('SELECT module, COUNT(*)::int AS jobs, COALESCE(SUM(cost_estimate), 0) AS cost FROM jobs GROUP BY module ORDER BY module'),
        sql.query(`SELECT COALESCE(provider, 'local / not recorded') AS provider, COUNT(*)::int AS jobs, COALESCE(SUM(cost_estimate), 0) AS cost FROM jobs GROUP BY provider ORDER BY cost DESC, provider ASC`),
      ]);
      const total = totals[0] as Row;
      return {
        totalJobs: Number(total.totalJobs), totalCost: Number(total.totalCost), savedOutputs: Number(total.savedOutputs),
        byModule: modules.map((row) => ({ module: (row as Row).module as Job['module'], jobs: Number((row as Row).jobs), cost: Number((row as Row).cost) })),
        byProvider: providers.map((row) => ({ provider: String((row as Row).provider), jobs: Number((row as Row).jobs), cost: Number((row as Row).cost) })),
      } satisfies JobSummary;
    },
    async recordApiCall(call) {
      await sql.query(
        'INSERT INTO api_calls (id, job_id, provider, function, cost_estimate, success) VALUES ($1, $2, $3, $4, $5, $6)',
        [randomUUID(), call.jobId, call.provider, call.fn, call.costEstimate ?? null, call.success]
      );
    },
    async reserveVisitorSpend(day, cost, budget) {
      if (cost > budget) return false;
      const rows = await sql.query(
        `INSERT INTO visitor_spend (day, reserved) VALUES ($1, $2)
         ON CONFLICT (day) DO UPDATE SET reserved = visitor_spend.reserved + EXCLUDED.reserved
         WHERE visitor_spend.reserved + EXCLUDED.reserved <= $3 RETURNING day`,
        [day, cost, budget]
      );
      return rows.length > 0;
    },
  };
}
