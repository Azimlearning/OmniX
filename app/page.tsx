import { ToolGrid } from '@/components/home/ToolGrid';
import { MODULE_COUNTER } from '@/lib/tools/types';

const COUNTER_TAGS: Record<keyof typeof MODULE_COUNTER, string> = {
  pdf: 'Local · house pour',
  video: 'Mostly metered',
  image: 'Mostly metered',
  face: 'Metered · consent required',
};

export default function Home() {
  return <main className="home-page">
    <div className="home-ledger">
      <span>PRIVATE WORKSPACE · LIVE SPEND IN DASHBOARD</span>
      <span className="budget-bar" aria-label="Personal workspace budget indicator"><span style={{ width: '18%' }} /></span>
    </div>

    <p className="home-kicker">OmniX — four counters, one house</p>
    <h1 className="home-title">What are we making?</h1>

    <div className="home-counters" role="list" aria-label="The four counters">
      {(Object.keys(MODULE_COUNTER) as Array<keyof typeof MODULE_COUNTER>).map((module) => {
        const counter = MODULE_COUNTER[module];
        return (
          <div className="home-counter" role="listitem" key={module}>
            <span className="home-counter-num">{counter.number} / 04</span>
            <span className="home-counter-name">{counter.name}</span>
            <span className="home-counter-tag">{COUNTER_TAGS[module]}</span>
          </div>
        );
      })}
    </div>

    <ToolGrid />
  </main>;
}
