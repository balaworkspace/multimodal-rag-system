import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/errors';
import { CHAT_MODEL, embedTexts, explainGeminiError, genAI } from '@/lib/gemini';
import { hasValidSession, unauthorizedResponse } from '@/lib/session';
import { supabase } from '@/lib/supabase';

/** How long to wait out a rate limit before telling the person to try again. */
const RATE_LIMIT_WAIT_MS = 20_000;

export async function POST(request: NextRequest) {
  if (!hasValidSession(request)) return unauthorizedResponse();

  try {
    // 1. Get the user's question from the frontend
    const body = await request.json();
    const userMessage = body.message;

    if (typeof userMessage !== 'string' || !userMessage.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // 2. Embed the question
    const [queryEmbedding] = await embedTexts([userMessage], 'RETRIEVAL_QUERY', Date.now() + RATE_LIMIT_WAIT_MS);

    // 3. RETRIEVAL: Search Supabase for the most relevant document chunks
    const { data: matchedDocuments, error: matchError } = await supabase.rpc('match_documents', {
      query_embedding: queryEmbedding,
      match_threshold: 0.3, // Lowered from 0.7 to handle 3,072-dimension spacing properly
      match_count: 5,       // Get the top 5 most relevant chunks
    });
    if (matchError) {
      console.error('Supabase match error:', matchError);
      throw matchError;
    }

    // 4. Build the Context String
    let contextText = '';
    if (matchedDocuments && matchedDocuments.length > 0) {
      // Combine all retrieved chunks into one big string separated by dashed lines
      contextText = matchedDocuments.map((doc: { content: string }) => doc.content).join('\n\n---\n\n');
    } else {
      contextText = "No relevant context found in the uploaded documents.";
    }

    // 5. GENERATION: Construct the prompt for Gemini
    const systemPrompt = `You are a helpful, intelligent AI assistant. Answer the user's question based ONLY on the provided context below. 
If the answer cannot be found in the context, do not make one up. Instead, politely say "I don't have enough information to answer that based on the uploaded documents."

Context Documents:
${contextText}`;

    // Combine the system prompt with the user's actual question
    const finalPrompt = `${systemPrompt}\n\nUser Question: ${userMessage}`;

    // 6. Send to Gemini and create a Streaming Response
    const model = genAI.getGenerativeModel({ model: CHAT_MODEL });
    const result = await model.generateContentStream(finalPrompt);

    // Convert Gemini's stream into a standard Web ReadableStream so the frontend can display it in real-time
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        for await (const chunk of result.stream) {
          controller.enqueue(encoder.encode(chunk.text()));
        }
        controller.close();
      }
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });

  } catch (error) {
    return errorResponse(explainGeminiError(error), 'Failed to process chat request');
  }
}
