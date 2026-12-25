import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/errors';
import { deleteDocument } from '@/lib/rag-engine';
import { rejectUnlessOwner } from '@/lib/session';

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const rejection = rejectUnlessOwner(request);
  if (rejection) return rejection;

  try {
    const { id } = await params;
    await deleteDocument(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to delete that file');
  }
}
