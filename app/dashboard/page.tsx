import { SERVICE_CHECKS } from '@/lib/providers/service-check';
import { ServiceCheck } from '@/components/home/ServiceCheck';
import { LedgerVisit } from '@/components/home/ledgerVisit';
import { LocalTime } from '@/components/shell/LocalTime';
import { isoTime, toolForJob } from '@/lib/home/shelf';
import { jobRepository } from '@/lib/repository';
import { providerChainCatalog } from '@/config/providers';

// The ledger changes with every job, so it must be read on each visit and never saved at build time.
export const dynamic = 'force-dynamic';

function money(value: number) {
  return `$${value.toFixed(4)}`;
}

export default async function DashboardPage() {
  const repository = jobRepository();
  const [summary, jobs] = await Promise.all([repository.summary(), repository.list()]);

  return (
    <main className="dashboard-page space-y-8">
      <LedgerVisit />
      <p className="module-kicker">Every batch, logged</p>
      <div>
        <h1 className="text-2xl font-semibold">The Ledger</h1>
        <p className="mt-1 text-sm text-gray-600">Every job, its file and what it cost. Tools that run here are free, and AI tools show an estimate.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-tour="ledger-spend">
        <Metric label="Estimated spend so far" value={money(summary.totalCost)} />
        <Metric label="Recorded jobs" value={String(summary.totalJobs)} />
        <Metric label="Saved outputs" value={String(summary.savedOutputs)} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <SummaryTable title="Spend by counter" rows={summary.byModule.map((row) => [row.module, String(row.jobs), money(row.cost)])} />
        <SummaryTable title="Spend by provider" rows={summary.byProvider.map((row) => [row.provider, String(row.jobs), money(row.cost)])} />
      </section>

      <section className="space-y-3" data-tour="ledger-services">
        <h2 className="text-lg font-medium">AI services</h2>
        <p className="text-xs text-gray-500">Each list is tried from the top down, so if one service fails the next takes over. “Configured” means the server has the key it needs. The key itself is never shown.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {providerChainCatalog.map((chain) => (
            <article key={chain.feature} className="rounded border p-4">
              <h3 className="font-medium">{chain.feature}</h3>
              <ol className="mt-2 space-y-1 text-sm">
                {chain.entries.map((entry) => (
                  <li key={entry.name} className="flex justify-between gap-3">
                    <span>{entry.name} <span className="text-xs text-gray-500">({entry.kind})</span></span>
                    <span className={entry.configured ? 'text-green-700' : 'text-amber-700'}>{entry.configured ? 'configured' : 'not configured'}</span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
        <ServiceCheck services={SERVICE_CHECKS} />
      </section>

      <section className="space-y-3" data-tour="ledger-jobs">
        <h2 className="text-lg font-medium">Recent jobs and outputs</h2>
        {jobs.length === 0 ? <p className="text-sm text-gray-500">No jobs recorded yet.</p> : (
          <div className="overflow-x-auto rounded border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-600"><tr><th className="p-3">When</th><th className="p-3">Job</th><th className="p-3">Status</th><th className="p-3">Provider / cost</th><th className="p-3">Output</th></tr></thead>
              <tbody>
                {jobs.map((job) => <tr key={job.id} className="border-t align-top"><td className="p-3 whitespace-nowrap"><LocalTime at={isoTime(job.created_at)} /></td><td className="p-3">{toolForJob(job)?.title ?? `${job.module} / ${job.type}`}</td><td className="p-3">{job.status}{job.error && <p className="mt-1 max-w-md text-xs text-red-700">{job.error}</p>}</td><td className="p-3">{job.provider ?? '—'}{job.cost_estimate != null && <p className="text-xs text-gray-500">{money(job.cost_estimate)} est.</p>}</td><td className="p-3">{job.output_path ? <a className="underline" href={`/api/workspace/download?jobId=${job.id}`} download>Download</a> : '—'}</td></tr>)}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="metric-card p-4"><p className="text-sm text-gray-600">{label}</p><p className="mono mt-1 text-2xl font-semibold">{value}</p></div>;
}

function SummaryTable({ title, rows }: { title: string; rows: string[][] }) {
  return <section><h2 className="mb-2 text-lg font-medium">{title}</h2><div className="rounded border"><table className="w-full text-sm"><tbody>{rows.length ? rows.map(([name, count, cost]) => <tr key={name} className="border-t first:border-0"><td className="p-3">{name}</td><td className="p-3 text-right">{count} jobs</td><td className="p-3 text-right">{cost}</td></tr>) : <tr><td className="p-3 text-gray-500">No ledger entries yet.</td></tr>}</tbody></table></div></section>;
}
