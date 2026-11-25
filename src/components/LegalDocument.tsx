import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const componentes: Components = {
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
  // Las tablas se desplazan horizontalmente en pantallas angostas.
  table: ({ children }) => (
    <div className="tabla" role="region" aria-label="Tabla" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
};

export function LegalDocument({ markdown }: { markdown: string }) {
  return (
    <article className="legal mx-auto max-w-2xl px-4 pt-4 pb-10">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={componentes}>
        {markdown}
      </ReactMarkdown>
    </article>
  );
}
