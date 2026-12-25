// Guarda una captura en Vercel Blob y devuelve su URL pública.
import { put } from '@vercel/blob';
import { requireEditor, sendError, HttpError } from './_auth.js';

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ code: 'method' });
  try {
    await requireEditor(req);
    const { type, data } = req.body || {};
    if (!EXT[type] || typeof data !== 'string') throw new HttpError(400, 'bad_image');
    const buf = Buffer.from(data, 'base64');
    if (!buf.length || buf.length > 3.5 * 1024 * 1024) throw new HttpError(413, 'too_big');
    const name = `shots/${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 10)}.${EXT[type]}`;
    const blob = await put(name, buf, { access: 'public', contentType: type });
    res.status(200).json({ url: blob.url });
  } catch (e) {
    sendError(res, e);
  }
}
