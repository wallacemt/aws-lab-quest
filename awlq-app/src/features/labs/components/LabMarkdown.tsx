import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/rich-text/CodeBlock";
import { ExternalLink } from "@/components/rich-text/ExternalLink";
import "../labs.css";

const components: Components = {
  a: ({ href, children }) => <ExternalLink href={href}>{children}</ExternalLink>,
  pre: ({ children }) => {
    if (!isValidElement<{ className?: string; children?: ReactNode }>(children)) return null;
    const { className, children: code } = children.props;
    return (
      <CodeBlock
        text={String(code ?? "").replace(/\n$/, "")}
        language={className?.replace("language-", "") ?? "text"}
      />
    );
  },
};

/** Texto do lab. Títulos e imagens ficam de fora: a tela já cuida da estrutura. */
export function LabMarkdown({ children }: { children: string }) {
  return (
    <div className="lab-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        disallowedElements={["h1", "h2", "h3", "h4", "h5", "h6", "img"]}
        unwrapDisallowed
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
