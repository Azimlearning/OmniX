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

export interface FormFieldExtraction {
  // Shape is passed through verbatim from Stirling's /api/v1/form/fields response — a personal
  // tool doesn't need a validated schema for this, just the raw JSON to show the user.
  [key: string]: unknown;
}

export function createStirlingClient({ baseUrl, fetchFn = fetch }: StirlingClientOptions) {
  async function postMultipart(
    path: string,
    label: string,
    files: StirlingFile[],
    fields: Record<string, string | string[]> = {},
    namedFiles: Record<string, StirlingFile> = {},
    fileFieldName: string = 'fileInput'
  ): Promise<Buffer> {
    const form = buildForm(files, fields, namedFiles, fileFieldName);
    const res = await fetchFn(`${baseUrl}${path}`, { method: 'POST', body: form });
    if (!res.ok) {
      throw new Error(`Stirling ${label} failed: ${res.status} ${await res.text()}`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  function buildForm(
    files: StirlingFile[],
    fields: Record<string, string | string[]>,
    namedFiles: Record<string, StirlingFile>,
    fileFieldName: string
  ): FormData {
    const form = new FormData();
    for (const f of files) {
      // Content-Type matters here: confirmed live against Stirling 2.13.1 — convert-pdf-to-word
      // (and likely other format-sensitive endpoints) reject an untyped Blob with a bare 400,
      // while merge/split/rotate etc. don't care. Always declare it.
      form.append(fileFieldName, new Blob([Uint8Array.from(f.buffer)], { type: f.mimeType ?? 'application/pdf' }), f.name);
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
    return form;
  }

  // /api/v1/form/* is a plain @RestController on a different DTO convention from every other
  // endpoint here — the file field is literally named "file", not "fileInput" (confirmed against
  // source 2026-07-22). Sending "fileInput" would silently 400, the same class of bug as the
  // watermark/cert-sign missing-default NPEs.
  async function postMultipartJson<T>(path: string, label: string, form: FormData): Promise<T> {
    const res = await fetchFn(`${baseUrl}${path}`, { method: 'POST', body: form });
    if (!res.ok) {
      throw new Error(`Stirling ${label} failed: ${res.status} ${await res.text()}`);
    }
    return (await res.json()) as T;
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

    // All 8 `prevent*` restriction flags are hardcoded false — a single-user tool has no reason to
    // restrict its own future reader, only to gate opening the file. keyLength 256 is the strongest
    // of Stirling's allowed values (40/128/256, confirmed against source). ownerPassword defaults to
    // the same value as password when not given a distinct one — Stirling requires the field present.
    addPassword: (file: StirlingFile, opts: { password: string; ownerPassword?: string }) =>
      postMultipart('/api/v1/security/add-password', 'add-password', [file], {
        password: opts.password,
        ownerPassword: opts.ownerPassword ?? opts.password,
        keyLength: '256',
        preventAssembly: 'false',
        preventExtractContent: 'false',
        preventExtractForAccessibility: 'false',
        preventFillInForm: 'false',
        preventModify: 'false',
        preventModifyAnnotations: 'false',
        preventPrinting: 'false',
        preventPrintingFaithful: 'false',
      }),

    removePassword: (file: StirlingFile, password: string) =>
      postMultipart('/api/v1/security/remove-password', 'remove-password', [file], { password }),

    // PDFFile-only DTO (no extra fields) — Ghostscript primary, qpdf then PDFBox fallback server-side.
    repair: (file: StirlingFile) => postMultipart('/api/v1/misc/repair', 'repair', [file]),

    // MVP only exposes whitespace auto-crop (no coordinate-picker UI exists yet in OmniX to drive
    // manual x/y/width/height). removeDataOutsideCrop defaults true server-side, left unset here.
    crop: (file: StirlingFile) =>
      postMultipart('/api/v1/general/crop', 'crop', [file], { autoCrop: 'true' }),

    // Source marks fontSize/fontType REQUIRED despite having schema defaults — same "send explicit
    // despite documented default" gotcha as watermark/cert-sign/html-to-pdf. position 1-9 grid
    // (8 = bottom-center); customText "{n}" prints the bare page number.
    addPageNumbers: (file: StirlingFile, opts: { position?: number; startingNumber?: number } = {}) =>
      postMultipart('/api/v1/misc/add-page-numbers', 'add-page-numbers', [file], {
        customMargin: 'medium',
        fontSize: '12',
        fontType: 'helvetica',
        fontColor: '#000000',
        zeroPad: '0',
        position: String(opts.position ?? 8),
        startingNumber: String(opts.startingNumber ?? 1),
        pagesToNumber: 'all',
        customText: '{n}',
      }),

    // outputFormat allowableValues confirmed: pdfa/pdfa-1/pdfa-2/pdfa-2b/pdfa-3/pdfa-3b/pdfx.
    // MVP fixes "pdfa" (the common case) and non-strict (a failed strict conversion errors instead
    // of returning a best-effort file — not what a single user wants by default).
    convertToPdfA: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/pdf/pdfa', 'pdf-to-pdfa', [file], {
        outputFormat: 'pdfa',
        strict: 'false',
      }),

    // fileInput is an array field here (multi-image) — postMultipart already appends every entry
    // in `files` under the same field name, so passing multiple StirlingFiles just works.
    imagesToPdf: (files: StirlingFile[]) =>
      postMultipart('/api/v1/convert/img/pdf', 'img-to-pdf', files, {
        fitOption: 'fillPage',
        colorType: 'color',
        autoRotate: 'false',
      }),

    // allowableValues: ppt/pptx/odp. LARGE_WEIGHT server-side hint (LibreOffice-backed) — give
    // callers a longer timeout than the Phase A operations.
    convertToPresentation: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/pdf/presentation', 'pdf-to-presentation', [file], {
        outputFormat: 'pptx',
      }),

    // Tabula-based table extraction, one sheet per detected table — not a generic converter. A PDF
    // with no tabular structure legitimately produces a near-empty workbook; that's not a bug.
    convertToExcel: (file: StirlingFile, pageNumbers: string = 'all') =>
      postMultipart('/api/v1/convert/pdf/xlsx', 'pdf-to-excel', [file], { pageNumbers }),

    // One LibreOffice-backed endpoint covers Word/Excel/PowerPoint/RTF/ODF-family → PDF. Source
    // validates by the *filename's* extension, not content-type — the caller must preserve the
    // real original filename (same "filename matters" lesson as convert-to-word/html-to-pdf).
    officeToPdf: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/file/pdf', 'office-to-pdf', [file]),

    // PDFFile-only DTO. Returns raw text/markdown bytes, not a PDF — caller must not assume a .pdf
    // output extension the way every other convert* method here can.
    convertToMarkdown: (file: StirlingFile) =>
      postMultipart('/api/v1/convert/pdf/markdown', 'pdf-to-markdown', [file]),

    // /api/v1/form/* uses "file" as the multipart field name (not "fileInput" — see buildForm's
    // fileFieldName param and the comment on postMultipartJson). Returns JSON describing each form
    // field, not a file — used to let the UI show the user what fields exist before filling them.
    listFormFields: (file: StirlingFile) => {
      const form = buildForm([file], {}, {}, 'file');
      return postMultipartJson<FormFieldExtraction>('/api/v1/form/fields', 'form-fields', form);
    },

    // values is a plain field->value JSON object, sent as the "data" multipart part per source
    // (@RequestPart(value = "data")) — a raw JSON string, not form fields.
    fillForm: (file: StirlingFile, values: Record<string, string>, flatten: boolean = false) => {
      const form = buildForm([file], { flatten: String(flatten) }, {}, 'file');
      form.append('data', new Blob([JSON.stringify(values)], { type: 'application/json' }), 'data.json');
      return (async () => {
        const res = await fetchFn(`${baseUrl}/api/v1/form/fill`, { method: 'POST', body: form });
        if (!res.ok) {
          throw new Error(`Stirling form-fill failed: ${res.status} ${await res.text()}`);
        }
        return Buffer.from(await res.arrayBuffer());
      })();
    },
  };
}
