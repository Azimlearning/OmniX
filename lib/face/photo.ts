import sharp from 'sharp';

const LONGEST_SIDE = 2048;

/** A photo as the editing models want it: upright, not huge, and in a format they all read. */
export async function preparePhoto(data: Buffer): Promise<{ data: string; mimeType: string } | null> {
  try {
    const photo = await sharp(data)
      .rotate()
      .resize(LONGEST_SIDE, LONGEST_SIDE, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fff' })
      .jpeg({ quality: 92 })
      .toBuffer();
    return { data: photo.toString('base64'), mimeType: 'image/jpeg' };
  } catch {
    return null;
  }
}
