import { strToU8, strFromU8, zlibSync, unzlibSync } from 'fflate';
import { isRoast } from './storage';
import { personaById } from './data';
import type { Roast } from './types';
export function encodeShare(roast: Roast): string {
  // Shared links are intentionally size-bounded, self-contained, and server-independent.
  const minimal = { ...roast, posts: roast.posts.slice(0, 12) };
  const raw = strToU8(JSON.stringify({ v: 1, roast: minimal }));
  if (raw.length > 24000) throw new Error('This thread is too long to share. Export it as an image or copy the text.');
  const encoded = btoa(String.fromCharCode(...zlibSync(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${raw.length.toString(36)}.${encoded}`;
}
export function decodeShare(encoded: string): Roast {
  if (encoded.length > 16000) throw new Error('This share link is too large.');
  const [len, b64, ...extra] = encoded.split('.');
  const size = parseInt(len, 36);
  if (extra.length || !/^[a-z0-9]+$/.test(len) || !b64 || !/^[A-Za-z0-9_-]+$/.test(b64) || !Number.isInteger(size) || size < 1 || size > 24000) throw new Error('This share link is invalid.');
  try {
    const compressed = Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const output = unzlibSync(compressed, { out: new Uint8Array(size) });
    const parsed = JSON.parse(strFromU8(output));
    if (parsed.v !== 1 || !isRoast(parsed.roast)) throw new Error('invalid');
    return parsed.roast;
  } catch { throw new Error('This share link is incomplete or damaged. Ask for a new link.'); }
}
export function shareUrl(roast: Roast): string { return `${location.origin}${location.pathname}#share=${encodeShare(roast)}`; }
export function roastText(roast: Roast): string {
  return `HECKLE · Fictional parody\n\n${roast.topic}\n\n${roast.posts.map(p => `${p.personaId === 'you' ? 'You' : personaById(p.personaId).name + ' (parody)'}: ${p.text}`).join('\n\n')}\n\nMade for laughs. Not real statements or endorsements.`;
}
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const words = text.split(/\s+/), lines: string[] = []; let line = '';
  for (const word of words) {
    if (ctx.measureText(word).width > width) {
      if (line) { lines.push(line); line = ''; }
      for (const char of word) { if (ctx.measureText(line + char).width > width) { lines.push(line); line = char; } else line += char; }
    } else if (line && ctx.measureText(`${line} ${word}`).width > width) { lines.push(line); line = word; }
    else line += (line ? ' ' : '') + word;
  }
  if (line) lines.push(line); return lines;
}
export async function makeShareImage(roast: Roast): Promise<Blob> {
  const canvas = document.createElement('canvas'); canvas.width = 1080;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Image export is not supported in this browser. Try copying the text.');
  ctx.font = 'bold 34px system-ui'; const title = wrap(ctx, roast.topic, 920);
  const posts = roast.posts.filter(p => p.personaId !== 'you').slice(0, 3).map(p => { ctx.font = '32px system-ui'; return { p, lines: wrap(ctx, p.text, 920) }; });
  canvas.height = 300 + title.length * 44 + posts.reduce((s, p) => s + 128 + p.lines.length * 44, 0);
  ctx.fillStyle = '#faf9f7'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f4512a'; ctx.fillRect(0, 0, 1080, 12);
  ctx.fillStyle = '#22211f'; ctx.font = '900 62px system-ui'; ctx.fillText('heckle', 80, 100);
  ctx.fillStyle = '#665f59'; ctx.font = '22px system-ui'; ctx.fillText('FICTIONAL PARODY. REAL COMIC RELIEF.', 80, 146);
  let y = 220; ctx.fillStyle = '#22211f'; ctx.font = 'bold 34px system-ui';
  for (const line of title) { ctx.fillText(line, 80, y); y += 44; }
  y += 20;
  for (const { p, lines } of posts) {
    const persona = personaById(p.personaId);
    ctx.strokeStyle = '#dedbd6'; ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(1000, y); ctx.stroke(); y += 56;
    ctx.fillStyle = '#d9411c'; ctx.font = 'bold 27px system-ui'; ctx.fillText(`${persona.name} · PARODY`, 80, y); y += 50;
    ctx.fillStyle = '#22211f'; ctx.font = '32px system-ui'; for (const line of lines) { ctx.fillText(line, 80, y); y += 44; } y += 22;
  }
  ctx.fillStyle = '#665f59'; ctx.font = '22px system-ui'; ctx.fillText('Not real statements. Made with Heckle.  ·  Your bad day. Their best material.', 80, canvas.height - 50);
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not create image.')), 'image/png'));
}
