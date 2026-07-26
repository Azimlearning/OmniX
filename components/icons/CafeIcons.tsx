// Hand-drawn, monoline cafe/matcha icon marks — no emoji, no icon-font. Each icon is a small set
// of paths on a 24x24 grid, stroked in currentColor so it inherits the tile's ink/paper pairing.
// See Design/omnix-cafe/03-components.md — these replace the old generic unicode glyphs.
function iconBody(name: string): React.ReactNode {
  switch (name) {
    // --- The Matcha Bar (PDF) ---
    case 'blend': // merge — two pours converging into one cup
      return <><path d="M6 9h12l-1.3 9.5a2 2 0 0 1-2 1.5H9.3a2 2 0 0 1-2-1.5L6 9z" /><path d="M8 9c0-1.8 1-3 2-4M16 9c0-1.8-1-3-2-4" /></>;
    case 'split': // one cup, divided
      return <><path d="M6 9h12l-1.3 9.5a2 2 0 0 1-2 1.5H9.3a2 2 0 0 1-2-1.5L6 9z" /><path d="M12 5v6" /><path d="M9.5 20l-1-4.5M14.5 20l1-4.5" /></>;
    case 'restack': // re-steep — stacked leaves, resequenced
      return <><path d="M5 8h14M5 12h14M5 16h9" /><path d="M17.5 14.5l1.8 1.8-1.8 1.8" /></>;
    case 'whisk': // rotate — a chasen whisk with a turn arrow
      return <><path d="M12 5v6" /><path d="M9 5.3l3 5.7 3-5.7M8 6l4 5 4-5" /><path d="M12 11v8" /><path d="M17 17a5 5 0 0 1-8.9 1.6" /><path d="m7.2 20 .3-2.2 2.1.7" /></>;
    case 'trim': // crop — a leaf with crop marks
      return <><path d="M12 4c4 1 6 4.5 6 8.5S15 20 12 20s-6-3-6-7.5S8 5 12 4z" /><path d="M6 6v3M6 6h3M18 18v-3M18 18h-3" /></>;
    case 'concentrate': // compress — condensed into a smaller shot
      return <><path d="M7 5h10l-1 5H8L7 5z" /><path d="M9 10l1.5 3h3L15 10" /><circle cx="12" cy="17.5" r="2" /></>;
    case 'repair': // reclaimed batch — cracked cup, mended
      return <><path d="M6 9h12l-1.3 9.5a2 2 0 0 1-2 1.5H9.3a2 2 0 0 1-2-1.5L6 9z" /><path d="M10 9l1.5 3-1 2 1.5 3" /><path d="M9 13.5l1.4-.6M13.6 12.9l1.4-.6" /></>;
    case 'archive': // pdf/a — a storage crate
      return <><rect x="4" y="9" width="16" height="10" rx="0" /><path d="M4 9l2-4h12l2 4" /><path d="M10 13.5h4" /></>;
    case 'intake': // raw intake — a tray receiving a batch
      return <><path d="M12 4v9" /><path d="M8.5 9.5 12 13l3.5-3.5" /><path d="M4 14v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></>;
    case 'brew': // cross-brew — pot pouring into a new cup
      return <><path d="M4 8h5v5a2.5 2.5 0 0 1-5 0V8z" /><path d="M9 9.5h2.2" /><path d="M15 15h5l-.8 4.3a1.4 1.4 0 0 1-1.4 1.2h-.6a1.4 1.4 0 0 1-1.4-1.2L15 15z" /></>;
    case 'stamp': // watermark
      return <><path d="M9 15h6l1 4H8l1-4z" /><path d="M10 15V9a2 2 0 1 1 4 0v6" /><path d="M12 9V5" /></>;
    case 'redact':
      return <><path d="M5 6h14M5 18h14" /><rect x="5" y="10" width="14" height="4" fill="currentColor" stroke="none" /></>;
    case 'tally': // page numbers
      return <><path d="M5 4h11l3 3v13H5V4z" /><path d="M9 10v6M12 10v6M15 11l-1.5 5" /></>;
    case 'steep': // ocr — strainer with steam
      return <><path d="M5 10h14v1a7 7 0 0 1-14 0v-1z" /><path d="M6 10V8h12v2" /><path d="M9 6.5c.3-.9.1-1.6-.6-2.3M15 6.5c.3-.9.1-1.6-.6-2.3" /></>;
    case 'vault': // protect — padlock
      return <><rect x="5.5" y="11" width="13" height="9" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15" r="1.3" /></>;
    case 'unlock':
      return <><rect x="5.5" y="11" width="13" height="9" /><path d="M8 11V8a4 4 0 0 1 7.4-2" /><circle cx="12" cy="15" r="1.3" /></>;
    case 'seal': // sign — wax seal
      return <><circle cx="12" cy="10" r="5" /><path d="M9.5 14.5 8 20l4-2 4 2-1.5-5.5" /><path d="M10 10l1.3 1.3L14.5 8" /></>;
    case 'ticket': // form-fill
      return <><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.5a1.5 1.5 0 0 0 0 3V16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3.5a1.5 1.5 0 0 0 0-3V8z" /><path d="M9 6.5v11" strokeDasharray="1.5 2" /></>;
    case 'consult': // analyze — a speech bubble with a leaf
      return <><path d="M4 6h16v9H10l-3.5 3V15H4V6z" /><path d="M12 8.5c2 .5 2.6 2 2 4-1.5-.3-2.6-1.6-2-4z" /></>;
    case 'tasting': // compare — two cups, side by side
      return <><path d="M4 9h6l-.7 6a1.6 1.6 0 0 1-1.6 1.4H6.3A1.6 1.6 0 0 1 4.7 15L4 9z" /><path d="M14 9h6l-.7 6a1.6 1.6 0 0 1-1.6 1.4h-1.4A1.6 1.6 0 0 1 14.7 15L14 9z" /><path d="M12 6v13" strokeDasharray="1.5 2" /></>;

    // --- The Steam Press (Video) ---
    case 'press-floor': // editor / timeline
      return <><rect x="4" y="6" width="16" height="12" /><path d="M4 11h16M8 11v7M13 11v7" /></>;
    case 'scissors': // trim
      return <><circle cx="7" cy="7" r="2" /><circle cx="7" cy="17" r="2" /><path d="M8.7 8.3 19 19M8.7 15.7 19 5" /></>;
    case 'repress': // transcode
      return <><path d="M5 12a7 7 0 0 1 12-4.9" /><path d="M15.5 4.5v3h-3" /><path d="M19 12a7 7 0 0 1-12 4.9" /><path d="M8.5 19.5v-3h3" /></>;
    case 'steam': // extract audio
      return <><path d="M8 20c1-2-1-3-.5-5s2-2.5 1.5-5" /><path d="M13 20c1-2-1-3-.5-5s2-2.5 1.5-5" /><path d="M17.5 20c1-2-1-3-.5-5" /></>;
    case 'join': // concat — chain link
      return <><rect x="4" y="9" width="8" height="6" rx="3" /><rect x="12" y="9" width="8" height="6" rx="3" /></>;
    case 'captions':
      return <><rect x="4" y="5" width="16" height="11" /><path d="M7 19h4M13 19h4" /></>;
    case 'pressed-captions': // transcribe
      return <><path d="M5 16V9M9 16V6M13 16v-6M17 16v-4" /><path d="M4 19h16" /></>;
    case 'spark': // generate
      return <><path d="M12 4v5M12 15v5M4 12h5M15 12h5" /><path d="M6.5 6.5l3 3M14.5 14.5l3 3M17.5 6.5l-3 3M9.5 14.5l-3 3" /></>;
    case 'clapper': // seedance director
      return <><rect x="4" y="9" width="16" height="10" /><path d="M4 9l2-4h4l-2 4zM10 9l2-4h4l-2 4z" /></>;
    case 'kinetic': // motionforge
      return <><path d="M8 6l8 6-8 6V6z" /><path d="M4 8.5c1 .5 1 3 0 3.5M4 15c1 .5 1 1 0 1.5" strokeOpacity=".55" /></>;

    // --- The Darkroom (Image) ---
    case 'contact-sheet': // canvas
      return <><rect x="4" y="4" width="7" height="7" /><rect x="13" y="4" width="7" height="7" /><rect x="4" y="13" width="7" height="7" /><rect x="13" y="13" width="7" height="7" /></>;
    case 'retouch': // edit
      return <><path d="M15 4l5 5-9.5 9.5H5V14L14.5 4.5a1 1 0 0 1 1.4 0z" /><circle cx="7" cy="18.5" r=".6" fill="currentColor" stroke="none" /></>;

    // --- The Mask Counter (Face) ---
    case 'mask': // ar filter
      return <><path d="M12 4c4.5 0 7 2.7 7 7 0 5.5-3.5 9-7 9s-7-3.5-7-9c0-4.3 2.5-7 7-7z" /><path d="M9 12v.5M15 12v.5" /><path d="M9.5 16c1.5 1 3.5 1 5 0" /></>;
    case 'portrait-swap': // swap photo
      return <><circle cx="9" cy="9" r="4" /><circle cx="15" cy="15" r="4" /><path d="M13.5 6.5l2 1-1 2M10.5 17.5l-2-1 1-2" /></>;
    case 'film-swap': // swap video
      return <><rect x="4" y="6" width="16" height="12" /><path d="M4 9h2M4 15h2M18 9h2M18 15h2" /><path d="M9.5 15.5l1.6-1.6-1.6-1.6M14.5 8.5l-1.6 1.6 1.6 1.6" /></>;

    default:
      return <circle cx="12" cy="12" r="7" />;
  }
}

export function CafeIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {iconBody(name)}
    </svg>
  );
}
