import type { GalleryTool } from './types';

// productName is the Mask Counter's own flavor name — kept plain, per
// Design/omnix-cafe/01-identity.md ("the plainest of the four on purpose"). icon keys resolve
// through components/icons/CafeIcons.tsx.
export const FACE_TOOLS: GalleryTool[] = [
  { id: 'ar', icon: 'mask', title: 'AR Filter', productName: 'Mirror Filter', description: 'Real-time face landmarks and filters in your browser.' },
  { id: 'swap-photo', icon: 'portrait-swap', title: 'Face Swap Photo', productName: 'Sealed Portrait', description: 'Put a face from one photo into another. Asks for permission and adds an AI label.', leaves: true, cost: '~3¢' },
  { id: 'swap-video', icon: 'film-swap', title: 'Face Swap Video', productName: 'Sealed Reel', description: 'Swap a face in a video. Asks for permission and adds an AI label.', leaves: true, cost: '~20¢' },
];
