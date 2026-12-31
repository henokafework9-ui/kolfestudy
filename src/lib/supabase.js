import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://iessywmmbgbwhzyrinkg.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_FW4QRajmhUxU4Lx1g5ypSg_SYnObLFe';

export const supabase = createClient(supabaseUrl, supabaseKey);

// Helper to format item fields for consistent frontend usage
function formatItem(item) {
  if (!item) return null;
  const rawCat = item.category || item.type || '';
  let category = 'school';
  if (rawCat.toLowerCase() === 'national' || rawCat.toLowerCase().includes('national')) {
    category = 'national';
  } else if (item.title && item.title.toLowerCase().includes('national')) {
    category = 'national';
  }

  return {
    ...item,
    id: item.id.toString(),
    fileUrl: item.file_url || item.fileUrl || '',
    category: category,
  };
}

// ---------------- EXAMS ----------------
export async function getExams() {
  const { data, error } = await supabase
    .from('exams')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase fetch exams error:', error);
    throw error;
  }
  return (data || []).map(formatItem);
}

export async function addExam({ title, subject, date, category = 'school', fileUrl }) {
  const payload = {
    title,
    subject,
    date,
    category,
    file_url: fileUrl || ''
  };

  let { data, error } = await supabase
    .from('exams')
    .insert([payload])
    .select();

  if (error && error.code === 'PGRST204') {
    // Category column not in Supabase schema yet; fallback to title tagging
    const fallbackTitle = (category === 'national' && !title.toLowerCase().includes('national'))
      ? `${title} [National Exam]`
      : title;
    const fallbackPayload = {
      title: fallbackTitle,
      date,
      file_url: fileUrl || ''
    };
    const res = await supabase.from('exams').insert([fallbackPayload]).select();
    data = res.data;
    error = res.error;
  }

  if (error) {
    console.error('Supabase add exam error:', error);
    throw error;
  }
  return formatItem(data[0]);
}

export async function updateExam(id, { title, subject, date, category = 'school', fileUrl }) {
  const payload = {
    title,
    subject,
    date,
    category,
    file_url: fileUrl || ''
  };

  let { data, error } = await supabase
    .from('exams')
    .update(payload)
    .eq('id', id)
    .select();

  if (error && error.code === 'PGRST204') {
    const fallbackTitle = (category === 'national' && !title.toLowerCase().includes('national'))
      ? `${title} [National Exam]`
      : title.replace(/\s*\[National Exam\]/i, '');
    const fallbackPayload = {
      title: fallbackTitle,
      subject,
      date,
      file_url: fileUrl || ''
    };
    const res = await supabase.from('exams').update(fallbackPayload).eq('id', id).select();
    data = res.data;
    error = res.error;
  }

  if (error) {
    console.error('Supabase update exam error:', error);
    throw error;
  }
  return formatItem(data[0]);
}

export async function deleteExam(id) {
  const { error } = await supabase
    .from('exams')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Supabase delete exam error:', error);
    throw error;
  }
  return true;
}

// ---------------- NEWS ----------------
export async function getNews() {
  const { data, error } = await supabase
    .from('news')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase fetch news error:', error);
    throw error;
  }
  return (data || []).map(formatItem);
}

export async function addNews({ title, date, excerpt, fileUrl }) {
  const payload = {
    title,
    date,
    excerpt,
    file_url: fileUrl || ''
  };

  const { data, error } = await supabase
    .from('news')
    .insert([payload])
    .select();

  if (error) {
    console.error('Supabase add news error:', error);
    throw error;
  }
  return formatItem(data[0]);
}

export async function updateNews(id, { title, date, excerpt, fileUrl }) {
  const payload = {
    title,
    date,
    excerpt,
    file_url: fileUrl || ''
  };

  const { data, error } = await supabase
    .from('news')
    .update(payload)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Supabase update news error:', error);
    throw error;
  }
  return formatItem(data[0]);
}

export async function deleteNews(id) {
  const { error } = await supabase
    .from('news')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Supabase delete news error:', error);
    throw error;
  }
  return true;
}

// ---------------- CHALLENGE ATTEMPTS ----------------
export async function saveChallengeAttempt(payload) {
  const { data, error } = await supabase
    .from('challenge_attempts')
    .insert([payload])
    .select();

  if (error) {
    console.error('Supabase save challenge attempt error:', error);
    throw error;
  }

  return data?.[0] || null;
}

