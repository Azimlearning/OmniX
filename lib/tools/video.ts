import type { GalleryTool } from './types';

// productName is the Steam Press's own flavor name for each function — press/steam vocabulary,
// deliberately distinct from the Matcha Bar's matcha-product vocabulary. See
// Design/omnix-cafe/01-identity.md.
export const VIDEO_TOOLS: GalleryTool[] = [
  { id: 'editor', href: '/video/editor', icon: '▤', title: 'Timeline Editor', productName: 'The Press Floor', description: 'Open the multi-track timeline for clips, layers, text, and transitions.', category: 'Editor' },
  { id: 'trim', icon: '✂', title: 'Trim Clip', productName: 'Clean Cut', description: 'Cut a video to a selected start and duration.', category: 'Edit' },
  { id: 'transcode', icon: '▣', title: 'Transcode MP4', productName: 'Re-Press', description: 'Convert a video to H.264 MP4.', category: 'Edit' },
  { id: 'audio', icon: '♪', title: 'Extract Audio', productName: 'Steam Off', description: 'Extract an MP3 audio track from a video.', category: 'Edit' },
  { id: 'concat', icon: '+', title: 'Join Clips', productName: 'Joined Batch', description: 'Concatenate matching clips into one video — drag to set order.', category: 'Edit' },
  { id: 'subtitles', icon: '≡', title: 'Burn Subtitles', productName: 'Stamped Captions', description: 'Embed an SRT, VTT, or ASS subtitle track.', category: 'Edit' },
  { id: 'transcribe', icon: '◐', title: 'Auto Captions', productName: 'Pressed Captions', description: 'Generate SRT captions using Whisper.', leaves: true, cost: '~4¢', category: 'AI' },
  { id: 'generate', icon: '✺', title: 'Generate Video', productName: 'Fresh Press', description: 'Create a video from a prompt through fal.ai.', leaves: true, cost: '~12¢', category: 'AI' },
  { id: 'seedance', icon: 'D', title: 'Seedance Director', productName: 'Press Order', description: 'Turn intent, action, camera, and references into a production prompt.', leaves: false, category: 'AI' },
  { id: 'motion', icon: 'M', title: 'MotionForge', productName: 'Kinetic Press', description: 'Render kinetic typography into a video.', category: 'AI' },
];
