import {
  FinishReason,
  GoogleGenerativeAI,
  GoogleGenerativeAIFetchError,
  GoogleGenerativeAIResponseError,
} from '@google/generative-ai';
import { UserFacingError } from './errors';

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY!;
if (!apiKey) {
  throw new Error('Missing GOOGLE_GENERATIVE_AI_API_KEY');
}

/** Answers questions, and reads images and scanned PDFs. */
export const CHAT_MODEL = 'gemini-3.5-flash-lite';
export const genAI = new GoogleGenerativeAI(apiKey);

// Changing this model means re-uploading every document: embeddings from different models don't mix.
const EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_URL = `https://generativelanguage.googleapis.com/v1/models/${EMBEDDING_MODEL}:batchEmbedContents`;

// Gemini refuses a batch that is larger than the free tier's whole per-minute allowance
// (30,000 tokens), so keep each batch well below it.
const EMBEDDING_BATCH_SIZE = 20;
const MAX_SERVER_ERROR_RETRIES = 3;

type GeminiErrorDetail = { retryDelay?: string; violations?: { quotaId?: string }[] };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Turns texts into vectors, waiting out rate limits until `deadline` (in milliseconds since 1970). */
export async function embedTexts(
  texts: string[],
  taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY',
  deadline: number,
): Promise<number[][]> {
  const embeddings: number[][] = [];
  for (let start = 0; start < texts.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(start, start + EMBEDDING_BATCH_SIZE);
    embeddings.push(...(await embedBatch(batch, taskType, deadline)));
  }
  return embeddings;
}

async function embedBatch(texts: string[], taskType: string, deadline: number): Promise<number[][]> {
  const body = JSON.stringify({
    requests: texts.map((text) => ({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text }] },
      taskType,
    })),
  });

  for (let serverErrors = 0; ; ) {
    const response = await fetch(EMBEDDING_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body,
      signal: AbortSignal.timeout(30_000),
    });
    const result = await response.json().catch(() => null);

    if (response.ok) {
      return result.embeddings.map((embedding: { values: number[] }) => embedding.values);
    }

    let waitMs: number;
    if (response.status === 429) {
      const quota = readQuotaError(result?.error?.details);
      if (quota.isDaily || Date.now() + quota.retryMs > deadline) throw quota.error;
      waitMs = quota.retryMs;
    } else if (response.status >= 500 && serverErrors < MAX_SERVER_ERROR_RETRIES) {
      waitMs = 1000 * 2 ** serverErrors++;
    } else {
      throw new Error(`Gemini embedding request failed (${response.status}): ${result?.error?.message}`);
    }
    await sleep(waitMs);
  }
}

/** Has Gemini turn an image or scanned document into text. */
export async function readFileWithGemini(
  bytes: Uint8Array,
  mimeType: string,
  prompt: string,
  deadline: number,
): Promise<string> {
  const model = genAI.getGenerativeModel(
    { model: CHAT_MODEL, generationConfig: { temperature: 0 } },
    { timeout: Math.max(1, deadline - Date.now()) },
  );

  try {
    const { response } = await model.generateContent([
      { inlineData: { mimeType, data: Buffer.from(bytes).toString('base64') } },
      prompt,
    ]);
    if (response.candidates?.[0]?.finishReason === FinishReason.MAX_TOKENS) {
      throw new UserFacingError('That file has too much text to read in one go. Split it into smaller files.', 413);
    }
    return response.text();
  } catch (error) {
    if (error instanceof GoogleGenerativeAIFetchError && error.status === 400) {
      throw new UserFacingError('That file could not be opened. It may be damaged.', 422);
    }
    throw explainGeminiError(error);
  }
}

/** Swaps errors people can act on for readable ones. Anything else comes back unchanged. */
export function explainGeminiError(error: unknown): unknown {
  if (error instanceof GoogleGenerativeAIFetchError && error.status === 429) {
    return readQuotaError(error.errorDetails as GeminiErrorDetail[] | undefined).error;
  }
  if (error instanceof GoogleGenerativeAIResponseError) {
    return new UserFacingError('Gemini declined to process that content.', 422);
  }
  return error;
}

function readQuotaError(details: GeminiErrorDetail[] = []) {
  const isDaily = details.some((detail) => detail.violations?.some(({ quotaId }) => quotaId?.includes('PerDay')));
  const retryDelay = details.find((detail) => detail.retryDelay)?.retryDelay; // for example "9s"

  return {
    isDaily,
    retryMs: (retryDelay ? parseFloat(retryDelay) : 10) * 1000 + 500,
    error: new UserFacingError(
      isDaily
        ? "Today's Gemini limit has been used up. Try again tomorrow, or turn on billing for your API key."
        : "Gemini's rate limit was reached. Wait a minute and try again, or use a smaller file.",
      429,
    ),
  };
}
