// Where this copy of the app runs, fixed when it is built. Safe to read in the browser.

/** Open to visitors without a password. */
export const PUBLIC_SITE = process.env.NEXT_PUBLIC_OMNIX_PUBLIC === '1';

/** A hosted copy has no FFmpeg, so the video tools do their work in the browser instead. */
export const VIDEO_IN_BROWSER = process.env.NEXT_PUBLIC_OMNIX_BROWSER_VIDEO === '1';
