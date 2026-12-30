const LONGEST_SIDE = 2048;
const SMALL_ENOUGH = 1.8 * 1024 * 1024;

/** Makes a large photo small enough to send (hosted servers take 4.5 MB in all). Small ones are left alone. */
export async function shrinkPhoto(file: File): Promise<File> {
  if (file.size <= SMALL_ENOUGH) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    // WebP keeps see-through areas, which a PNG may have and a JPEG cannot.
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]*$/, blob.type === 'image/jpeg' ? '.jpg' : `.${blob.type.split('/')[1]}`), { type: blob.type }) : file;
  } catch {
    return file; // The server gives the reason if it cannot read it either.
  }
}
