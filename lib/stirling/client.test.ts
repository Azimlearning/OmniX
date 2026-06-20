import { describe, test, expect } from 'bun:test';
import { createStirlingClient } from './client';

describe('createStirlingClient().mergePdfs', () => {
  test('POSTs to /api/v1/general/merge-pdfs and returns the merged bytes', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      capturedMethod = init.method ?? '';
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.mergePdfs([
      { name: 'a.pdf', buffer: Buffer.from('a') },
      { name: 'b.pdf', buffer: Buffer.from('b') },
    ]);

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/merge-pdfs');
    expect(capturedMethod).toBe('POST');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad request', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });

    await expect(
      client.mergePdfs([{ name: 'a.pdf', buffer: Buffer.from('a') }])
    ).rejects.toThrow('Stirling merge-pdfs failed: 400');
  });
});

describe('createStirlingClient().splitPages', () => {
  test('POSTs to /api/v1/general/split-pages with the pageNumbers field', async () => {
    let capturedUrl = '';
    let capturedPageNumbers = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedPageNumbers = form.get('pageNumbers') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.splitPages({ name: 'a.pdf', buffer: Buffer.from('a') }, '1,3,5-10');

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/split-pages');
    expect(capturedPageNumbers).toBe('1,3,5-10');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad pages', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.splitPages({ name: 'a.pdf', buffer: Buffer.from('a') }, '1,3,5-10')
    ).rejects.toThrow('Stirling split-pages failed: 400');
  });
});

describe('createStirlingClient().compress', () => {
  test('POSTs to /api/v1/misc/compress-pdf with the optimizeLevel field', async () => {
    let capturedUrl = '';
    let capturedLevel = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedLevel = form.get('optimizeLevel') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.compress({ name: 'a.pdf', buffer: Buffer.from('a') }, 5);

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/misc/compress-pdf');
    expect(capturedLevel).toBe('5');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad level', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.compress({ name: 'a.pdf', buffer: Buffer.from('a') }, 5)
    ).rejects.toThrow('Stirling compress-pdf failed: 400');
  });
});

describe('createStirlingClient().rotate', () => {
  test('POSTs to /api/v1/general/rotate-pdf with the angle field', async () => {
    let capturedUrl = '';
    let capturedAngle = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedAngle = form.get('angle') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.rotate({ name: 'a.pdf', buffer: Buffer.from('a') }, 90);

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/rotate-pdf');
    expect(capturedAngle).toBe('90');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad angle', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.rotate({ name: 'a.pdf', buffer: Buffer.from('a') }, 90)
    ).rejects.toThrow('Stirling rotate-pdf failed: 400');
  });
});

describe('createStirlingClient().rearrangePages', () => {
  test('POSTs to /api/v1/general/rearrange-pages with the pageNumbers field', async () => {
    let capturedUrl = '';
    let capturedPageNumbers = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedPageNumbers = form.get('pageNumbers') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.rearrangePages({ name: 'a.pdf', buffer: Buffer.from('a') }, '3,1,2');

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/rearrange-pages');
    expect(capturedPageNumbers).toBe('3,1,2');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad order', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.rearrangePages({ name: 'a.pdf', buffer: Buffer.from('a') }, '3,1,2')
    ).rejects.toThrow('Stirling rearrange-pages failed: 400');
  });
});

describe('createStirlingClient().ocr', () => {
  test('POSTs to /api/v1/misc/ocr-pdf with languages and ocrType fields', async () => {
    let capturedUrl = '';
    let capturedLanguages: string[] = [];
    let capturedOcrType = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedLanguages = form.getAll('languages') as string[];
      capturedOcrType = form.get('ocrType') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.ocr({ name: 'a.pdf', buffer: Buffer.from('a') });

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/misc/ocr-pdf');
    expect(capturedLanguages).toEqual(['eng']);
    expect(capturedOcrType).toBe('Normal');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad ocr', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.ocr({ name: 'a.pdf', buffer: Buffer.from('a') })
    ).rejects.toThrow('Stirling ocr-pdf failed: 400');
  });
});

describe('createStirlingClient().convertPdfToWord', () => {
  test('POSTs to /api/v1/convert/pdf/word with the outputFormat field', async () => {
    let capturedUrl = '';
    let capturedOutputFormat = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedOutputFormat = form.get('outputFormat') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.convertPdfToWord({ name: 'a.pdf', buffer: Buffer.from('a') });

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/convert/pdf/word');
    expect(capturedOutputFormat).toBe('docx');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad convert', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.convertPdfToWord({ name: 'a.pdf', buffer: Buffer.from('a') })
    ).rejects.toThrow('Stirling convert-pdf-to-word failed: 400');
  });
});

