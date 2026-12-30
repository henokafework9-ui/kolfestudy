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
    const audioUrl = String(body.audioUrl || '').trim();
    const rawDuration = Number(body.audioDuration || 0);
    const audioDuration = Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.round(Math.min(900, rawDuration) * 10) / 10
      : 0;
    const audioWaveform = Array.isArray(body.audioWaveform)
      ? body.audioWaveform
          .slice(0, 48)
          .map((n) => {
            const val = Number(n);
            return Number.isFinite(val) ? Math.round(Math.min(1, Math.max(0.06, val)) * 100) / 100 : 0.12;
          })
      : [];

    if (!text && !imageUrl && !audioUrl) {
      return NextResponse.json({ error: 'Write a message, record a voice note, or attach an image.' }, { status: 400 });
    }

    if (audioUrl && !/^https?:\/\//i.test(audioUrl) && !audioUrl.startsWith('/')) {
      return NextResponse.json({ error: 'Invalid voice message URL.' }, { status: 400 });
    }

    const rawReply = body.replyTo;
    const replyTo = rawReply && rawReply.id
      ? {
          id: String(rawReply.id),
          name: String(rawReply.name || 'Student').trim().slice(0, 80),
          text: String(rawReply.text || '').trim().slice(0, 200),
          has_image: Boolean(rawReply.has_image ?? rawReply.hasImage),
          has_audio: Boolean(rawReply.has_audio ?? rawReply.hasAudio),
        }
      : null;

    const message = await addCommunityMessage({
      name: String(body.name || 'Student').trim().slice(0, 80),
      email: String(body.email || '').trim().slice(0, 160),
      text,
      imageUrl,
      audioUrl,
      audioDuration,
      audioWaveform,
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