// ---------------- PROFESSIONAL STUDENT ACCOUNT + SUBSCRIPTIONS ----------------
export async function createProfessionalStudentAccount({
  fullName,
  email,
  phone,
  passwordHash,
  schoolName,
  accountType = 'professional',
}) {
  const payload = {
    full_name: fullName,
    email,
    phone: phone || '',
    password_hash: passwordHash,
    school_name: schoolName || '',
    account_type: accountType,
    is_active: false,
  };

  const { data, error } = await supabase
    .from('student_accounts')
    .insert([payload])
    .select();

  if (error) {
    console.error('Supabase create professional student account error:', error);
    throw error;
  }

  return data?.[0] || null;
}

export async function getAllProfessionalAccounts() {
  const { data, error } = await supabase
    .from('student_accounts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase fetch all professional accounts error:', error);
    throw error;
  }

  return data || [];
}

export async function getAllProfessionalSubscriptions() {
  const { data, error } = await supabase
    .from('student_subscriptions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase fetch all professional subscriptions error:', error);
    throw error;
  }

  return data || [];
}

export async function getProfessionalStudentByEmail(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;

  const { data, error } = await supabase
    .from('student_accounts')
    .select('*')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    console.error('Supabase fetch student by email error:', error);
    throw error;
  }

  return data || null;
}

export async function getLatestProfessionalSubscription(studentEmail) {
  const normalizedEmail = String(studentEmail || '').trim().toLowerCase();
  if (!normalizedEmail) return null;

  const { data, error } = await supabase
    .from('student_subscriptions')
    .select('*')
    .eq('student_email', normalizedEmail)
    .order('paid_at', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Supabase fetch latest subscription error:', error);
    throw error;
  }

  return data?.[0] || null;
}

export async function createMonthlySubscription({
  studentEmail,
  accountId,
  plan = 'Professional Monthly',
  amount = 30,
  currency = 'ETB',
  transactionNumber,
  paymentMethod = 'manual',
  status = 'pending',
  durationMonths = 1,
}) {
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setMonth(expiresAt.getMonth() + Number(durationMonths || 1));

  const payload = {
    student_email: studentEmail,
    account_id: accountId,
    plan,
    amount,
    currency,
    transaction_number: transactionNumber || '',
    payment_method: paymentMethod,
    status,
    paid_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
  };

  const { data, error } = await supabase
    .from('student_subscriptions')
    .insert([payload])
    .select();

  if (error) {
    console.error('Supabase create monthly subscription error:', error);
    throw error;
  }

  return data?.[0] || null;
}

export async function approveProfessionalStudent({ accountId, email }) {
  const now = new Date();

  const { data: account, error: accountError } = await supabase
    .from('student_accounts')
    .update({ is_active: true })
    .eq('id', accountId)
    .select();

  if (accountError) {
    console.error('Supabase approve professional account error:', accountError);
    throw accountError;
  }

  const { data: subscriptions, error: subscriptionError } = await supabase
    .from('student_subscriptions')
    .select('*')
    .eq('student_email', String(email || '').trim().toLowerCase())
    .order('paid_at', { ascending: false })
    .limit(1);

  if (subscriptionError) {
    console.error('Supabase fetch subscription for approval error:', subscriptionError);
    throw subscriptionError;
  }

  let subscription = null;
  if (subscriptions && subscriptions[0]) {
    const durationMonths = String(subscriptions[0].plan || '').toLowerCase().includes('year') ? 12 : 1;
    const expiresAt = new Date(now);
    expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

    const { data: updated, error: updateError } = await supabase
      .from('student_subscriptions')
      .update({
        status: 'approved',
        expires_at: expiresAt.toISOString(),
      })
      .eq('id', subscriptions[0].id)
      .select();

    if (updateError) {
      console.error('Supabase approve professional subscription error:', updateError);
      throw updateError;
    }

    subscription = updated?.[0] || subscriptions[0];
  }

  return {
    account: account?.[0] || null,
    subscription,
  };
}

export async function revokeProfessionalStudent(accountId) {
  const { data, error } = await supabase
    .from('student_accounts')
    .update({ is_active: false })
    .eq('id', accountId)
    .select();

  if (error) {
    console.error('Supabase revoke professional account error:', error);
    throw error;
  }

  const account = data?.[0] || null;

  // Also mark approved/paid subscriptions as revoked so both tables stay consistent.
  const { error: subByIdError } = await supabase
    .from('student_subscriptions')
    .update({ status: 'revoked' })
    .eq('account_id', accountId)
    .in('status', ['approved', 'paid']);

  if (subByIdError) {
    console.warn('Supabase revoke subscriptions by account_id warning:', subByIdError);
  }

  if (account?.email) {
    const { error: subByEmailError } = await supabase
      .from('student_subscriptions')
      .update({ status: 'revoked' })
      .eq('student_email', String(account.email).trim().toLowerCase())
      .in('status', ['approved', 'paid']);

    if (subByEmailError) {
      console.warn('Supabase revoke subscriptions by email warning:', subByEmailError);
    }
  }

  return account;
}

