import { NextRequest, NextResponse } from 'next/server';
import { chunkText } from '@/lib/chunk-text';
import { UserFacingError, errorResponse } from '@/lib/errors';
import { extractText } from '@/lib/extract-text';
import { findFileProblem, mimeTypeFor } from '@/lib/file-types';
import { embedTexts } from '@/lib/gemini';
import { storeDocument } from '@/lib/rag-engine';
import { hasValidSession, unauthorizedResponse } from '@/lib/session';

// The longest Vercel's free plan allows. Long documents may have to wait for Gemini's rate limit.
export const maxDuration = 300;

/** Stop reading and embedding after this long, which leaves a minute to save the result. */
const PROCESSING_MS = 240_000;

/** About as much as the free Gemini tier can embed within PROCESSING_MS. */
const MAX_CHUNKS = 400;

export async function POST(request: NextRequest) {
  if (!hasValidSession(request)) return unauthorizedResponse();
  const deadline = Date.now() + PROCESSING_MS;

  try {
    // 1. Check the file
    const formData = await request.formData().catch(() => null);
    const file = formData?.get('file');
    if (!(file instanceof File)) {
      throw new UserFacingError('No file was received. Choose a file and try again.');
    }
    const problem = findFileProblem(file);
    if (problem) throw new UserFacingError(problem);
    const mimeType = mimeTypeFor(file.name)!;

    // 2. Turn it into text, then into chunks
    const { text, warning } = await extractText(file, mimeType, deadline);
    const chunks = chunkText(text);
    if (chunks.length === 0) {
      throw new UserFacingError('No text was found in that file.', 422);
    }
    if (chunks.length > MAX_CHUNKS) {
      throw new UserFacingError(
        `That document is too long to add in one go: it has about ${text.length.toLocaleString('en')} characters, and the limit is about ${(MAX_CHUNKS * 1000).toLocaleString('en')}. Split it into smaller files.`,
        413,
      );
    }

    // 3. Embed everything before saving anything, so a failure leaves no half-finished file behind
    const embeddings = await embedTexts(chunks, 'RETRIEVAL_DOCUMENT', deadline);
    const fileId = await storeDocument({ name: file.name, size: file.size, type: mimeType }, chunks, embeddings);

    return NextResponse.json({ success: true, fileId, chunks: chunks.length, warning });
  } catch (error) {
    return errorResponse(error, 'Something went wrong while processing that file.');
  }
}
