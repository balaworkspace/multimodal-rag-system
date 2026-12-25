import { extractText as extractPdfText, getDocumentProxy } from 'unpdf';
import { UserFacingError } from './errors';
import { readFileWithGemini } from './gemini';

const IMAGE_PROMPT = `Turn this image into text so that questions about it can be answered later without seeing it.
First copy out all readable text exactly as written, including any tables.
Then describe what the image shows, including the values in any charts or diagrams.
Reply with that content only.`;

const SCAN_PROMPT = `Copy out all the text in this document exactly as written, page by page, keeping its headings, lists and tables.
Where a page has a chart, diagram or picture, describe it briefly.
Reply with the document's content only.`;

/** A page with fewer characters than this is probably a scan or a picture. */
const MIN_CHARACTERS_PER_PAGE = 50;

export type ExtractedText = {
  text: string;
  /** Something the person should know about what was left out. */
  warning?: string;
};

export async function extractText(file: File, mimeType: string, deadline: number): Promise<ExtractedText> {
  if (mimeType.startsWith('text/')) {
    return { text: cleanText(await file.text()) };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (mimeType === 'application/pdf') {
    return extractPdf(bytes, deadline);
  }

  const description = await readFileWithGemini(bytes, mimeType, IMAGE_PROMPT, deadline);
  return { text: cleanText(`Image: ${file.name}\n\n${description}`) };
}

async function extractPdf(bytes: Uint8Array, deadline: number): Promise<ExtractedText> {
  const pages = await readPdfPages(bytes);
  const pagesWithoutText = pages.filter((page) => page.trim().length < MIN_CHARACTERS_PER_PAGE).length;

  if (pagesWithoutText > pages.length / 2) {
    return { text: cleanText(await readFileWithGemini(bytes, 'application/pdf', SCAN_PROMPT, deadline)) };
  }

  return {
    text: cleanText(pages.join('\n\n')),
    warning: pagesWithoutText
      ? `${pagesWithoutText} of ${pages.length} pages had little or no text, so any scans or pictures on them were skipped.`
      : undefined,
  };
}

async function readPdfPages(bytes: Uint8Array): Promise<string[]> {
  try {
    // PDF.js takes over the memory it is given, so hand it a copy.
    const pdf = await getDocumentProxy(bytes.slice());
    const { text } = await extractPdfText(pdf, { mergePages: false });
    return text;
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    if (name === 'PasswordException') {
      throw new UserFacingError('That PDF is password-protected. Remove the password and try again.', 422);
    }
    if (name === 'InvalidPDFException') {
      throw new UserFacingError('That PDF could not be opened. It may be damaged.', 422);
    }
    throw error;
  }
}

/** Removes characters that Postgres cannot store, and evens out line endings. */
function cleanText(text: string): string {
  return text.replaceAll('\u0000', '').toWellFormed().replace(/\r\n?/g, '\n');
}
