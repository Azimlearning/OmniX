import type { GalleryTool } from './types';

// productName is the Mask Counter's own flavor name — kept plain, per
// Design/omnix-cafe/01-identity.md ("the plainest of the four on purpose").
export const FACE_TOOLS: GalleryTool[] = [
  { id: 'ar', icon: '☺', title: 'AR Filter', productName: 'Mirror Filter', description: 'Real-time face landmarks and filters in your browser.' },
  { id: 'swap-photo', icon: '⇄', title: 'Face Swap Photo', productName: 'Sealed Portrait', description: 'Create a consent-gated, watermarked face-swap image.', leaves: true, cost: '~11¢' },
  { id: 'swap-video', icon: '▣', title: 'Face Swap Video', productName: 'Sealed Reel', description: 'Queue a consent-gated video face-swap job.', leaves: true, cost: '~11¢' },
];
