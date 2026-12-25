import { supabase } from './supabase';

// Each embedding is about 60 KB of JSON, so save a limited number of rows per request.
const ROWS_PER_INSERT = 20;

/** Saves a file and its embedded chunks. If any part fails, nothing is kept. */
export async function storeDocument(
  file: { name: string; size: number; type: string },
  chunks: string[],
  embeddings: number[][],
): Promise<string> {
  const { data: fileRecord, error } = await supabase
    .from('files')
    .insert({ file_name: file.name, file_size: file.size, content_type: file.type })
    .select()
    .single();
  if (error) throw error;

  try {
    const rows = chunks.map((content, index) => ({
      file_id: fileRecord.id,
      content,
      embedding: embeddings[index],
    }));
    for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
      const { error } = await supabase
        .from('document_embeddings')
        .insert(rows.slice(start, start + ROWS_PER_INSERT));
      if (error) throw error;
    }
  } catch (error) {
    await deleteDocument(fileRecord.id).catch((cleanupError) =>
      console.error('Could not clean up after a failed upload:', cleanupError),
    );
    throw error;
  }

  return fileRecord.id;
}

/** Deletes a file and everything the chat knows from it. */
export async function deleteDocument(fileId: string): Promise<void> {
  // Chunks go first, because an older database may not remove them along with the file.
  const { error: chunksError } = await supabase.from('document_embeddings').delete().eq('file_id', fileId);
  if (chunksError) throw chunksError;

  const { error: fileError } = await supabase.from('files').delete().eq('id', fileId);
  if (fileError) throw fileError;
}
