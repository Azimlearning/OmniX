import type { GalleryTool } from './types';

export const VIDEO_TOOLS: GalleryTool[] = [
  { id: 'editor', href: '/video/editor', icon: '▤', title: 'Timeline Editor', description: 'Open the multi-track timeline for clips, layers, text, and transitions.', category: 'Editor' },
  { id: 'trim', icon: '✂', title: 'Trim Clip', description: 'Cut a video to a selected start and duration.', category: 'Edit' },
  { id: 'transcode', icon: '▣', title: 'Transcode MP4', description: 'Convert a video to H.264 MP4.', category: 'Edit' },
  { id: 'audio', icon: '♪', title: 'Extract Audio', description: 'Extract an MP3 audio track from a video.', category: 'Edit' },
  { id: 'concat', icon: '+', title: 'Join Clips', description: 'Concatenate matching clips into one video — drag to set order.', category: 'Edit' },
  { id: 'subtitles', icon: '≡', title: 'Burn Subtitles', description: 'Embed an SRT, VTT, or ASS subtitle track.', category: 'Edit' },
  { id: 'transcribe', icon: '◐', title: 'Auto Captions', description: 'Generate SRT captions using Whisper.', leaves: true, cost: '~4¢', category: 'AI' },
  { id: 'generate', icon: '✺', title: 'Generate Video', description: 'Create a video from a prompt through fal.ai.', leaves: true, cost: '~12¢', category: 'AI' },
  { id: 'seedance', icon: 'D', title: 'Seedance Director', description: 'Turn intent, action, camera, and references into a production prompt.', leaves: false, category: 'AI' },
  { id: 'motion', icon: 'M', title: 'MotionForge', description: 'Render kinetic typography into a video.', category: 'AI' },
];
