import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/errors';
import { deleteDocument } from '@/lib/rag-engine';
import { hasValidSession, unauthorizedResponse } from '@/lib/session';

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasValidSession(request)) return unauthorizedResponse();

  try {
    const { id } = await params;
    await deleteDocument(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to delete that file');
  }
}
