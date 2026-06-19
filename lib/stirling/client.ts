export interface StirlingFile {
  name: string;
  buffer: Buffer;
}

export interface StirlingClientOptions {
  baseUrl: string;
  fetchFn?: typeof fetch;
}

export function createStirlingClient({ baseUrl, fetchFn = fetch }: StirlingClientOptions) {
  return {
    async mergePdfs(files: StirlingFile[]): Promise<Buffer> {
      const form = new FormData();
      for (const f of files) {
        const bytes = Uint8Array.from(f.buffer);
        form.append('fileInput', new Blob([bytes]), f.name);
      }
      const res = await fetchFn(`${baseUrl}/api/v1/general/merge-pdfs`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        throw new Error(`Stirling merge-pdfs failed: ${res.status} ${await res.text()}`);
      }
      return Buffer.from(await res.arrayBuffer());
    },
  };
}
