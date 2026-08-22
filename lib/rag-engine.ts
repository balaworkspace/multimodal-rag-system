import { supabase } from './supabase';

/**
 * STEP 1: Chunking
 */
export function chunkText(text: string, maxChunkSize: number = 1000): string[] {
  const paragraphs = text.split(/\n\s*\n/);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    if (currentChunk.length + paragraph.length > maxChunkSize) {
      chunks.push(currentChunk.trim());
      currentChunk = '';
    }
    currentChunk += paragraph + '\n\n';
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * STEP 2: Embedding
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/gemini-embedding-001:embedContent?key=${process.env.GOOGLE_GENERATIVE_AI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/gemini-embedding-001',
        content: { parts: [{ text }], role: 'user' },
        taskType: 'RETRIEVAL_DOCUMENT',
      }),
    }
  );
  const result = await response.json();
  console.log('Google API response:', JSON.stringify(result, null, 2));
  return result.embedding.values;
}

/**
 * STEP 3: Processing and Storing
 */
export async function processAndStoreDocument(fileId: string, rawText: string) {
  try {
    console.log(`Processing document for file: ${fileId}`);

    const chunks = chunkText(rawText);
    console.log(`Split document into ${chunks.length} chunks.`);

    for (const chunk of chunks) {
      if (!chunk.trim()) continue;

      const embedding = await generateEmbedding(chunk);

      const { error } = await supabase
        .from('document_embeddings')
        .insert({
          file_id: fileId,
          content: chunk,
          embedding: embedding,
        });

      if (error) {
        console.error('Error inserting chunk into Supabase:', error);
        throw error;
      }
    }

    console.log('Successfully processed and stored all document chunks.');
    return { success: true, chunksProcessed: chunks.length };

  } catch (error) {
    console.error('Failed to process document:', error);
    return { success: false, error };
  }
}