// ---------------- MESSAGES (student_messages table) ----------------
export async function getMessages() {
  let { data, error } = await supabase
    .from('student_messages')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Supabase student_messages fetch warning:', error.message);
    const fallback = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (!fallback.error) {
      data = fallback.data;
    } else {
      return [];
    }
  }

  // If student_messages returned an empty array, also check fallback 'messages' table
  if (!data || data.length === 0) {
    const fallback = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (!fallback.error && fallback.data && fallback.data.length > 0) {
      data = fallback.data;
    }
  }

  return (data || []).map((item) => ({
    ...item,
    id: item.id ? item.id.toString() : Date.now().toString(),
  }));
}

export async function addMessage({ name, email, subject, message, grade }) {
  const payload = {
    name,
    email,
    subject: subject || 'General Inquiry',
    message,
    grade: grade || 'N/A',
  };

  // 1. Try student_messages with .select()
  let { data, error } = await supabase
    .from('student_messages')
    .insert([payload])
    .select();

  // 2. If select fails (e.g. RLS policy blocks RETURNING * / select), try without .select()
  if (error) {
    console.warn('student_messages insert with select failed, trying without select:', error.message);

    const insertOnlyRes = await supabase
      .from('student_messages')
      .insert([payload]);

    if (!insertOnlyRes.error) {
      return {
        id: Date.now().toString(),
        ...payload,
        created_at: new Date().toISOString(),
      };
    }

    // 3. Try fallback table 'messages' with select
    const fallbackSelect = await supabase
      .from('messages')
      .insert([payload])
      .select();

    if (!fallbackSelect.error && fallbackSelect.data?.[0]) {
      return {
        ...fallbackSelect.data[0],
        id: fallbackSelect.data[0].id.toString(),
      };
    }

    // 4. Try fallback table 'messages' without select
    const fallbackInsertOnly = await supabase
      .from('messages')
      .insert([payload]);

    if (!fallbackInsertOnly.error) {
      return {
        id: Date.now().toString(),
        ...payload,
        created_at: new Date().toISOString(),
      };
    }

    // If RLS policy is still strictly blocking anon writes in Supabase online dashboard
    console.error('All Supabase message insert attempts failed:', error, insertOnlyRes.error);
    throw new Error(
      error.code === '42501' || insertOnlyRes.error?.code === '42501'
        ? 'Database RLS Policy Error: Please run the updated supabase_schema.sql script in your Supabase SQL Editor to grant message permissions.'
        : error.message || 'Failed to submit contact message'
    );
  }

  if (data && data.length > 0) {
    return {
      ...data[0],
      id: data[0].id.toString(),
    };
  }

  return {
    id: Date.now().toString(),
    ...payload,
    created_at: new Date().toISOString(),
  };
}

export async function deleteMessage(id) {
  let { error } = await supabase
    .from('student_messages')
    .delete()
    .eq('id', id);

  if (error) {
    const fallback = await supabase
      .from('messages')
      .delete()
      .eq('id', id);
    if (fallback.error) {
      console.error('Supabase delete message error:', error);
      throw error;
    }
  }
  return true;
}

// ---------------- COMMUNITY CHAT ----------------
const COMMUNITY_REPLY_PREFIX = '[[REPLY_META:';
const COMMUNITY_REPLY_SUFFIX = ']]\n';
const COMMUNITY_VOICE_PREFIX = '[[VOICE_META:';
const COMMUNITY_VOICE_SUFFIX = ']]';

function sanitizeWaveform(rawWaveform) {
  let list = rawWaveform;
  if (typeof rawWaveform === 'string') {
    try {
      list = JSON.parse(rawWaveform);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 48)
    .map((val) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return 0.12;
      return Math.round(Math.min(1, Math.max(0.06, n)) * 100) / 100;
    });
}

function sanitizeAudioDuration(rawDuration) {
  const n = Number(rawDuration);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(Math.min(900, n) * 10) / 10;
}

function sanitizeReplyMeta(replyTo) {
  if (!replyTo || !replyTo.id) return null;
  return {
    id: String(replyTo.id),
    name: String(replyTo.name || 'Student').trim().slice(0, 80) || 'Student',
    text: String(replyTo.text || '').trim().slice(0, 200),
    has_image: Boolean(replyTo.has_image ?? replyTo.hasImage),
    has_audio: Boolean(replyTo.has_audio ?? replyTo.hasAudio),
  };
}

