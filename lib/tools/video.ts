import type { GalleryTool } from './types';

// productName is the Steam Press's own flavor name for each function — press/steam vocabulary,
// deliberately distinct from the Matcha Bar's matcha-product vocabulary. See
// Design/omnix-cafe/01-identity.md. icon keys resolve through components/icons/CafeIcons.tsx.
export const VIDEO_TOOLS: GalleryTool[] = [
  { id: 'editor', href: '/video/editor', icon: 'press-floor', title: 'Timeline Editor', productName: 'The Press Floor', description: 'Open the multi-track timeline for clips, layers, text, and transitions.', category: 'Editor' },
  { id: 'trim', icon: 'scissors', title: 'Trim Clip', productName: 'Clean Cut', description: 'Cut a video to a selected start and duration.', category: 'Edit' },
  { id: 'transcode', icon: 'repress', title: 'Convert to MP4', productName: 'Re-Press', description: 'Turn any video into an MP4 that plays almost anywhere.', category: 'Edit' },
  { id: 'audio', icon: 'steam', title: 'Extract Audio', productName: 'Steam Off', description: 'Save the sound of a video as an MP3.', category: 'Edit' },
  { id: 'concat', icon: 'join', title: 'Join Clips', productName: 'Joined Batch', description: 'Join clips into one video. Drag to set the order.', category: 'Edit' },
  { id: 'subtitles', icon: 'captions', title: 'Add Subtitles', productName: 'Stamped Captions', description: 'Put a subtitle file (SRT, VTT or ASS) onto the picture.', category: 'Edit' },
  { id: 'transcribe', icon: 'pressed-captions', title: 'Auto Captions', productName: 'Pressed Captions', description: 'Turn speech into an SRT caption file.', leaves: true, cost: '~1¢/min', category: 'AI' },
  { id: 'generate', icon: 'spark', title: 'Generate Video', productName: 'Fresh Press', description: 'Create a short video from a prompt.', leaves: true, cost: '~2¢', category: 'AI' },
  { id: 'seedance', icon: 'clapper', title: 'Seedance Director', productName: 'Press Order', description: 'Turn intent, action, camera, and references into a production prompt.', leaves: false, category: 'AI' },
  { id: 'motion', icon: 'kinetic', title: 'MotionForge', productName: 'Kinetic Press', description: 'Render kinetic typography into a video.', category: 'AI' },
];
