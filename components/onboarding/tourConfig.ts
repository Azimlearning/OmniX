import { PUBLIC_SITE } from '@/lib/site';

// The tour follows refdocs/plans/2026-12-30-completion-pass.md. No step spends money, uploads a
// file or asks for the camera.

/** Menu links are hidden on some screens, so a step may name several targets. The first visible one is lit. */
interface TourStep {
  target: string | string[];
  title: string;
  text: string;
  action?: 'click';
  optional?: boolean;
}

interface TourChapter {
  id: string;
  title: string;
  summary: string;
  route: string;
  steps: TourStep[];
}

const cup = '<g transform="translate(4 -8) scale(.7)"><path d="M50 80h84v44a34 34 0 0 1-34 34H84a34 34 0 0 1-34-34z" fill="#c3e62e" stroke="#0c0f0a" stroke-width="6"/><path d="M134 92h14a18 18 0 0 1 0 36h-14" fill="none" stroke="#0c0f0a" stroke-width="6"/><path d="M74 62c-8-10 8-16 0-28M98 62c-8-10 8-16 0-28" fill="none" stroke="#0c0f0a" stroke-width="6" stroke-linecap="round"/></g>';
const file = '<g transform="translate(8 -10) scale(.7)"><path d="M56 34h60l32 32v100H56z" fill="#f3f4ec" stroke="#0c0f0a" stroke-width="6" stroke-linejoin="round"/><path d="M116 34v32h32" fill="none" stroke="#0c0f0a" stroke-width="6" stroke-linejoin="round"/><path d="M78 96h48M78 116h48M78 136h30" stroke="#0c0f0a" stroke-width="6" stroke-linecap="round"/></g>';
const ledger = '<g transform="translate(10 -11) scale(.7)"><path d="M46 40h108v122l-18-12-18 12-18-12-18 12-18-12-18 12z" fill="#e8cb84" stroke="#0c0f0a" stroke-width="6" stroke-linejoin="round"/><path d="M68 72h64M68 94h64M68 116h36" stroke="#0c0f0a" stroke-width="6" stroke-linecap="round"/></g>';

export const tourSlides = [
  { title: 'Welcome to OmniX', body: ['PDF, video, image and face tools in one place, with one simple way of working: <b>add a file, press the button, download the result</b>.'], picture: cup },
  { title: 'Most tools are free to run', body: PUBLIC_SITE
    ? ['PDF tools, video cutting and the layer canvas are free, with no account and no watermark.', 'Tools marked <b>Sent to AI</b> use a paid service, so they are only open when the owner has set money aside for them.']
    : ['PDF tools, video cutting and the layer canvas use your own server, so they cost nothing to use.', 'Tools marked <b>Sent to AI</b> send your file or words to a paid service. Each one shows a price first.'], picture: file },
  PUBLIC_SITE
    ? { title: 'Your files stay yours', body: ['Video, canvas and camera tools work inside your browser. PDF tools send your file to our server, and it is deleted within two days.', 'The tour takes about two minutes and uses none of your files.'], picture: ledger }
    : { title: 'You always know the cost', body: ['The Ledger lists every job, its file and an estimate of what it cost.', 'The tour takes about two minutes and spends nothing.'], picture: ledger },
];