function parseVoiceMarker(rawText) {
  let text = typeof rawText === 'string' ? rawText : '';
  let voice = null;
  if (text.startsWith(COMMUNITY_VOICE_PREFIX)) {
    const endIdx = text.indexOf(COMMUNITY_VOICE_SUFFIX);
    if (endIdx !== -1) {
      const rawMeta = text.slice(COMMUNITY_VOICE_PREFIX.length, endIdx);
      try {
        const parsed = JSON.parse(rawMeta);
        if (parsed && typeof parsed.url === 'string' && parsed.url.trim()) {
          voice = {
            audio_url: parsed.url.trim(),
            audio_duration: sanitizeAudioDuration(parsed.duration),
            audio_waveform: sanitizeWaveform(parsed.waveform),
          };
          text = text.slice(endIdx + COMMUNITY_VOICE_SUFFIX.length);
          if (text.startsWith('\n')) text = text.slice(1);
        }
      } catch {
        // Leave text untouched if marker is malformed
      }
    }
  }
  return { text, voice };
}

function formatCommunityMessage(item) {
  if (!item) return null;

  let text = typeof item.text === 'string' ? item.text : '';
  let replyTo = null;
  let audioUrl = typeof item.audio_url === 'string' ? item.audio_url.trim() : '';
  let audioDuration = sanitizeAudioDuration(item.audio_duration);
  let audioWaveform = sanitizeWaveform(item.audio_waveform);

  if (text.startsWith(COMMUNITY_REPLY_PREFIX)) {
    const endIdx = text.indexOf(COMMUNITY_REPLY_SUFFIX);
    if (endIdx !== -1) {
      const rawMeta = text.slice(COMMUNITY_REPLY_PREFIX.length, endIdx);
      try {
        const parsed = JSON.parse(rawMeta);
        replyTo = sanitizeReplyMeta(parsed);
        text = text.slice(endIdx + COMMUNITY_REPLY_SUFFIX.length);
      } catch {
        // Leave text untouched if marker is malformed
      }
    }
  }

  if (!audioUrl) {
    const parsedVoice = parseVoiceMarker(text);
    if (parsedVoice.voice) {
      audioUrl = parsedVoice.voice.audio_url;
      audioDuration = parsedVoice.voice.audio_duration;
      audioWaveform = parsedVoice.voice.audio_waveform;
      text = parsedVoice.text;
    }
  }

  if (item.reply_to_id != null && String(item.reply_to_id).trim() !== '') {
    replyTo = {
      id: String(item.reply_to_id),
      name: item.reply_to_name || 'Student',
      text: item.reply_to_text || '',
      has_image: Boolean(item.reply_to_image),
      has_audio: Boolean(item.reply_to_audio),
    };
  }

  return {
    ...item,
    id: item.id?.toString(),
    text,
    audio_url: audioUrl,
    audio_duration: audioDuration,
    audio_waveform: audioWaveform,
    reply_to: replyTo,
  };
}

export async function getCommunityMessages() {
  const { data, error } = await supabase
    .from('community_messages')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(300);

  if (error) throw error;
  return (data || []).map(formatCommunityMessage);
}

function isMissingColumnError(error, columnFragment) {
  if (!error) return false;
  const errMsg = String(error.message || '');
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    errMsg.includes(columnFragment)
  );
}

