// The "order ticket" mark. Source and rules: docs/brand/kit/BRAND.md.
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" className={className}>
      <path d="M20 6h80v106l-10-9-10 9-10-9-10 9-10-9-10 9-10-9-10 9z" fill="#c3e62e" stroke="#0c0f0a" strokeWidth="7" />
      <path d="M34 24h52" stroke="#0c0f0a" strokeWidth="7" />
      <path d="M41 45l38 38M79 45L41 83" stroke="#0c0f0a" strokeWidth="13" />
    </svg>
  );
}
