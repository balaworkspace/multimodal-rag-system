// Shared by the upload form and the upload route, so both apply the same rules.

/** Vercel rejects request bodies over 4.5 MB, so stay a little under that. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

const MIME_TYPES = new Map([
  ['txt', 'text/plain'],
  ['md', 'text/markdown'],
  ['pdf', 'application/pdf'],
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'],
]);

/** For the `accept` attribute of a file input. */
export const ACCEPTED_FILES = [...MIME_TYPES.keys()].map((extension) => `.${extension}`).join(',');

export function fileExtension(fileName: string): string {
  return fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '';
}

/** Browsers often leave the type of .md files blank, so go by the extension. */
export function mimeTypeFor(fileName: string): string | undefined {
  return MIME_TYPES.get(fileExtension(fileName));
}

/** Returns what is wrong with a file, or null if it can be uploaded. */
export function findFileProblem(file: { name: string; size: number }): string | null {
  if (!mimeTypeFor(file.name)) {
    return 'That file type is not supported. Use a PDF, an image (PNG, JPG or WebP), or a .txt or .md file.';
  }
  if (file.size === 0) return 'That file is empty.';
  if (file.size > MAX_FILE_BYTES) return 'That file is too big. The limit is 4 MB.';
  return null;
}
