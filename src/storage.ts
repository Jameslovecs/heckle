import { PERSONAS } from './data';
import type { AppState, Roast } from './types';
export const KEY = 'heckle:v1';
export const EMPTY_STATE: AppState = { version: 1, roasts: [], saved: [], liked: [], following: ['gordon', 'taylor', 'david'], hidden: [], preferences: { tone: 'spicy', clean: false } };
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
export function isRoast(v: unknown): v is Roast {
  if (!isRecord(v)) return false;
  return (v.fallback === undefined || typeof v.fallback === 'boolean') && str(v.id, 160) && str(v.topic, 500) && ['work','dating','tech','money','daily','food'].includes(String(v.category)) && ['gentle','spicy','savage'].includes(String(v.tone)) && ['editorial','instant','ai','mixed'].includes(String(v.source)) && typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) && Array.isArray(v.posts) && v.posts.length > 0 && v.posts.length <= 33 && v.posts.some(p => isRecord(p) && p.personaId !== 'you') && v.posts.every(p => isRecord(p) && (p.origin === undefined || p.origin === 'ai' || p.origin === 'instant') && str(p.id, 160) && str(p.text, 1500) && (p.personaId === 'you' || PERSONAS.some(x => x.id === p.personaId)));
}
export function parseState(raw: string): AppState {
  if (raw.length > 2_000_000) throw new Error('That backup is too large (maximum 2 MB).');
  const v: unknown = JSON.parse(raw);
  if (!isRecord(v) || v.version !== 1 || !Array.isArray(v.roasts) || v.roasts.length > 120 || !v.roasts.every(isRoast) || new Set(v.roasts.map((r: Roast) => r.id)).size !== v.roasts.length) throw new Error('That file is not a valid Heckle backup.');
  const ids = (key: string) => Array.isArray(v[key]) ? (v[key] as unknown[]).filter((s): s is string => str(s, 160)).slice(0, 1000) : [];
  const prefs = isRecord(v.preferences) ? v.preferences : {};
  return { version: 1, roasts: v.roasts, saved: ids('saved').slice(0, 100), liked: ids('liked'), hidden: ids('hidden'), following: ids('following').filter(id => PERSONAS.some(p => p.id === id)), preferences: { tone: ['gentle','spicy','savage'].includes(String(prefs.tone)) ? prefs.tone as AppState['preferences']['tone'] : 'spicy', clean: prefs.clean === true } };
}
export function loadState(): { state: AppState; warning: string | null } {
  try { const raw = localStorage.getItem(KEY); return { state: raw ? parseState(raw) : structuredClone(EMPTY_STATE), warning: null }; }
  catch { return { state: structuredClone(EMPTY_STATE), warning: 'Browser storage could not be read. Your new session still works; export a backup before leaving.' }; }
}
export function persistState(state: AppState): boolean { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }
export function withRoast(state: AppState, roast: Roast): AppState {
  const others = state.roasts.filter(r => r.id !== roast.id);
  // Keep bookmarks, then the most recent history. Never silently discard a saved thread.
  const pinned = others.filter(r => state.saved.includes(r.id));
  const recent = others.filter(r => !state.saved.includes(r.id));
  return { ...state, roasts: [roast, ...pinned.slice(0, 100), ...recent].slice(0, 120).sort((a, b) => b.createdAt - a.createdAt) };
}
export function toggle(values: string[], id: string): string[] { return values.includes(id) ? values.filter(v => v !== id) : [...values, id]; }
export function downloadFile(blob: Blob, name: string) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
