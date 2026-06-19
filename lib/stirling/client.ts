export interface StirlingFile {
  name: string;
  buffer: Buffer;
}

export interface StirlingClientOptions {
  baseUrl: string;
  fetchFn?: typeof fetch;
}

export function createStirlingClient({ baseUrl, fetchFn = fetch }: StirlingClientOptions) {
  async function postMultipart(
    path: string,
    label: string,
    files: StirlingFile[],
    fields: Record<string, string | string[]> = {}
  ): Promise<Buffer> {
    const form = new FormData();
    for (const f of files) {
      form.append('fileInput', new Blob([Uint8Array.from(f.buffer)]), f.name);
    }
    for (const [key, value] of Object.entries(fields)) {
      if (Array.isArray(value)) {
        for (const v of value) form.append(key, v);
      } else {
        form.append(key, value);
      }
    }
    const res = await fetchFn(`${baseUrl}${path}`, { method: 'POST', body: form });
    if (!res.ok) {
      throw new Error(`Stirling ${label} failed: ${res.status} ${await res.text()}`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  return {
    mergePdfs: (files: StirlingFile[]) => postMultipart('/api/v1/general/merge-pdfs', 'merge-pdfs', files),

    splitPages: (file: StirlingFile, pageNumbers: string) =>
      postMultipart('/api/v1/general/split-pages', 'split-pages', [file], { pageNumbers }),

    compress: (file: StirlingFile, optimizeLevel: number) =>
      postMultipart('/api/v1/misc/compress-pdf', 'compress-pdf', [file], { optimizeLevel: String(optimizeLevel) }),

    rotate: (file: StirlingFile, angle: number) =>
      postMultipart('/api/v1/general/rotate-pdf', 'rotate-pdf', [file], { angle: String(angle) }),

    rearrangePages: (file: StirlingFile, pageNumbers: string) =>
      postMultipart('/api/v1/general/rearrange-pages', 'rearrange-pages', [file], { pageNumbers }),

    ocr: (file: StirlingFile, languages: string[] = ['eng']) =>
      postMultipart('/api/v1/misc/ocr-pdf', 'ocr-pdf', [file], { languages, ocrType: 'Normal' }),

    convertPdfToWord: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/pdf/word', 'convert-pdf-to-word', [file], { outputFormat: 'docx' }),

    convertPdfToImage: (file: StirlingFile, imageFormat: string = 'png') =>
      postMultipart('/api/v1/convert/pdf/img', 'convert-pdf-to-image', [file], {
        imageFormat,
        colorType: 'color',
        dpi: '300',
        singleOrMultiple: 'single',
      }),

    // Fixed defaults for a simple personal-tool watermark (not user-tunable yet — see PRD §5.1):
    // fontSize in points, rotation in degrees, opacity 0-100 (50 = half-transparent),
    // widthSpacer/heightSpacer in pixels (tiling gap between repeated watermark instances).
    addWatermark: (file: StirlingFile, watermarkText: string) =>
      postMultipart('/api/v1/security/add-watermark', 'add-watermark', [file], {
        watermarkType: 'text',
        watermarkText,
        fontSize: '30',
        rotation: '45',
        opacity: '50',
        widthSpacer: '50',
        heightSpacer: '50',
      }),

    autoRedact: (file: StirlingFile, listOfText: string) =>
      postMultipart('/api/v1/security/auto-redact', 'auto-redact', [file], { listOfText }),
  };
}
