import { NextResponse } from 'next/server';
import { searchImages } from '@/lib/unsplash';

export async function POST(request: Request) {
  try {
    const { query, count = 30 } = await request.json();

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const images = await searchImages(query, count);
    
    return NextResponse.json({ images });
  } catch (error: any) {
    console.error('Error searching images:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
