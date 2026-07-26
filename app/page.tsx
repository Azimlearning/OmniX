import { ToolGrid } from '@/components/home/ToolGrid';

export default function Home() {
  return <main className="home-page">
    <div className="home-ledger">
      <span>PRIVATE WORKSPACE · LIVE SPEND IN DASHBOARD</span>
      <span className="budget-bar" aria-label="Personal workspace budget indicator"><span style={{ width: '18%' }} /></span>
    </div>
    <ToolGrid />
  </main>;
}