export async function addCommunityMessage({
  name,
  email,
  text,
  imageUrl,
  audioUrl = '',
  audioDuration = 0,
  audioWaveform = [],
  replyTo = null,
}) {
  const cleanText = text || '';
  const cleanAudioUrl = String(audioUrl || '').trim();
  const cleanDuration = sanitizeAudioDuration(audioDuration);
  const cleanWaveform = sanitizeWaveform(audioWaveform);
  const replyMeta = sanitizeReplyMeta(replyTo);

  const basePayload = {
    name,
    email,
    text: cleanText,
    image_url: imageUrl || '',
  };

  if (cleanAudioUrl) {
    basePayload.audio_url = cleanAudioUrl;
    basePayload.audio_duration = cleanDuration;
    basePayload.audio_waveform = cleanWaveform;
  }

  const attemptInsert = async (payload) => {
    const res = await supabase
      .from('community_messages')
      .insert([payload])
      .select()
      .single();
    return res;
  };

  if (replyMeta) {
    const numericReplyId = /^\d+$/.test(replyMeta.id) ? Number(replyMeta.id) : null;
    const withReplyColumns = {
      ...basePayload,
      reply_to_id: numericReplyId,
      reply_to_name: replyMeta.name,
      reply_to_text: replyMeta.text,
      reply_to_image: replyMeta.has_image,
      ...(replyMeta.has_audio ? { reply_to_audio: true } : {}),
    };

    let res = await attemptInsert(withReplyColumns);
    if (!res.error) return formatCommunityMessage(res.data);

    // Fallback if reply_to_audio column doesn't exist yet
    if (replyMeta.has_audio && isMissingColumnError(res.error, 'reply_to_audio')) {
      const withoutReplyAudio = { ...withReplyColumns };
      delete withoutReplyAudio.reply_to_audio;
      if (!withoutReplyAudio.reply_to_text) {
        withoutReplyAudio.reply_to_text = 'Voice message';
      }
      res = await attemptInsert(withoutReplyAudio);
      if (!res.error) {
        const formatted = formatCommunityMessage(res.data);
        return {
          ...formatted,
          reply_to: formatted.reply_to ? { ...formatted.reply_to, has_audio: true } : null,
        };
      }
    }

    // Fallback if audio columns don't exist yet
    if (cleanAudioUrl && isMissingColumnError(res.error, 'audio_')) {
      const voiceMetaJson = JSON.stringify({
        url: cleanAudioUrl,
        duration: cleanDuration,
        waveform: cleanWaveform,
      });
      const encodedPayload = {
        ...withReplyColumns,
        text: cleanText
          ? `${COMMUNITY_VOICE_PREFIX}${voiceMetaJson}${COMMUNITY_VOICE_SUFFIX}\n${cleanText}`
          : `${COMMUNITY_VOICE_PREFIX}${voiceMetaJson}${COMMUNITY_VOICE_SUFFIX}`,
      };
      delete encodedPayload.audio_url;
      delete encodedPayload.audio_duration;
      delete encodedPayload.audio_waveform;
      delete encodedPayload.reply_to_audio;
      if (replyMeta.has_audio && !encodedPayload.reply_to_text) {
        encodedPayload.reply_to_text = 'Voice message';
      }
      res = await attemptInsert(encodedPayload);
      if (!res.error) return formatCommunityMessage(res.data);
    }

    if (isMissingColumnError(res.error, 'reply_to_')) {
      throw new Error(
        'Replies require the new database columns. Please run the updated supabase_schema.sql migration in your Supabase SQL Editor.'
      );
    }

    throw res.error;
  }

  let res = await attemptInsert(basePayload);
  if (!res.error) return formatCommunityMessage(res.data);

  // Fallback if audio columns haven't been added to Supabase yet
  if (cleanAudioUrl && isMissingColumnError(res.error, 'audio_')) {
    const voiceMetaJson = JSON.stringify({
      url: cleanAudioUrl,
      duration: cleanDuration,
      waveform: cleanWaveform,
    });
    const encodedPayload = {
      name,
      email,
      text: cleanText
        ? `${COMMUNITY_VOICE_PREFIX}${voiceMetaJson}${COMMUNITY_VOICE_SUFFIX}\n${cleanText}`
        : `${COMMUNITY_VOICE_PREFIX}${voiceMetaJson}${COMMUNITY_VOICE_SUFFIX}`,
      image_url: imageUrl || '',
    };
    res = await attemptInsert(encodedPayload);
    if (!res.error) return formatCommunityMessage(res.data);
  }

  throw res.error;
}

export async function deleteCommunityMessage({ id, email }) {
  const messageId = String(id || '').trim();
  const requesterEmail = String(email || '').trim().toLowerCase();

  if (!messageId) {
    return { deleted: false, status: 400, error: 'Message ID is required.' };
  }

  const { data: existing, error: fetchError } = await supabase
    .from('community_messages')
    .select('id, email')
    .eq('id', messageId)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) {
    return { deleted: false, status: 404, error: 'Message not found.' };
  }

  const ownerEmail = String(existing.email || '').trim().toLowerCase();
  if (!ownerEmail || !requesterEmail || ownerEmail !== requesterEmail) {
    return { deleted: false, status: 403, error: 'You can only delete your own messages.' };
  }

  const { data: deletedRows, error: deleteError } = await supabase
    .from('community_messages')
    .delete()
    .eq('id', messageId)
    .select('id');

  if (deleteError) throw deleteError;
  if (!deletedRows || deletedRows.length === 0) {
    return {
      deleted: false,
      status: 403,
      error: 'Unable to delete this message. Please check database delete permissions.',
    };
  }

  return { deleted: true, id: messageId };
}
