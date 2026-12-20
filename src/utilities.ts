import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';

import sanitize from 'sanitize-filename';

export const isContentTypeHtml = (contentType?: string) =>
  contentType?.toLowerCase().includes('html');

export const usefulDirName = () => {
  const date = new Date();
  const iso = date.toISOString();
  const withoutColons = iso.replaceAll(':', '_');
  const trimmed = withoutColons.split('.', 1)[0];
  return trimmed;
};

/** Rows to assume when stdout has no height to report. */
const FALLBACK_TERMINAL_ROWS = 24;

/**
 * How many of the pending URLs fit on screen, leaving room for the in-progress
 * ones and the "...And N more pending" line.
 *
 * `terminalRows` is `process.stdout.rows`, which is `undefined` whenever stdout
 * isn't a TTY — piped to a file, a CI log, a container started without one.
 * Feeding that straight into the arithmetic produces NaN, which slices away
 * every pending URL and reports the hidden count as NaN too.
 */
export const countPendingToDisplay = (
  terminalRows: number | undefined,
  currentCount: number,
  pendingCount: number,
) =>
  Math.min(
    Math.max((terminalRows ?? FALLBACK_TERMINAL_ROWS) - currentCount - 3, 1),
    pendingCount,
  );

type OutputFormat = 'json' | 'html' | 'csv';

const MAX_FILENAME_BYTES = 255;

const truncateToUtf8Bytes = (value: string, maxBytes: number) => {
  let byteLength = 0;
  let result = '';
  for (const char of value) {
    const charBytes = Buffer.byteLength(char);
    if (byteLength + charBytes > maxBytes) {
      break;
    }
    result += char;
    byteLength += charBytes;
  }
  return result;
};

export const makeFileNameFromUrl = (url: string, extension: OutputFormat) => {
  const newUrl = url.replaceAll('.', '_').replaceAll('/', '-');
  const sanitizedUrl = sanitize(newUrl);
  const fileName = `${sanitizedUrl}.${extension}`;
  if (Buffer.byteLength(fileName) <= MAX_FILENAME_BYTES) {
    return fileName;
  }
  const hash = createHash('sha256').update(url).digest('hex').slice(0, 8);
  const suffix = `-${hash}.${extension}`;
  const truncatedUrl = truncateToUtf8Bytes(
    sanitizedUrl,
    MAX_FILENAME_BYTES - Buffer.byteLength(suffix),
  );
  return `${truncatedUrl}${suffix}`;
};
