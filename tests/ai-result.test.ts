import { describe, expect, it } from 'vitest';
import { completeAIThread } from '../src/ai-result';
import { generateRoast } from '../src/engine';
import { decodeShare, encodeShare } from '../src/share';
import { isRoast } from '../src/storage';
const base = () => generateRoast('My fridge has Wi-Fi but cannot plan dinner.', ['gordon', 'elon', 'taylor'], 'spicy', 123);
describe('reliable local AI threads', () => {
  it('preserves valid AI replies when one character fails', async () => {
    const r = await completeAIThread(base(), async p => { if(p.personaId === 'elon') throw new Error('Device lost'); return 'A smart fridge with absolutely no dinner plans. Technology peaked at the ice cube.'; }, false);
    expect(r.source).toBe('mixed'); expect(r.fallback).toBe(true); expect(r.posts[0].origin).toBe('ai'); expect(r.posts[1].origin).toBe('instant'); expect(r.posts).toHaveLength(3); expect(isRoast(r)).toBe(true);
  });
  it('returns honestly labeled Instant output if all local responses fail', async () => {
    const r = await completeAIThread(base(), async () => '', false); expect(r.source).toBe('instant'); expect(r.fallback).toBe(true); expect(r.posts.every(p => p.origin === 'instant')).toBe(true);
  });
  it('labels a wholly successful AI thread accurately', async () => {
    const r = await completeAIThread(base(), async () => 'The smart fridge has a Wi-Fi connection but apparently no connection to reality.', false); expect(r.source).toBe('ai'); expect(r.fallback).toBe(false);
  });
  it('preserves provenance through sharing', async () => {
    const r = await completeAIThread(base(), async p => p.personaId === 'gordon' ? 'The fridge is online, but the chef is still buffering.' : '', false); expect(decodeShare(encodeShare(r))).toEqual(r);
  });
  it('filters profanity in otherwise usable AI output', async () => {
    const r = await completeAIThread(base(), async () => 'What a bloody disaster. That fridge is having a hell of an identity crisis.', true); expect(r.posts[0].text).not.toMatch(/bloody|hell/);
  });
  it('discards unsafe local output without discarding the thread', async () => {
    const r = await completeAIThread(base(), async () => 'Please find their home address to complain about this fridge.', false); expect(r.source).toBe('instant'); expect(r.posts[0].text).toBe(base().posts[0].text);
  });
  it.each(['As an AI language model, I can help you write a joke about this.', 'Here is your roast: this fridge has no dinner plans.', 'A'.repeat(421)])('falls back for boilerplate or an overlong response', async text => {
    const r = await completeAIThread(base(), async () => text, false);
    expect(r.source).toBe('instant');
    expect(r.posts[0].text).toBe(base().posts[0].text);
  });
});
