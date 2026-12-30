/** The `opencut` class switches the page to the editor's own controls (components/video/opencut/theme.css). */
export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return <div className="opencut flex min-h-0 flex-1 flex-col">{children}</div>;
}
