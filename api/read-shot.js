// Lee capturas de la pantalla de resultados con la API de Claude y devuelve los datos en JSON.
import { requireEditor, sendError, HttpError } from './_auth.js';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-6';
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function prompt(known) {
  return `Estas imágenes son la pantalla de resultados de una partida personalizada de League of Legends (puede venir la pestaña general y la de estadísticas). Extraé los datos de los 10 jugadores.
Respondé SOLO con un objeto JSON con esta forma:
{"winner":"blue"|"red"|null,"duration_min":number|null,"players":[{"name":string,"champion":string,"team":"blue"|"red","role":"top"|"jungle"|"mid"|"adc"|"support"|null,"kills":number,"deaths":number,"assists":number,"cs":number|null,"gold":number|null,"damage":number|null,"vision":number|null}]}
Reglas:
- El equipo azul es el primero o de arriba (Equipo 1 / Orden) y el rojo el segundo o de abajo (Equipo 2 / Caos).
- Para el ganador, buscá "VICTORIA"/"DERROTA" o "Victory"/"Defeat": ese cartel corresponde al equipo del jugador resaltado en dorado. Si no se ve, usá null.
- El orden de cada equipo suele ser top, jungla, mid, adc, support: si no podés saber el rol de otra forma, usá ese orden.
- "name" es el nombre de invocador tal cual se ve. "champion" es el nombre en inglés del campeón si podés reconocerlo.
- Oro y daño como número entero completo (12.5k = 12500; 12.345 o 12,345 = 12345). Usá null para lo que no aparezca. No inventes datos.
Nombres del grupo que ya conocemos (pueden coincidir con los de la captura):
${known.length ? known.map(n => '- ' + n).join('\n') : '(ninguno todavía)'}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ code: 'method' });
  try {
    await requireEditor(req);
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new HttpError(500, 'no_key');

    const images = Array.isArray(req.body?.images) ? req.body.images.slice(0, 4) : [];
    if (!images.length || images.some(i => !TYPES.has(i?.type) || typeof i?.data !== 'string')) {
      throw new HttpError(400, 'bad_images');
    }
    const known = (Array.isArray(req.body?.known) ? req.body.known : []).slice(0, 200).map(s => String(s).slice(0, 120));

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: [
            ...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })),
            { type: 'text', text: prompt(known) },
          ],
        }],
      }),
    });
    if (r.status === 429) throw new HttpError(429, 'rate_limited');
    if (!r.ok) { console.error('Anthropic', r.status, await r.text()); throw new HttpError(502, 'api_error'); }
    const out = await r.json();
    const text = (out.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) throw new HttpError(502, 'invalid_json');
    let result;
    try { result = JSON.parse(text.slice(a, b + 1)); } catch { throw new HttpError(502, 'invalid_json'); }
    res.status(200).json({ result });
  } catch (e) {
    sendError(res, e);
  }
}