const chapters: TourChapter[] = [
  {
    id: 'around', title: 'Getting around', summary: 'The four counters', route: '/', steps: [
      { target: 'nav', title: 'The menu', text: 'PDF, Video, Image and Face each have their own page of tools. The small arrows jump straight to a tool.' },
      { target: 'start-list', title: 'Getting started', text: 'Four small steps that tick themselves off as you work. Hide the list whenever you like.', optional: true },
    ],
  },
  {
    id: 'pdf', title: 'PDF counter', summary: 'Find the right tool', route: '/pdf', steps: [
      { target: 'tool-search', title: 'Search', text: 'Type what you want to do, such as shrink, combine or password.' },
      { target: 'tool-filters', title: 'Categories', text: 'Or browse by the kind of job.' },
      { target: 'tool-card', title: 'Where your file goes', text: `House pour means the work happens on ${PUBLIC_SITE ? 'our' : 'your own'} server for free. Sent to AI means it goes to a paid service.` },
    ],
  },
  {
    id: 'tool', title: 'Using a tool', summary: 'File, settings, Brew', route: '/pdf/compress', steps: [
      { target: 'dropzone', title: 'Add a file', text: 'Choose a file or drop it here. Every tool starts this way.' },
      { target: 'tool-fields', title: 'Settings', text: 'The settings are already sensible, so change them only if you need to.' },
      { target: 'tool-run', title: 'Brew', text: 'This runs the tool. Your download link appears right below it.' },
    ],
  },
  {
    id: 'video', title: 'Video', summary: 'Cut, join and caption', route: '/video', steps: [
      { target: 'tool-card', title: 'The full editor', text: 'A timeline with tracks, text and effects, for longer edits.' },
    ],
  },
  {
    id: 'trim', title: 'Quick cuts', summary: 'One clip, two numbers', route: '/video/trim', steps: [
      { target: 'tool-fields', title: 'Start and length', text: 'Say where the clip starts and how long it lasts. It is cut on the exact moment you typed.' },
    ],
  },
  {
    id: 'image', title: 'Image counter', summary: 'By hand or with AI', route: '/image', steps: [
      { target: 'tool-card', title: 'Layer canvas', text: `This one is free and works by hand. The other two ask AI to do it${PUBLIC_SITE ? '' : ' for a few cents'}.` },
    ],
  },
  {
    id: 'canvas', title: 'Layer canvas', summary: 'Edit a picture for free', route: '/image/canvas', steps: [
      { target: 'canvas-text', title: 'Add some text', text: 'Each picture or line of text is its own layer.', action: 'click' },
      { target: 'canvas-stage', title: 'Move it about', text: 'Drag a layer to move it, or pull its corners to resize and turn it.' },
      PUBLIC_SITE
        ? { target: 'canvas-download', title: 'Download', text: 'Puts the finished picture on your device. Nothing is uploaded.' }
        : { target: 'canvas-save', title: 'Save', text: 'Saves a PNG to your files, so it shows up on the home page and in the Ledger.' },
    ],
  },
  {
    id: 'generate', title: 'AI pictures', summary: 'Describe it, get it', route: '/image/generate', steps: [
      { target: 'generate-prompt', title: 'Describe the picture', text: 'Say what is in it and how it should look.' },
      PUBLIC_SITE
        ? { target: 'generate-run', title: 'Generate', text: 'This sends your words to a paid AI service. A note at the top of the page says when it is closed to visitors.' }
        : { target: 'generate-run', title: 'This one costs a little', text: 'Pressing Generate uses a paid service, at roughly four cents a picture.' },
    ],
  },
  {
    id: 'face', title: 'Face counter', summary: 'Filters and swaps', route: '/face', steps: [
      { target: 'tool-card', title: 'Live filters', text: 'Filters are free and stay in your browser. The two swap tools use a paid service.' },
    ],
  },
  {
    id: 'face-ar', title: 'Face filters', summary: 'Live from your camera', route: '/face/ar', steps: [
      { target: 'ar-start', title: 'Start the camera', text: 'Your browser asks for permission first. The video stays on this device and is never uploaded.' },
    ],
  },
  {
    id: 'face-swap', title: 'Face swap', summary: 'Permission comes first', route: '/face/swap-photo', steps: [
      { target: 'face-consent', title: 'Permission', text: 'A swap only runs after you confirm you may use these pictures. ' + (PUBLIC_SITE ? 'Results always carry an AI label.' : 'Results carry an AI label unless you turn it off.') },
    ],
  },
  {
    id: 'ledger', title: 'The Ledger', summary: 'Costs, services and files', route: '/dashboard', steps: [
      { target: 'ledger-spend', title: 'What it cost', text: 'An estimate of everything the paid services have charged so far.' },
      { target: 'ledger-services', title: 'Paid services', text: 'Which services are set up. If one fails, the next in line takes over.' },
      { target: 'ledger-jobs', title: 'Every job', text: 'Find an old result here and download it again.' },
    ],
  },
];

// Visitors have no Ledger: their own browser remembers their files.
export const tourChapters = PUBLIC_SITE ? chapters.filter((chapter) => chapter.route !== '/dashboard') : chapters;
