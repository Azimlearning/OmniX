'use client';

import { useId, useRef, useState } from 'react';

export function Dropzone({
  label = 'Select files',
  hint = 'or drop the batch here',
  accept,
  multiple = false,
  disabled = false,
  onFilesSelected,
  children,
}: {
  label?: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
  children?: React.ReactNode;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    onFilesSelected(multiple ? Array.from(fileList) : [fileList[0]]);
  }

  return (
    <div className="space-y-3">
      <div
        className="dropzone"
        data-dragging={isDragging}
        data-disabled={disabled}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {label}
        </button>
        <p className="dropzone-hint">{hint}</p>
      </div>
      {children}
    </div>
  );
}
