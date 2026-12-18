import type { Locale } from '../i18n/dictionary';

export interface ChangeDisplay {
  readonly direction: 'up' | 'down' | 'none';
  readonly symbol: '▲' | '▼' | '';
  readonly formatted: string;
}

/**
 * Formats a percentage change without misleading 0.00% values (DATA-04).
 * Returns em-dash when null, undefined, NaN, or zero.
 */
export function formatChangePercent(value: number | null | undefined, locale: Locale): ChangeDisplay {
  if (value == null || !Number.isFinite(value) || Math.abs(value) < 0.0005) {
    return { direction: 'none', symbol: '', formatted: '—' };
  }
  const bcp47 = locale === 'tr' ? 'tr-TR' : 'en-US';
  const absFormatted = new Intl.NumberFormat(bcp47, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(value));
  const isUp = value > 0;
  return {
    direction: isUp ? 'up' : 'down',
    symbol: isUp ? '▲' : '▼',
    formatted: `${isUp ? '+' : '-'}${absFormatted}%`
  };
}

/**
 * Formats HH:MM time in the user's locale for stale-data warning banners.
 */
export function formatTimeHHMM(timestampMs: number | null | undefined, locale: Locale): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return '';
  const bcp47 = locale === 'tr' ? 'tr-TR' : 'en-US';
  return new Intl.DateTimeFormat(bcp47, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(new Date(timestampMs));
}

/**
 * Computes a relative time label ONLY from a valid real timestamp (ISO-8601 or epoch ms).
 * Returns null if the input is absent, non-parseable, or a hardcoded static string like "2h ago".
 */
export function formatRelativeTimestamp(
  raw: string | number | null | undefined,
  locale: Locale,
  nowMs: number = Date.now()
): string | null {
  if (raw == null) return null;
  let ms: number;
  if (typeof raw === 'number') {
    ms = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    // Reject non-ISO static phrases like "2h ago"
    if (!trimmed || !/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return null;
    ms = Date.parse(trimmed);
  } else {
    return null;
  }

  if (!Number.isFinite(ms)) return null;
  const diffSec = Math.floor((nowMs - ms) / 1000);
  if (diffSec < 0) return null;

  const bcp47 = locale === 'tr' ? 'tr-TR' : 'en-US';
  const rtf = new Intl.RelativeTimeFormat(bcp47, { numeric: 'auto', style: 'short' });

  if (diffSec < 60) return rtf.format(-diffSec, 'second');
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return rtf.format(-diffMin, 'minute');
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return rtf.format(-diffHr, 'hour');
  const diffDay = Math.floor(diffHr / 24);
  return rtf.format(-diffDay, 'day');
}

/**
 * Checks whether an ISO date string (YYYY-MM-DD) is in the past (before today UTC).
 */
export function isPastDate(isoDate: string | null | undefined, nowMs: number = Date.now()): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return false;
  const endOfDayUtc = Date.parse(`${isoDate.trim()}T23:59:59Z`);
  return Number.isFinite(endOfDayUtc) && endOfDayUtc < nowMs;
}
