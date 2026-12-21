import { site } from '../site.config';

/**
 * Dates in frontmatter ("2026-12-16") parse as midnight UTC. Format them in
 * UTC too, or readers west of Greenwich see the previous day.
 */
export function formatDate(date: Date, style: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat(site.locale, {
    year: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** YYYY-MM-DD for <time datetime>. */
export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Join names the way a byline reads: "A", "A and B", "A, B and C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Strip Markdown/MDX down to plain prose paragraphs. */
function paragraphs(body: string): string[] {
  return body
    .replace(/^---[\s\S]*?---/, '')
    .replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(
      (block) =>
        block &&
        !/^(import|export)\s/.test(block) &&
        !/^[<#>|-]|^\*\s|^\d+\.\s|^!\[|^\[[^\]]+\]:/.test(block),
    )
    .map((block) =>
      block
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[\^[^\]]+\]/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
        .replace(/[*_`]/g, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}

/** First paragraph, cut at a word boundary to about `max` characters. */
export function excerpt(body: string | undefined, max = 155): string | undefined {
  if (!body) return undefined;
  const first = paragraphs(body)[0];
  if (!first) return undefined;
  if (first.length <= max) return first;
  const cut = first.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '')}…`;
}

/** Reading time from the raw body, at a steady 230 words a minute. */
export function readingMinutes(body: string | undefined): number {
  if (!body) return 1;
  const words = paragraphs(body.replace(/^\s*[-*]\s+|^\s*\d+\.\s+/gm, ''))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 230));
}