describe('createStirlingClient().convertPdfToImage', () => {
  test('POSTs to /api/v1/convert/pdf/img with the imageFormat field', async () => {
    let capturedUrl = '';
    let capturedImageFormat = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedImageFormat = form.get('imageFormat') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.convertPdfToImage({ name: 'a.pdf', buffer: Buffer.from('a') });

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/convert/pdf/img');
    expect(capturedImageFormat).toBe('png');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad convert', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.convertPdfToImage({ name: 'a.pdf', buffer: Buffer.from('a') })
    ).rejects.toThrow('Stirling convert-pdf-to-image failed: 400');
  });
});

describe('createStirlingClient().addWatermark', () => {
  test('POSTs to /api/v1/security/add-watermark with the watermarkText field', async () => {
    let capturedUrl = '';
    let capturedWatermarkText = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedWatermarkText = form.get('watermarkText') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.addWatermark({ name: 'a.pdf', buffer: Buffer.from('a') }, 'CONFIDENTIAL');

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/security/add-watermark');
    expect(capturedWatermarkText).toBe('CONFIDENTIAL');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad watermark', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.addWatermark({ name: 'a.pdf', buffer: Buffer.from('a') }, 'CONFIDENTIAL')
    ).rejects.toThrow('Stirling add-watermark failed: 400');
  });
});

describe('createStirlingClient().autoRedact', () => {
  test('POSTs to /api/v1/security/auto-redact with the listOfText field', async () => {
    let capturedUrl = '';
    let capturedListOfText = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedListOfText = form.get('listOfText') as string;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.autoRedact({ name: 'a.pdf', buffer: Buffer.from('a') }, 'secret,confidential');

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/security/auto-redact');
    expect(capturedListOfText).toBe('secret,confidential');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad redact', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.autoRedact({ name: 'a.pdf', buffer: Buffer.from('a') }, 'secret,confidential')
    ).rejects.toThrow('Stirling auto-redact failed: 400');
  });
});

describe('createStirlingClient().htmlToPdf', () => {
  test('POSTs to /api/v1/convert/html/pdf with the zoom field and text/html content-type', async () => {
    let capturedUrl = '';
    let capturedZoom = '';
    let capturedType = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedZoom = form.get('zoom') as string;
      capturedType = (form.get('fileInput') as File).type;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.htmlToPdf({ name: 'a.html', buffer: Buffer.from('<p>hi</p>') });

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/convert/html/pdf');
    expect(capturedZoom).toBe('1');
    expect(capturedType).toContain('text/html');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad html', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.htmlToPdf({ name: 'a.html', buffer: Buffer.from('<p>hi</p>') })
    ).rejects.toThrow('Stirling html-to-pdf failed: 400');
  });
});

describe('createStirlingClient().markdownToPdf', () => {
  test('POSTs to /api/v1/convert/markdown/pdf with text/markdown content-type', async () => {
    let capturedUrl = '';
    let capturedType = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedType = (form.get('fileInput') as File).type;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.markdownToPdf({ name: 'a.md', buffer: Buffer.from('# hi') });

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/convert/markdown/pdf');
    expect(capturedType).toContain('text/markdown');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad markdown', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.markdownToPdf({ name: 'a.md', buffer: Buffer.from('# hi') })
    ).rejects.toThrow('Stirling markdown-to-pdf failed: 400');
  });
});

describe('createStirlingClient().certSign', () => {
  test('POSTs to /api/v1/security/cert-sign with certType and the p12File named field', async () => {
    let capturedUrl = '';
    let capturedCertType = '';
    let capturedShowSignature = '';
    let capturedP12: File | null = null;
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      const form = init.body as FormData;
      capturedCertType = form.get('certType') as string;
      capturedShowSignature = form.get('showSignature') as string;
      capturedP12 = form.get('p12File') as File;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.certSign(
      { name: 'a.pdf', buffer: Buffer.from('a') },
      { certType: 'PKCS12', password: 'secret', p12File: { name: 'cert.p12', buffer: Buffer.from('cert') } }
    );

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/security/cert-sign');
    expect(capturedCertType).toBe('PKCS12');
    expect(capturedShowSignature).toBe('false');
    expect(capturedP12).not.toBeNull();
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad sign', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    await expect(
      client.certSign(
        { name: 'a.pdf', buffer: Buffer.from('a') },
        { certType: 'PKCS12', p12File: { name: 'cert.p12', buffer: Buffer.from('cert') } }
      )
    ).rejects.toThrow('Stirling cert-sign failed: 400');
  });
});
