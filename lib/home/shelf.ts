import type { Job } from '@/lib/db/jobs';
import { TOOLS_BY_MODULE, toolHref, type ModuleTool } from '@/lib/tools';

// Jobs are named after what they do and tools after what people call them. Only the names that
// differ are listed.
const TOOL_FOR_JOB: Record<string, string> = {
  'pdf/convert-to-word': 'word',
  'pdf/convert-to-excel': 'excel',
  'pdf/convert-to-powerpoint': 'powerpoint',
  'pdf/convert-to-image': 'image',
  'pdf/convert-to-markdown': 'pdf-markdown',
  'pdf/convert-to-csv': 'csv',
  'pdf/convert-to-rtf': 'rtf',
  'pdf/convert-to-pdfa': 'pdfa',
  'pdf/convert-from-html': 'html',
  'pdf/convert-from-markdown': 'markdown',
  'pdf/remove-metadata': 'metadata',
  'video/extract-audio': 'audio',
  'video/burn-subtitles': 'subtitles',
  'video/motionforge-render': 'motion',
  'video/opencut-export': 'editor',
  'image/save-canvas': 'canvas',
  'face/swap': 'swap-photo',
};

// Steps a tool takes on its own while someone is still choosing: not work they did.
const BEHIND_THE_SCENES = new Set(['pdf/form-fields', 'pdf/read-metadata']);

export function toolForJob(job: Pick<Job, 'module' | 'type'>): ModuleTool | undefined {
  const id = TOOL_FOR_JOB[`${job.module}/${job.type}`] ?? job.type;
  return TOOLS_BY_MODULE[job.module]?.find((tool) => tool.id === id);
}

/** SQLite stores UTC without saying so, which browsers would read as local time. */
export function isoTime(value: string): string {
  const text = String(value);
  return /[zZ]$|[+-]\d\d:?\d\d$/.test(text) ? new Date(text).toISOString() : new Date(`${text.replace(' ', 'T')}Z`).toISOString();
}

export interface Shelf {
  madePdf: boolean;
  usedTwoCounters: boolean;
  usedVideo: boolean;
  /** When the first and latest jobs ran. The browser decides whether those are different days. */
  first: string | null;
  latest: string | null;
  usual: Array<{ title: string; href: string; icon: string; module: string; count: number }>;
  files: Array<{ jobId: string; path: string; name: string; tool: string; at: string }>;
}

/** What the home page remembers: how far someone has got, their most used tools, and latest files. */
export function buildShelf(jobs: Job[]): Shelf {
  const done = jobs.filter((job) => job.status === 'done' && !BEHIND_THE_SCENES.has(`${job.module}/${job.type}`));
  const times = done.map((job) => isoTime(job.created_at)).sort();
  const counts = new Map<string, { tool: ModuleTool; count: number }>();
  for (const job of done) {
    const tool = toolForJob(job);
    if (!tool) continue;
    const href = toolHref(tool);
    counts.set(href, { tool, count: (counts.get(href)?.count ?? 0) + 1 });
  }
  return {
    madePdf: done.some((job) => job.module === 'pdf'),
    usedVideo: done.some((job) => job.module === 'video'),
    usedTwoCounters: new Set(done.map((job) => job.module)).size > 1,
    first: times[0] ?? null,
    latest: times.at(-1) ?? null,
    usual: [...counts].sort((a, b) => b[1].count - a[1].count).slice(0, 4)
      .map(([href, { tool, count }]) => ({ title: tool.title, href, icon: tool.icon, module: tool.module, count })),
    files: done.filter((job) => job.output_path).slice(0, 4).map((job) => ({
      jobId: job.id,
      path: job.output_path!,
      name: job.output_path!.split(/[\\/]/).pop()!,
      tool: toolForJob(job)?.title ?? job.type,
      at: isoTime(job.created_at),
    })),
  };
}
