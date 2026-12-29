// ffprobe wrapper: just the facts the video tools decide on. fluent-ffmpeg finds ffprobe on PATH,
// via FFPROBE_PATH, or next to the configured ffmpeg.
import ffmpeg from 'fluent-ffmpeg';

export interface MediaInfo {
  duration: number;
  video?: {
    codec: string;
    width: number;
    height: number;
    pixFmt: string;
    fps: string;
    timeBase: string;
    rotation: number;
  };
  audio?: { codec: string; sampleRate: string; channels: number };
}

export async function probeMedia(path: string): Promise<MediaInfo> {
  const data = await new Promise<any>((resolve, reject) => {
    ffmpeg.ffprobe(path, (error, result) =>
      error ? reject(new Error('Could not read this file. It does not look like a video or audio file.')) : resolve(result)
    );
  });
  const streams: any[] = data.streams ?? [];
  // Cover art in audio files shows up as a video stream; it is not one.
  const video = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const audio = streams.find((s) => s.codec_type === 'audio');
  return {
    duration: Number(data.format?.duration) || 0,
    video: video && {
      codec: video.codec_name,
      width: video.width,
      height: video.height,
      pixFmt: video.pix_fmt,
      fps: video.r_frame_rate,
      timeBase: video.time_base,
      rotation: Number(video.rotation ?? video.tags?.rotate) || 0,
    },
    audio: audio && { codec: audio.codec_name, sampleRate: String(audio.sample_rate), channels: audio.channels },
  };
}
