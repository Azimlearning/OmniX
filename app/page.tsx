import Link from 'next/link';
import { ToolGrid } from '@/components/home/ToolGrid';
import { Reveal } from '@/components/shell/Reveal';
import { TOOLS_BY_MODULE } from '@/lib/tools';
import { MODULE_COUNTER, type ModuleId } from '@/lib/tools/types';

const MODULE_ORDER: ModuleId[] = ['pdf', 'video', 'image', 'face'];

const COUNTER_TAGS: Record<ModuleId, string> = {
  pdf: 'Local · house pour',
  video: 'Mostly metered',
  image: 'Mostly metered',
  face: 'Metered · consent required',
};

const CHAPTER_INTRO: Record<ModuleId, string> = {
  pdf: 'Every document operation, graded like a matcha product. Local, no meter.',
  video: 'Motion, pressed to order — mostly metered cloud runs.',
  image: 'Prints developed on request — mostly metered cloud runs.',
  face: 'Identity work, under house rules. Consent-gated, always watermarked.',
};

// A curated front-counter selection per module, not the full menu — the full menu lives on each
// counter's own page. Image/Face show everything they have; there's nothing left to link out to.
const CHAPTER_LIMIT: Partial<Record<ModuleId, number>> = { pdf: 6, video: 6 };

export default function Home() {
  return <main className="home-page">
    <div className="home-ledger">
      <span>PRIVATE WORKSPACE · LIVE SPEND IN DASHBOARD</span>
      <span className="budget-bar" aria-label="Personal workspace budget indicator"><span style={{ width: '18%' }} /></span>
    </div>

    <p className="home-kicker">OmniX — four counters, one house</p>
    <h1 className="home-title">What are we making?</h1>

    <div className="home-counters" role="list" aria-label="The four counters">
      {MODULE_ORDER.map((module) => {
        const counter = MODULE_COUNTER[module];
        return (
          <Link className="home-counter" role="listitem" key={module} href={`/${module}`}>
            <span className="home-counter-num">{counter.number} / 04</span>
            <span className="home-counter-name">{counter.name}</span>
            <span className="home-counter-tag-stack">
              <span className="home-counter-tag">{COUNTER_TAGS[module]}</span>
              <span className="home-counter-cta">Enter the counter →</span>
            </span>
          </Link>
        );
      })}
    </div>

    {MODULE_ORDER.map((module) => {
      const counter = MODULE_COUNTER[module];
      const allTools = TOOLS_BY_MODULE[module];
      const limit = CHAPTER_LIMIT[module];
      const shown = limit ? allTools.slice(0, limit) : allTools;
      const hasMore = shown.length < allTools.length;
      return (
        <Reveal className="home-chapter" key={module}>
          <div className="home-chapter-head">
            <div>
              <p className="module-kicker" style={{ marginBottom: 4 }}>Counter {counter.number}</p>
              <h2>{counter.name}</h2>
            </div>
            {hasMore && <Link className="home-chapter-link" href={`/${module}`}>View full menu →</Link>}
          </div>
          <p className="gallery-intro" style={{ marginTop: 0, marginBottom: 16 }}>{CHAPTER_INTRO[module]}</p>
          <ToolGrid tools={shown} />
        </Reveal>
      );
    })}
  </main>;
}
