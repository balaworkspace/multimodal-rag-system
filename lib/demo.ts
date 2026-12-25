import { UserFacingError } from './errors';
import { supabase } from './supabase';

/**
 * The demo lets anyone sign in without a password. It is read-only, and it only ever sees files
 * whose names start with this prefix. With no such file, the demo is switched off.
 */
export const DEMO_FILE_PREFIX = 'public-demo-';

export const MAX_DEMO_QUESTION_LENGTH = 300;
export const MAX_DEMO_ANSWER_TOKENS = 600;

const MATCH_THRESHOLD = 0.3;
const MATCH_COUNT = 5;

export async function listDemoFiles() {
  const { data, error } = await supabase
    .from('files')
    .select('id, file_name, file_size, created_at')
    .like('file_name', `${DEMO_FILE_PREFIX}%`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

/** False if the check fails, so a database problem never blocks the normal login page. */
export async function isDemoAvailable(): Promise<boolean> {
  try {
    return (await listDemoFiles()).length > 0;
  } catch (error) {
    console.error('Could not check for demo files:', error);
    return false;
  }
}

/** Like the match_documents database function, but it never reads a chunk of a private file. */
export async function matchDemoChunks(queryEmbedding: number[]): Promise<{ content: string }[]> {
  const files = await listDemoFiles();
  if (files.length === 0) throw new UserFacingError('The demo is switched off right now.', 403);

  const { data, error } = await supabase
    .from('document_embeddings')
    .select('content, embedding')
    .in('file_id', files.map((file) => file.id))
    .limit(200);
  if (error) throw error;

  return data
    .map(({ content, embedding }) => ({
      content: content as string,
      // Supabase returns vectors as text, for example "[0.1,0.2]"
      similarity: cosineSimilarity(queryEmbedding, typeof embedding === 'string' ? JSON.parse(embedding) : embedding),
    }))
    .filter((chunk) => chunk.similarity > MATCH_THRESHOLD)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, MATCH_COUNT);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let lengthA = 0;
  let lengthB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lengthA += a[i] ** 2;
    lengthB += b[i] ** 2;
  }
  return dot / Math.sqrt(lengthA * lengthB);
}

// Counted in memory, so each server instance has its own count and a restart clears it. That is
// enough to stop one visitor from using up the Gemini quota by accident, but not a determined one.
const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_VISITOR = 15;
const MAX_IN_TOTAL = 60;
let recentQuestions: { visitor: string; time: number }[] = [];

/** Throws if this visitor, or all visitors together, asked too many questions in the last hour. */
export function countDemoQuestion(visitor: string): void {
  const now = Date.now();
  recentQuestions = recentQuestions.filter((question) => now - question.time < HOUR_MS);

  const fromVisitor = recentQuestions.filter((question) => question.visitor === visitor).length;
  if (fromVisitor >= MAX_PER_VISITOR || recentQuestions.length >= MAX_IN_TOTAL) {
    throw new UserFacingError('The demo has reached its question limit for now. Please try again in an hour.', 429);
  }
  recentQuestions.push({ visitor, time: now });
}
