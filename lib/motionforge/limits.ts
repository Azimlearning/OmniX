const MAX_SIDE = 1920;

// Every value here costs memory or render time, so each is bounded before anything starts.
export function renderOptionsError(o: {
  text: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
}): string | null {
  const within = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max;
  const side = (n: number) => within(n, 16, MAX_SIDE) && n % 2 === 0;
  if (!o.text) return 'Enter some text to animate.';
  if (o.text.length > 500) return 'Text must be 500 characters or fewer.';
  if (!side(o.width) || !side(o.height)) return `Width and height must be even numbers from 16 to ${MAX_SIDE}.`;
  if (!within(o.fps, 1, 60)) return 'Frame rate must be from 1 to 60.';
  if (!Number.isInteger(o.durationInFrames) || !within(o.durationInFrames, 1, 600)) {
    return 'Duration must be a whole number of frames from 1 to 600.';
  }
  return null;
}
