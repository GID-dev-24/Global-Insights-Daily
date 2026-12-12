import type { ContentBlock } from '@/types/editorial';

const WORDS_PER_MINUTE = 210;

export function countContentWords(blocks: ContentBlock[]): number {
  let words = 0;
  for (const block of blocks) {
    if (block.type === 'paragraph' || block.type === 'heading') {
      words += block.text.trim().split(/\s+/).filter(Boolean).length;
    } else if (block.type === 'quote') {
      words += block.text.trim().split(/\s+/).filter(Boolean).length;
      if (block.attribution) {
        words += block.attribution.trim().split(/\s+/).filter(Boolean).length;
      }
    } else if (block.type === 'list') {
      for (const item of block.items) {
        words += item.trim().split(/\s+/).filter(Boolean).length;
      }
    }
  }
  return words;
}

export function calculateReadingTime(blocks: ContentBlock[]): number {
  const words = countContentWords(blocks);
  return Math.max(2, Math.ceil(words / WORDS_PER_MINUTE));
}

export function extractHeadings(
  blocks: ContentBlock[],
): Array<{ id: string; level: 2 | 3; text: string }> {
  return blocks
    .filter(
      (b): b is Extract<ContentBlock, { type: 'heading' }> & { level: 2 | 3 } =>
        b.type === 'heading' && (b.level === 2 || b.level === 3),
    )
    .map(({ id, level, text }) => ({ id, level, text }));
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const fullWeekdayDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatEditorialDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return dateFormatter.format(date);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return shortDateFormatter.format(date);
}

const localWeekdayDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

export function formatMastheadDate(date: Date = new Date()): string {
  return fullWeekdayDateFormatter.format(date);
}

export function formatLocalMastheadDate(date: Date = new Date()): string {
  return localWeekdayDateFormatter.format(date);
}

export function formatIsoCalendarDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
