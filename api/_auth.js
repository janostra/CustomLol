// Verifica que quien llama esté logueado con Firebase y tenga permiso de edición.
// Dueño: variable de entorno OWNER_EMAIL. Editores: documento config/access de Firestore.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export async function requireEditor(req) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new HttpError(500, 'no_project');
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) throw new HttpError(401, 'auth');

  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    }));
  } catch {
    throw new HttpError(401, 'auth');
  }
  const email = String(payload.email || '').toLowerCase();
  if (!email || payload.email_verified !== true) throw new HttpError(403, 'forbidden');
  if (email === String(process.env.OWNER_EMAIL || '').toLowerCase()) return email;

  // Lee la lista de editores con el token del propio usuario (las reglas de Firestore lo permiten).
  const r = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/config/access`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!r.ok) throw new HttpError(403, 'forbidden');
  const doc = await r.json();
  const editors = (doc.fields?.editors?.arrayValue?.values || []).map(v => String(v.stringValue || '').toLowerCase());
  if (!editors.includes(email)) throw new HttpError(403, 'forbidden');
  return email;
}

export function sendError(res, e) {
  const status = e instanceof HttpError ? e.status : 500;
  const code = e instanceof HttpError ? e.code : 'server_error';
  if (!(e instanceof HttpError)) console.error(e);
  res.status(status).json({ code });
}
