'use client';

import { useEffect, useState } from 'react';

export interface MadeFile {
  blob: Blob;
  name: string;
}

/** A file made in this browser. It is gone when the page closes, so the text says to download it. */
export function BrowserResult({ file }: { file: MadeFile }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const made = URL.createObjectURL(file.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address must be released again
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  if (!url) return null;
  return (
    <div className="space-y-2">
      {file.blob.type.startsWith('video/') ? <video src={url} controls className="max-w-full border" /> : <audio src={url} controls className="w-full" />}
      <a className="result-link" href={url} download={file.name}>Download {file.name}</a>
      <p className="tool-note">{(file.blob.size / 1024 / 1024).toFixed(1)} MB. Made on your computer and not saved anywhere else, so download it before you leave.</p>
    </div>
  );
}
