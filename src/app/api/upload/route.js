import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const STORAGE_BUCKET = 'uploads';
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/flac',
]);
const ALLOWED_MIME_TYPES = [...ALLOWED_TYPES];

const EXT_MIME_FALLBACK = {
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  flac: 'audio/flac',
};

function normalizeMimeType(rawType, filename = '') {
  const baseType = String(rawType || '').split(';')[0].trim().toLowerCase();
  if (baseType === 'video/webm' && /\.webm$/i.test(filename) && /voice|audio/i.test(filename)) {
    return 'audio/webm';
  }
  if (baseType === 'audio/mp3') return 'audio/mpeg';
  if (baseType === 'audio/x-m4a' || baseType === 'audio/m4a') return 'audio/mp4';
  if (baseType === 'audio/x-wav') return 'audio/wav';
  if (baseType && ALLOWED_TYPES.has(baseType)) return baseType;
  const ext = String(filename || '').split('.').pop()?.toLowerCase() || '';
  return EXT_MIME_FALLBACK[ext] || baseType;
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const mimeType = normalizeMimeType(file.type, file.name);
    if (!ALLOWED_TYPES.has(mimeType)) {
      return NextResponse.json({ error: 'Unsupported file type.' }, { status: 415 });
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File must be smaller than 4 MB.' }, { status: 413 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      console.error('Upload requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
      return NextResponse.json({ error: 'File storage is not configured on the server.' }, { status: 503 });
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120) || 'upload';
    const storagePath = `${Date.now()}-${randomUUID()}-${safeName}`;

    const storage = supabase.storage.from(STORAGE_BUCKET);
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    let { error } = await storage.upload(storagePath, fileBuffer, {
      contentType: mimeType,
      upsert: false,
    });

    if (error?.code === 'NoSuchBucket' || error?.statusCode === '404') {
      const { error: createError } = await supabase.storage.createBucket(STORAGE_BUCKET, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
      });

      if (createError) {
        console.error('Could not create Supabase Storage bucket:', createError);
      }

      // Another upload may have created the bucket concurrently; retry in either case.
      ({ error } = await storage.upload(storagePath, fileBuffer, {
        contentType: mimeType,
        upsert: false,
      }));
    } else if (
      error &&
      /mime|content.?type|not supported|invalid/i.test(`${error.message || ''} ${error.code || ''}`)
    ) {
      const { error: updateError } = await supabase.storage.updateBucket(STORAGE_BUCKET, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
      });

      if (updateError) {
        console.error('Could not update Supabase Storage bucket MIME types:', updateError);
      } else {
        ({ error } = await storage.upload(storagePath, fileBuffer, {
          contentType: mimeType,
          upsert: false,
        }));
      }
    }

    if (error) {
      console.error('Supabase Storage upload error:', error);
      const bucketMissing = error.code === 'NoSuchBucket' || error.statusCode === '404';
      return NextResponse.json({
        error: bucketMissing
          ? 'The uploads bucket is missing and could not be created. Check that the server storage key has Supabase Storage permissions.'
          : 'Could not save the file. Check the uploads storage bucket settings.',
      }, { status: 500 });
    }

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
    return NextResponse.json({ fileUrl: data.publicUrl, mimeType }, { status: 201 });
  } catch (error) {
    console.error('File Upload Error:', error);
    return NextResponse.json({ error: 'File upload failed' }, { status: 500 });
  }
}
