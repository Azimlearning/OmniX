import type { GalleryTool } from './types';

// productName is the Darkroom's own flavor name — print/develop vocabulary. See
// Design/omnix-cafe/01-identity.md.
export const IMAGE_TOOLS: GalleryTool[] = [
  { id: 'canvas', icon: '▧', title: 'Layer Canvas', productName: 'The Contact Sheet', description: 'Crop, mask, composite, and adjust images in the local canvas.' },
  { id: 'generate', icon: '✺', title: 'Generate Image', productName: 'Fresh Print', description: 'Create an image from a prompt using the configured AI providers.', leaves: true, cost: '~11¢' },
  { id: 'edit', icon: '✎', title: 'Edit Image', productName: 'Retouch Pass', description: 'Describe an inpainting, removal, replacement, or style edit.', leaves: true, cost: '~11¢' },
];
