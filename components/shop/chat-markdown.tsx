import { Fragment, type ReactNode } from "react";
import Link from "next/link";

const MARK_PATTERN = /(\*\*([^*]+)\*\*|\*([^*\n]+)\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|(https?:\/\/[^\s<]+))/g;

function isInternalHref(href: string) {
  if (href.startsWith("/")) return true;
  try {
    const url = new URL(href);
    return url.hostname === "127.0.0.1" || url.hostname === "localhost";
  } catch {
    return false;
  }
}

function pathFromHref(href: string) {
  if (href.startsWith("/")) return href;
  try {
    const url = new URL(href);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}

function renderLink(href: string, label: string, key: string) {
  const className = "break-all font-medium text-hivis-ink underline decoration-hivis-ink/60 underline-offset-2 transition-colors hover:text-ink";
  if (isInternalHref(href)) {
    return (
      <Link className={className} href={pathFromHref(href)} key={key}>
        {label}
      </Link>
    );
  }
  return (
    <a className={className} href={href} key={key} rel="noreferrer" target="_blank">
      {label}
    </a>
  );
}

function inlinePieces(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(MARK_PATTERN.source, "g");
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${index}`;
    if (match[2]) nodes.push(<strong key={key}>{match[2]}</strong>);
    else if (match[3]) nodes.push(<em key={key}>{match[3]}</em>);
    else if (match[4]) {
      nodes.push(
        <code className="bg-chalk px-1 font-mono text-sm" key={key}>
          {match[4]}
        </code>,
      );
    } else if (match[5] && match[6]) nodes.push(renderLink(match[6], match[5], key));
    else if (match[7]) nodes.push(renderLink(match[7], match[7], key));
    last = match.index + match[0].length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function isBullet(line: string) {
  return /^[-*]\s+/.test(line);
}

export function ChatMarkdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  while (index < lines.length) {
    if (isBullet(lines[index] ?? "")) {
      const items: string[] = [];
      while (index < lines.length && isBullet(lines[index] ?? "")) {
        items.push((lines[index] ?? "").replace(/^[-*]\s+/, ""));
        index += 1;
      }
      blocks.push(
        <ul className="my-1 list-disc pl-5" key={`ul-${index}`}>
          {items.map((item, itemIndex) => (
            <li key={`li-${index}-${itemIndex}`}>{inlinePieces(item, `li-${index}-${itemIndex}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    const paragraph: string[] = [];
    while (index < lines.length && !isBullet(lines[index] ?? "") && lines[index] !== "") {
      paragraph.push(lines[index] ?? "");
      index += 1;
    }
    if (paragraph.length > 0) {
      blocks.push(
        <p className="type-body whitespace-pre-wrap" key={`p-${index}`}>
          {paragraph.map((line, lineIndex) => (
            <Fragment key={`l-${index}-${lineIndex}`}>
              {lineIndex > 0 ? "\n" : null}
              {inlinePieces(line, `p-${index}-${lineIndex}`)}
            </Fragment>
          ))}
        </p>,
      );
    } else {
      index += 1;
    }
  }

  return <div className="type-body" data-chat-text="">{blocks}</div>;
}
