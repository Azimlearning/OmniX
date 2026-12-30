import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';

/** How long the sound in a file really is, read packet by packet and not from what its header claims. */
export async function audioSeconds(data: Buffer): Promise<number> {
  const input = new Input({ source: new BufferSource(new Uint8Array(data)), formats: ALL_FORMATS });
  try {
    return (await (await input.getPrimaryAudioTrack())?.computeDuration()) ?? 0;
  } catch {
    return 0;
  } finally {
    input.dispose();
  }
}
