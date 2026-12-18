'use client';

import React from 'react';

function sanitizeUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    if (match[1]?.startsWith('![')) {
      const alt = match[2] ?? '';
      const src = sanitizeUrl(match[3] ?? '');
      if (src) {
        tokens.push(
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={key++}
            src={src}
            alt={alt}
            className="my-1 inline-block max-w-full rounded"
            loading="lazy"
          />,
        );
      }
    } else if (match[4] && match[5]) {
      const label = match[4];
      const href = sanitizeUrl(match[5]);
      if (href) {
        const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(label);
        if (imgMatch) {
          const imgSrc = sanitizeUrl(imgMatch[2] ?? '');
          tokens.push(
            <a key={key++} href={href} target="_blank" rel="noreferrer" className="inline-block">
              {imgSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgSrc} alt={imgMatch[1] ?? ''} className="inline-block max-w-full rounded" loading="lazy" />
              ) : (
                label
              )}
            </a>,
          );
        } else {
          tokens.push(
            <a key={key++} href={href} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">
              {label}
            </a>,
          );
        }
      } else {
        tokens.push(label);
      }
    } else if (match[6]) {
      tokens.push(
        <code key={key++} className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
          {match[6]}
        </code>,
      );
    } else if (match[7]) {
      tokens.push(<strong key={key++}>{match[7]}</strong>);
    } else if (match[8]) {
      tokens.push(<em key={key++}>{match[8]}</em>);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function MarkdownPreview({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !(lines[i]?.trim().startsWith('```'))) {
        codeLines.push(lines[i] ?? '');
        i++;
      }
      i++;
      blocks.push(
        <pre key={key++} className="overflow-x-auto rounded-lg border border-border bg-surface-muted p-3 font-mono text-xs leading-relaxed">
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    if (trimmed.startsWith('<div align="center">') || trimmed === '</div>' || trimmed.startsWith('<p align="center">')) {
      const inner = trimmed
        .replace(/^<div align="center">/, '')
        .replace(/<\/div>$/, '')
        .replace(/^<p align="center">/, '')
        .replace(/<\/p>$/, '')
        .trim();
      if (inner) {
        blocks.push(
          <div key={key++} className="flex flex-wrap items-center justify-center gap-2 text-center">
            {renderInline(inner)}
          </div>,
        );
      }
      i++;
      continue;
    }

    if (trimmed.startsWith('<img ')) {
      const srcMatch = /src="([^"]+)"/.exec(trimmed);
      const altMatch = /alt="([^"]*)"/.exec(trimmed);
      const src = srcMatch?.[1] ? sanitizeUrl(srcMatch[1]) : null;
      if (src) {
        blocks.push(
          <div key={key++} className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={altMatch?.[1] ?? 'Avatar'} className="h-24 w-24 rounded-full border border-border object-cover" />
          </div>,
        );
      }
      i++;
      continue;
    }

    if (/^#{1,3}\s+/.test(trimmed)) {
      const level = trimmed.startsWith('### ') ? 3 : trimmed.startsWith('## ') ? 2 : 1;
      const content = trimmed.replace(/^#{1,3}\s+/, '');
      if (level === 1) {
        blocks.push(<h1 key={key++} className="border-b border-border pb-2 text-2xl font-bold">{renderInline(content)}</h1>);
      } else if (level === 2) {
        blocks.push(<h2 key={key++} className="border-b border-border pb-1.5 text-lg font-semibold">{renderInline(content)}</h2>);
      } else {
        blocks.push(<h3 key={key++} className="text-base font-semibold">{renderInline(content)}</h3>);
      }
      i++;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote key={key++} className="border-l-4 border-primary/40 pl-3 text-sm italic text-muted-foreground">
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      );
      i++;
      continue;
    }

    if (trimmed === '---') {
      blocks.push(<hr key={key++} className="border-border" />);
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && (lines[i + 1]?.trim().startsWith('| ---') || lines[i + 1]?.trim().startsWith('|---'))) {
      const headers = trimmed.split('|').slice(1, -1).map((cell) => cell.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i]?.trim().startsWith('|')) {
        rows.push(lines[i]!.trim().split('|').slice(1, -1).map((cell) => cell.trim()));
        i++;
      }
      blocks.push(
        <div key={key++} className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3 py-2 font-semibold">{renderInline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-border">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-muted-foreground">{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: string[] = [];
      while (i < lines.length && (lines[i]?.trim().startsWith('- ') || lines[i]?.trim().startsWith('* '))) {
        items.push(lines[i]!.trim().slice(2));
        i++;
      }
      blocks.push(
        <ul key={key++} className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    blocks.push(
      <p key={key++} className="text-sm leading-relaxed text-muted-foreground">
        {renderInline(trimmed)}
      </p>,
    );
    i++;
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 text-foreground">
      {blocks}
    </div>
  );
}
