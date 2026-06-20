export interface StirlingFile {
  name: string;
  buffer: Buffer;
  mimeType?: string;
}

export interface CertSignOptions {
  certType: 'PEM' | 'PKCS12' | 'PFX' | 'JKS' | 'SERVER';
  password?: string;
  privateKeyFile?: StirlingFile;
  certFile?: StirlingFile;
  p12File?: StirlingFile;
  jksFile?: StirlingFile;
  reason?: string;
  location?: string;
  name?: string;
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
    fields: Record<string, string | string[]> = {},
    namedFiles: Record<string, StirlingFile> = {}
  ): Promise<Buffer> {
    const form = new FormData();
    for (const f of files) {
      // Content-Type matters here: confirmed live against Stirling 2.13.1 — convert-pdf-to-word
      // (and likely other format-sensitive endpoints) reject an untyped Blob with a bare 400,
      // while merge/split/rotate etc. don't care. Always declare it.
      form.append('fileInput', new Blob([Uint8Array.from(f.buffer)], { type: f.mimeType ?? 'application/pdf' }), f.name);
    }
    for (const [fieldName, f] of Object.entries(namedFiles)) {
      form.append(fieldName, new Blob([Uint8Array.from(f.buffer)], { type: f.mimeType ?? 'application/octet-stream' }), f.name);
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

    // Fixed defaults for a simple personal-tool watermark (not user-tunable yet — see PRD §5.1).
    // ALL of these are sent explicitly because Stirling 2.13.1 does NOT apply the "default" values
    // shown in its OpenAPI schema when a multipart field is omitted — omitting any of them throws a
    // raw server-side NullPointerException, not a clean 400. Verified live by binary-searching the fields:
    //   - alphabet omitted   → NPE in String.hashCode() (the font-selection switch)
    //   - customColor omitted → NPE in String.startsWith() (the hex-color parser)
    //   - convertPDFToImage omitted → NPE
    //   - opacity is a 0.0-1.0 float (NOT 0-100 — an earlier guess was wrong and silently out of range)
    // fontSize in points, rotation in degrees, widthSpacer/heightSpacer in px (tiling gap).
    addWatermark: (file: StirlingFile, watermarkText: string) =>
      postMultipart('/api/v1/security/add-watermark', 'add-watermark', [file], {
        watermarkType: 'text',
        watermarkText,
        alphabet: 'roman',
        fontSize: '30',
        rotation: '45',
        opacity: '0.5',
        widthSpacer: '50',
        heightSpacer: '50',
        customColor: '#d3d3d3',
        convertPDFToImage: 'false',
      }),

    autoRedact: (file: StirlingFile, listOfText: string) =>
      postMultipart('/api/v1/security/auto-redact', 'auto-redact', [file], { listOfText }),

    // Source filename must literally end in .html or .zip — the controller validates by suffix,
    // not content-type. zoom is documented as having a default but, per the watermark/cert-sign
    // gotcha pattern in this API, is sent explicitly.
    htmlToPdf: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/html/pdf', 'html-to-pdf', [{ ...file, mimeType: file.mimeType ?? 'text/html' }], {
        zoom: '1',
      }),

    // Source filename must end in .md or .zip (suffix-validated, same as htmlToPdf).
    markdownToPdf: (file: StirlingFile) =>
      postMultipart(
        '/api/v1/convert/markdown/pdf',
        'markdown-to-pdf',
        [{ ...file, mimeType: file.mimeType ?? 'text/markdown' }],
        {}
      ),

    // showSignature/showLogo are documented as having defaults but Stirling marks them REQUIRED in
    // its schema anyway — same "send explicit despite default" gotcha as watermark/html-to-pdf.
    // A personal tool only needs a real cert signature (no visual stamp), so showSignature/showLogo
    // are hardcoded false; certType selects which of privateKeyFile+certFile / p12File / jksFile is sent.
    certSign: (file: StirlingFile, opts: CertSignOptions) => {
      const namedFiles: Record<string, StirlingFile> = {};
      if (opts.privateKeyFile) namedFiles.privateKeyFile = opts.privateKeyFile;
      if (opts.certFile) namedFiles.certFile = opts.certFile;
      if (opts.p12File) namedFiles.p12File = opts.p12File;
      if (opts.jksFile) namedFiles.jksFile = opts.jksFile;
      return postMultipart(
        '/api/v1/security/cert-sign',
        'cert-sign',
        [file],
        {
          certType: opts.certType,
          password: opts.password ?? '',
          showSignature: 'false',
          showLogo: 'false',
          reason: opts.reason ?? 'Signed by SPDF',
          location: opts.location ?? 'SPDF',
          name: opts.name ?? 'SPDF',
          pageNumber: '1',
        },
        namedFiles
      );
    },
  };
}
