import { NextResponse } from 'next/server';
import { getCommunityMessages, addCommunityMessage } from '@/lib/supabase';

export async function GET() {
  try {
    return NextResponse.json(await getCommunityMessages());
  } catch (error) {
    console.error('Community fetch error:', error);
    return NextResponse.json({ error: error.message || 'Failed to load community chat' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const text = String(body.text || '').trim();
    const imageUrl = String(body.imageUrl || '').trim();

    if (!text && !imageUrl) {
      return NextResponse.json({ error: 'Write a message or attach an image.' }, { status: 400 });
    }

    const message = await addCommunityMessage({
      name: String(body.name || 'Student').trim().slice(0, 80),
      email: String(body.email || '').trim().slice(0, 160),
      text,
      imageUrl,
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error('Community insert error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send message' }, { status: 500 });
  }
}
