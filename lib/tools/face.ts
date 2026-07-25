import type { GalleryTool } from './types';

export const FACE_TOOLS: GalleryTool[] = [
  { id: 'ar', icon: '☺', title: 'AR Filter', description: 'Real-time face landmarks and filters in your browser.' },
  { id: 'swap-photo', icon: '⇄', title: 'Face Swap Photo', description: 'Create a consent-gated, watermarked face-swap image.', leaves: true, cost: '~11¢' },
  { id: 'swap-video', icon: '▣', title: 'Face Swap Video', description: 'Queue a consent-gated video face-swap job.', leaves: true, cost: '~11¢' },
];
