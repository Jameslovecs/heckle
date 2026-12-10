import { describe, it, expect } from 'vitest';
import { PERSONAS, EDITORIAL, dailyPrompt } from '../src/data';
import { generateRoast, generateReply, categorize, validateTopic, cleanText } from '../src/engine';
import { decodeShare, encodeShare, roastText } from '../src/share';
import { EMPTY_STATE, parseState, isRoast, withRoast } from '../src/storage';
import { SCENARIOS, findScenario } from '../src/scenarios';
import type { Roast } from '../src/types';
const sample = () => generateRoast('My boss scheduled a meeting at 4:59 on Friday.', ['gordon', 'taylor', 'elon'], 'spicy', 42);
describe('working comedy flow', () => {
  it('creates a usable, valid thread for every persona and heat level', () => { for (const p of PERSONAS) for (const tone of ['gentle', 'spicy', 'savage'] as const) { const r = generateRoast('My printer refuses to print the document.', [p.id], tone, 42); expect(isRoast(r)).toBe(true); expect(r.posts[0].text.length).toBeGreaterThan(20); } });
  it('keeps the exact situation as context', () => expect(sample().topic).toBe('My boss scheduled a meeting at 4:59 on Friday.'));
  it('recognizes a specific frustration beyond its category', () => expect(findScenario(sample().topic)?.id).toBe('friday'));
  it('has complete original situational coverage for the full cast', () => { for (const s of SCENARIOS) for (const p of PERSONAS) expect(s.lines[p.id].length).toBeGreaterThanOrEqual(2); });
  it('limits the cast and removes duplicate or invented characters', () => expect(generateRoast('This software update is a disaster.', ['gordon','gordon','invalid','elon','taylor','snoop'], 'gentle').posts).toHaveLength(3));
  it('requires someone to do the roasting', () => expect(() => generateRoast('This is a long enough frustration.', ['bogus'], 'spicy')).toThrow('Choose at least one'));
  it('does not repeat an existing line when replying', () => { const r = sample(); const reply = generateReply('And this meeting has no agenda at all.', 'gordon', r, 42); expect(findScenario('And this meeting has no agenda at all.')?.lines.gordon).toContain(reply.text); expect(reply.text).not.toBe(r.posts[0].text); });
  it('gentle mode filters profanity', () => { for (let seed=0; seed<100; seed++) expect(generateRoast('My entire job is a mess.', ['gordon'], 'gentle', seed).posts[0].text).not.toMatch(/\b(bloody|hell|shit)\b/i); });
  it('clean mode filters sharper material too', () => { for (let seed=0; seed<100; seed++) expect(generateRoast('My entire job is a mess.', ['gordon'], 'savage', seed, true).posts[0].text).not.toMatch(/\b(bloody|hell|shitshow)\b/i); });
  it('categorizes without substring false positives', () => { expect(categorize('My boss rejected the request')).toBe('work'); expect(categorize('I ate a tomato on the patio')).toBe('daily'); expect(categorize('Dating apps are exhausting')).toBe('dating'); });
  it('provides stable daily inspiration', () => expect(dailyPrompt(new Date(2026, 11, 8, 1))).toBe(dailyPrompt(new Date(2026, 11, 8, 23))));
});
describe('share links and untrusted data', () => {
  it('round-trips a real thread without any server storage', () => { const r = sample(); expect(decodeShare(encodeShare(r))).toEqual(r); });
  it('preserves Unicode and HTML as literal text', () => { const r = { ...sample(), topic: 'A café ☕ <script>alert(1)</script> & a bad day 😭' }; expect(decodeShare(encodeShare(r)).topic).toBe(r.topic); });
  it('caps included replies and preserves the original thread', () => { const r = sample(); r.posts = Array.from({ length: 30 }, (_, i) => ({ ...r.posts[0], id: `test-${i}` })); expect(decodeShare(encodeShare(r)).posts).toHaveLength(12); expect(r.posts).toHaveLength(30); });
  it.each(['', 'zzzz.eA', '1.%%%%', '1.aaaa.extra', 'NaN.aaa', '1.eA', '0.eA'])('rejects malformed share data %s', value => expect(() => decodeShare(value)).toThrow());
  it('rejects oversized input before decompression', () => expect(() => decodeShare('a'.repeat(17000))).toThrow());
  it('keeps parody attribution in copyable text', () => expect(roastText(sample())).toContain('Fictional parody'));
  it('rejects invalid persona, type, and text sizes from imports', () => { expect(isRoast({ ...sample(), posts: [{ id: '1', personaId: 'admin', text: 'hello' }] })).toBe(false); expect(isRoast({ ...sample(), createdAt: Infinity })).toBe(false); expect(isRoast({ ...sample(), topic: 'x'.repeat(501) })).toBe(false); });
  it('rejects a thread with no character posts', () => expect(isRoast({ ...sample(), posts: [{ id: '1', personaId: 'you', text: 'Only a user message' }] })).toBe(false));
  it('validates all editorial data', () => expect(EDITORIAL.every(isRoast)).toBe(true));
});
describe('persistence and recovery', () => {
  it('exports and restores a full collection', () => { const state = withRoast(EMPTY_STATE, sample()); state.saved = [sample().id]; expect(parseState(JSON.stringify(state))).toEqual(state); });
  it('updates threads in place rather than duplicating them', () => { const r = sample(); const state = withRoast(withRoast(EMPTY_STATE, r), { ...r, topic: 'An updated topic for the same roast.' }); expect(state.roasts).toHaveLength(1); expect(state.roasts[0].topic).toContain('updated'); });
  it('retains bookmarked threads while bounding history', () => { let s = { ...structuredClone(EMPTY_STATE), following: [] }; const r = sample(); s = withRoast(s, r); s.saved = [r.id]; for (let i=0; i<140; i++) s = withRoast(s, { ...r, id: `recent-${i}`, createdAt: i }); expect(s.roasts).toHaveLength(120); expect(s.roasts.some(x => x.id === r.id)).toBe(true); });
  it.each(['{}', 'null', '[]', '{"version":2,"roasts":[]}', 'garbage'])('rejects invalid backup %s', raw => expect(() => parseState(raw)).toThrow());
  it('rejects duplicate thread IDs', () => expect(() => parseState(JSON.stringify({ ...EMPTY_STATE, roasts: [sample(), sample()] }))).toThrow());
  it('rejects large backup inputs before parsing', () => expect(() => parseState('a'.repeat(2000001))).toThrow('too large'));
});
describe('input boundaries', () => {
  it('rejects blank, short, and overlong setups', () => { expect(validateTopic('')).toBeTruthy(); expect(validateTopic('hey')).toBeTruthy(); expect(validateTopic('a'.repeat(501))).toBeTruthy(); });
  it('accepts ordinary complaints and profanity', () => expect(validateTopic('My damn printer has stopped working again.')).toBeNull());
  it('rejects threats and private-address requests', () => { expect(validateTopic('Please find their home address for me')).toBeTruthy(); expect(validateTopic('I want to hurt them for this')).toBeTruthy(); });
});
