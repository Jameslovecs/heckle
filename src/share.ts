import { strToU8, strFromU8, zlibSync, unzlibSync } from 'fflate';
import { isRoast } from './storage';
import { personaById } from './data';
import type { Roast } from './types';
export function quotePost(roast: Roast, postId: string): Roast {
  const index = roast.posts.findIndex(p => p.id === postId && p.personaId !== 'you');
  if (index < 0) throw new Error('Choose a character reply to share.');
  const post = roast.posts[index];
  const followUp = roast.posts.slice(0, index).reverse().find(p => p.personaId === 'you');
  return {
    ...roast,
    id: `quote-${roast.id.slice(0, 140)}-${index}`,
    topic: (followUp?.text ?? roast.topic).slice(0, 500),
    posts: [{ ...post }],
    source: post.origin ?? roast.source,
    fallback: post.origin === 'ai' ? false : roast.fallback,
  };
}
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
  if (roast.posts.length === 1 && roast.posts[0].personaId !== 'you') {
    const post = roast.posts[0];
    return `${post.text}\n\n— ${personaById(post.personaId).name} (parody)\nRe: ${roast.topic}\n\nHECKLE · Fictional parody. Not a real statement or endorsement.`;
  }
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
  if (roast.posts.length === 1 && roast.posts[0].personaId !== 'you') {
    const post = roast.posts[0], persona = personaById(post.personaId);
    ctx.font = '50px Arial, sans-serif';
    const lines = wrap(ctx, post.text, 920);
    ctx.font = '28px Arial, sans-serif';
    const context = wrap(ctx, roast.topic, 920);
    const contextLines = context.slice(0, 3);
    if (context.length > 3) contextLines[2] = contextLines[2].replace(/\s+\S*$/, '') + '…';
    const contextY = 278 + lines.length * 64;
    canvas.height = Math.max(675, contextY + contextLines.length * 38 + 130);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1080, canvas.height);
    ctx.fillStyle = '#0f1419'; ctx.font = 'bold 36px Arial, sans-serif'; ctx.fillText('heckle', 80, 78);
    ctx.font = 'bold 32px Arial, sans-serif'; ctx.fillText(persona.name, 80, 154);
    ctx.fillStyle = '#536471'; ctx.font = '23px Arial, sans-serif'; ctx.fillText(`@${persona.handle} · Parody`, 80, 190);
    ctx.fillStyle = '#0f1419'; ctx.font = '50px Arial, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, 80, 276 + i * 64));
    ctx.strokeStyle = '#eff3f4'; ctx.beginPath(); ctx.moveTo(80, contextY - 28); ctx.lineTo(1000, contextY - 28); ctx.stroke();
    ctx.fillStyle = '#536471'; ctx.font = '28px Arial, sans-serif';
    contextLines.forEach((line, i) => ctx.fillText(line, 80, contextY + 20 + i * 38));
    ctx.font = '22px Arial, sans-serif'; ctx.fillText('Fictional parody. Not a real statement or endorsement.', 80, canvas.height - 70);
    ctx.font = '20px Arial, sans-serif'; ctx.fillText('heckle-social.jamesbonds520.chatgpt.site', 80, canvas.height - 36);
    return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not create image.')), 'image/png'));
  }
  ctx.font = 'bold 34px system-ui'; const title = wrap(ctx, roast.topic, 920);
  const posts = roast.posts.filter(p => p.personaId !== 'you').slice(0, 3).map(p => { ctx.font = '32px system-ui'; return { p, lines: wrap(ctx, p.text, 920) }; });
  canvas.height = 300 + title.length * 44 + posts.reduce((s, p) => s + 128 + p.lines.length * 44, 0);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0f1419'; ctx.fillRect(0, 0, 1080, 12);
  ctx.fillStyle = '#0f1419'; ctx.font = '900 62px system-ui'; ctx.fillText('heckle', 80, 100);
  ctx.fillStyle = '#536471'; ctx.font = '22px system-ui'; ctx.fillText('The parody timeline', 80, 146);
  let y = 220; ctx.fillStyle = '#0f1419'; ctx.font = 'bold 34px system-ui';
  for (const line of title) { ctx.fillText(line, 80, y); y += 44; }
  y += 20;
  for (const { p, lines } of posts) {
    const persona = personaById(p.personaId);
    ctx.strokeStyle = '#eff3f4'; ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(1000, y); ctx.stroke(); y += 56;
    ctx.fillStyle = '#0f1419'; ctx.font = 'bold 27px system-ui'; ctx.fillText(`${persona.name} · Parody`, 80, y); y += 50;
    ctx.fillStyle = '#0f1419'; ctx.font = '32px system-ui'; for (const line of lines) { ctx.fillText(line, 80, y); y += 44; } y += 22;
  }
  ctx.fillStyle = '#536471'; ctx.font = '22px system-ui'; ctx.fillText('Fictional parody. Not real statements or endorsements.  ·  Made with Heckle', 80, canvas.height - 50);
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not create image.')), 'image/png'));
}
