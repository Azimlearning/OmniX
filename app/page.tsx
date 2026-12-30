import Link from 'next/link';
import { HomeShelf } from '@/components/home/HomeShelf';
import { ToolGrid } from '@/components/home/ToolGrid';
import { Reveal } from '@/components/shell/Reveal';
import { TOOLS_BY_MODULE } from '@/lib/tools';
import { MODULE_ACCENT, MODULE_COUNTER, type ModuleId } from '@/lib/tools/types';

const MODULE_ORDER: ModuleId[] = ['pdf', 'video', 'image', 'face'];

const COUNTER_LABEL: Record<ModuleId, string> = { pdf: 'PDF', video: 'Video', image: 'Image', face: 'Face' };

const COUNTER_TAGS: Record<ModuleId, string> = {
  pdf: 'Free, except Ask Claude',
  video: 'Editing is free, AI is paid',
  image: 'Layers are free, AI is paid',
  face: 'Filters are free, swaps are paid',
};

const CHAPTER_INTRO: Record<ModuleId, string> = {
  pdf: 'Merge, split, convert, sign and clean up documents.',
  video: 'Trim, join and caption clips, or build a longer edit on a timeline.',
  image: 'Edit in layers, or describe a picture and have it made.',
  face: 'Live camera filters, and face swaps that always ask for permission.',
};

// A curated front-counter selection per module, not the full menu — the full menu lives on each
// counter's own page. Image/Face show everything they have; there's nothing left to link out to.
const CHAPTER_LIMIT: Partial<Record<ModuleId, number>> = { pdf: 6, video: 6 };

// Each chapter carries its own full-bleed background — a different band, not one flat page — so
// the flagship (PDF) reads loudest and the other three stay quieter, per
// Design/omnix-cafe/01-identity.md.
const CHAPTER_BAND: Record<ModuleId, string> = {
  pdf: '',
  video: 'bg-tint-ember',
  image: 'bg-tint-steel',
  face: 'bg-tint-plum',
};

export default function Home() {
  return <main>
    <section className="home-band bg-tint-acid">
      <Reveal className="home-band-inner">
        <p className="home-kicker">OmniX: four counters, one house</p>
        <h1 className="home-title">What are we making?</h1>

        <div className="home-counters" role="list" aria-label="The four counters">
          {MODULE_ORDER.map((module) => {
            const counter = MODULE_COUNTER[module];
            const accent = MODULE_ACCENT[module];
            return (
              <Link
                className="home-counter"
                role="listitem"
                key={module}
                href={`/${module}`}
                style={{ '--card-accent': accent.fill } as React.CSSProperties}
              >
                <span className="home-counter-num">{counter.name}</span>
                <span className="home-counter-name">{COUNTER_LABEL[module]}</span>
                <span className="home-counter-tag-stack">
                  <span className="home-counter-tag">{COUNTER_TAGS[module]}</span>
                  <span className="home-counter-cta">Enter the counter →</span>
                </span>
              </Link>
            );
          })}
        </div>
      </Reveal>
    </section>

    <HomeShelf />

    {MODULE_ORDER.map((module) => {
      const counter = MODULE_COUNTER[module];
      const allTools = TOOLS_BY_MODULE[module];
      const limit = CHAPTER_LIMIT[module];
      const shown = limit ? allTools.slice(0, limit) : allTools;
      const hasMore = shown.length < allTools.length;
      return (
        <section className={`home-band ${CHAPTER_BAND[module]}`} key={module}>
          <div className="home-band-inner">
            <Reveal className="home-chapter">
              <div className="home-chapter-head">
                <div>
                  <p className="module-kicker" style={{ marginBottom: 4 }}>Counter {counter.number} · {counter.name}</p>
                  <h2>{COUNTER_LABEL[module]}</h2>
                </div>
                {hasMore && <Link className="home-chapter-link" href={`/${module}`}>View full menu →</Link>}
              </div>
              <p className="gallery-intro" style={{ marginTop: 0, marginBottom: 16 }}>{CHAPTER_INTRO[module]}</p>
              <ToolGrid tools={shown} />
            </Reveal>
          </div>
        </section>
      );
    })}
  </main>;
}
