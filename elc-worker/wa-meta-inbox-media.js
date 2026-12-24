import { metaGraph } from './wa-meta-test.js';

const FALLBACK_NAMES = {
  image: 'Фото', video: 'Видео', audio: 'Аудио',
  document: 'Документ', sticker: 'Стикер',
};
const EXTENSIONS = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
  'video/mp4': '.mp4', 'video/3gpp': '.3gp', 'audio/ogg': '.ogg',
  'audio/mpeg': '.mp3', 'audio/mp4': '.m4a', 'audio/aac': '.aac',
  'audio/amr': '.amr', 'application/pdf': '.pdf',
};
const MAX_MEDIA_BYTES = 100 * 1024 * 1024;

function cleanFilename(value) {
  return String(value || '').replace(/[\\/<>:"|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '_')
    .trim().slice(0, 120);
}

export function inboxMedia(message) {
  const kind = message.type;
  if (!Object.hasOwn(FALLBACK_NAMES, kind)) return null;
  const data = message[kind];
  if (typeof data?.id !== 'string' || !/^\d{1,32}$/.test(data.id)) return null;
  const type = String(data.mime_type || '').toLowerCase().split(';')[0].trim();
  const name = cleanFilename(data.filename) || FALLBACK_NAMES[kind] + (EXTENSIONS[type] || '');
  return { id: data.id, kind, name, caption: typeof data.caption === 'string' ? data.caption : '' };
}

export async function archiveInboxMedia(env, phoneId, media) {
  const key = `wa-meta-inbox/${phoneId}/${media.storage_id}`;
  if (await env.FILES.head(key)) return key;
  const token = env.WA_META_INBOX_ACCESS_TOKEN;
  const meta = await metaGraph(`${media.media_id}?phone_number_id=${phoneId}`, token);
  const url = new URL(meta.url);
  const size = Number(meta.file_size);
  if (url.origin !== 'https://lookaside.fbsbx.com' || url.username || url.password ||
      !Number.isSafeInteger(size) || size <= 0 || size > MAX_MEDIA_BYTES) throw Error('Invalid Meta media metadata');
  const file = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: 'error', signal: AbortSignal.timeout(30000),
  });
  if (!file.ok || !file.body) throw Error('Meta media unavailable');
  const { readable, writable } = new FixedLengthStream(size);
  await Promise.all([file.body.pipeTo(writable), env.FILES.put(key, readable)]);
  return key;
}

export function inboxMediaDownload(object, name, cors) {
  name = cleanFilename(name) || 'WhatsApp';
  const encoded = encodeURIComponent(name.toWellFormed()).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16));
  return new Response(object.body, { headers: {
    ...cors,
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': `attachment; filename="WhatsApp"; filename*=UTF-8''${encoded}`,
    'Content-Length': String(object.size),
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  } });
}
