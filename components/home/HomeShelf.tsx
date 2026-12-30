'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CafeIcon } from '@/components/icons/CafeIcons';
import { LocalTime } from '@/components/shell/LocalTime';
import { jobFileHref } from '@/components/video/DownloadLink';
import { buildShelf, type Shelf } from '@/lib/home/shelf';
import { visitorHistory } from '@/lib/home/visitor-history';
import { whoIsHere } from '@/lib/visitor-client';
import { MODULE_ACCENT, type ModuleId } from '@/lib/tools/types';
import { hasSeenLedger } from './ledgerVisit';

const HIDDEN = 'omnix.start.hidden';

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

const dayOf = (at: string) => new Date(at).toDateString();

export function HomeShelf() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [visitor, setVisitor] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [seenLedger, setSeenLedger] = useState(false);

  useEffect(() => {
    let active = true;
    void whoIsHere()
      .then(({ visitor }): Promise<Shelf | null> | Shelf => {
        if (visitor) {
          setVisitor(true);
          return buildShelf(visitorHistory());
        }
        return fetch('/api/home').then((response) => (response.ok ? response.json() : null));
      })
      .then((data) => {
        if (!active || !data) return;
        setHidden(read(HIDDEN));
        setSeenLedger(hasSeenLedger());
        setShelf(data);
      })
      // The shelf is an extra. Without it the counters below still work.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!shelf) return null;

  const cameBack = Boolean(shelf.first && shelf.latest && dayOf(shelf.first) !== dayOf(shelf.latest));
  const steps = [
    { done: shelf.madePdf, title: 'Make your first PDF', text: 'Merge two files, or shrink a big one. It takes a few seconds.', href: '/pdf/merge' },
    { done: shelf.usedTwoCounters, title: 'Visit a second counter', text: 'Layer Canvas is free: add text to a photo and save it.', href: '/image/canvas' },
    visitor
      ? { done: shelf.usedVideo, title: 'Cut a clip', text: 'Trim a video without uploading it. The work happens on your computer.', href: '/video/trim' }
      : { done: seenLedger, title: 'Check the Ledger', text: 'Every job is listed there with its file and what it cost.', href: '/dashboard' },
    { done: cameBack, title: 'Come back tomorrow', text: 'Your most used tools and latest files wait here, so your usual is one click away.', href: null },
  ];
  const left = steps.filter((step) => !step.done).length;
  const showSteps = !hidden && left > 0;
  if (!showSteps && !shelf.usual.length) return null;

  return (
    <section className="home-band">
      <div className="home-band-inner home-shelf">
        {showSteps && (
          <div className="start-card" data-tour="start-list">
            <div className="start-head">
              <h2>Getting started</h2>
              <span>{steps.length - left} of {steps.length} done</span>
              <button
                type="button"
                onClick={() => {
                  setHidden(true);
                  try {
                    localStorage.setItem(HIDDEN, '1');
                  } catch {
                    // Private windows may refuse. It stays hidden until the page is left.
                  }
                }}
              >
                Hide
              </button>
            </div>
            <ol>
              {steps.map((step, index) => (
                <li key={step.title} data-done={step.done}>
                  <span className="start-mark" aria-hidden="true">{step.done ? '✓' : index + 1}</span>
                  <div>
                    {step.href && !step.done ? <Link href={step.href}>{step.title}</Link> : <strong>{step.title}</strong>}
                    {step.done && <span className="sr-only"> (done)</span>}
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
        {shelf.usual.length > 0 && (
          <div className="usual-card">
            <h2>Your usual</h2>
            <div className="usual-tools">
              {shelf.usual.map((tool) => (
                <Link key={tool.href} href={tool.href}>
                  <span className="usual-icon" style={{ background: MODULE_ACCENT[tool.module as ModuleId].fill }}><CafeIcon name={tool.icon} /></span>
                  <span>{tool.title}</span>
                </Link>
              ))}
            </div>
            {shelf.files.length > 0 && (
              <>
                <h3>Latest files</h3>
                <ul className="usual-files">
                  {shelf.files.map((file) => (
                    <li key={file.jobId}>
                      <a href={jobFileHref({ id: file.jobId, output_path: file.path })} download>{file.name}</a>
                      <span>{file.tool} · <LocalTime at={file.at} /></span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
