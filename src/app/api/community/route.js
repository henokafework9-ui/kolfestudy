import { NextResponse } from 'next/server';
import {
  getCommunityMessages,
  addCommunityMessage,
  deleteCommunityMessage,
} from '@/lib/supabase';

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

    const rawReply = body.replyTo;
    const replyTo = rawReply && rawReply.id
      ? {
          id: String(rawReply.id),
          name: String(rawReply.name || 'Student').trim().slice(0, 80),
          text: String(rawReply.text || '').trim().slice(0, 200),
          has_image: Boolean(rawReply.has_image ?? rawReply.hasImage),
        }
      : null;

    const message = await addCommunityMessage({
      name: String(body.name || 'Student').trim().slice(0, 80),
      email: String(body.email || '').trim().slice(0, 160),
      text,
      imageUrl,
      replyTo,
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error('Community insert error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send message' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const email = searchParams.get('email') || '';

    if (!id) {
      return NextResponse.json({ error: 'Message ID is required.' }, { status: 400 });
    }

    const result = await deleteCommunityMessage({ id, email });
    if (!result.deleted) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json({ success: true, id: result.id });
  } catch (error) {
    console.error('Community delete error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete message' }, { status: 500 });
  }
}
