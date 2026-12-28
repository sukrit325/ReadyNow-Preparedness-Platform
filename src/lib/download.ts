export interface ExportEnvelope<T> {
  app: 'ReadyNow';
  schemaVersion: 1;
  exportType: string;
  exportedAt: string;
  language: string;
  data: T;
  [key: string]: unknown;
}

export function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (raw === null || raw === '') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeReadLocalStorageJson<T>(key: string, fallback: T): T {
  try {
    return safeParseJson(localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

export function readAllReadyNowStorage(): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  try {
    const keys = Object.keys(localStorage)
      .filter((key) => key.startsWith('readynow'))
      .sort();
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      try {
        result[key] = JSON.parse(raw);
      } catch {
        // Plain-string keys such as readynow-language or readynow-last-local-sync are kept as strings.
        result[key] = raw;
      }
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
  return result;
}

export function createExportEnvelope<T>(
  exportType: string,
  language: string,
  data: T,
  meta?: Record<string, unknown>,
): ExportEnvelope<T> {
  return {
    app: 'ReadyNow',
    schemaVersion: 1,
    exportType,
    exportedAt: new Date().toISOString(),
    language,
    ...meta,
    data,
  };
}

export function formatExportJson(payload: unknown): string {
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function sanitizeFilename(filename: string): string {
  const cleaned = filename.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'readynow-export.pdf';
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = sanitizeFilename(filename);
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Delay revocation so Safari/WebKit and Firefox finish reading the blob URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType = 'application/json;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(filename, blob);
}
