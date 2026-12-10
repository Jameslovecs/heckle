import { describe, expect, it } from 'vitest';
import { PERSONAS, EDITORIAL, editorialById, editorialFeed } from '../src/data';
import { generateRoast, generateReply } from '../src/engine';
import { SCENARIOS, findScenario, personalizeLine } from '../src/scenarios';
import { MATERIAL } from '../src/material';
import { quotePost, encodeShare, decodeShare, roastText } from '../src/share';
import { isRoast } from '../src/storage';

describe('edited material and context matching', () => {
  it('keeps complete, short, distinct material for every character and scene', () => {
    for (const scene of SCENARIOS) for (const persona of PERSONAS) {
      const lines = scene.lines[persona.id];
      expect(lines).toHaveLength(4);
      expect(new Set(lines).size).toBe(4);
      for (const line of lines) {
        expect(line.length).toBeGreaterThan(20);
        expect(line.length).toBeLessThanOrEqual(280);
        expect(personalizeLine(line, 'An ordinary situation')).not.toMatch(/\{.*\}/);
      }
    }
    for (const persona of PERSONAS) for (const lines of Object.values(MATERIAL[persona.id])) {
      expect(lines).toHaveLength(2);
      expect(new Set(lines).size).toBe(2);
      expect(lines.every(line => line.length > 20 && line.length <= 280)).toBe(true);
    }
  });
  it.each([
    ['My boss booked another Friday meeting', 'friday'],
    ['The recruiter ghosted me after my interview', 'job-search'],
    ['The coffee delivery fees doubled my total', 'delivery-fees'],
    ['The tracking says my package is out for delivery', 'delivery'],
    ['I cancelled the free trial after seven screens', 'subscription'],
    ['This AI keeps making up facts', 'ai'],
    ['I forgot the password and the verification code expired', 'login'],
    ['The recipe has thirty minutes of prep time', 'recipe'],
  ])('matches the relevant scene: %s', (topic, scene) => expect(findScenario(topic)?.id).toBe(scene));
  it('does not turn ordinary Fridays or software changes into work complaints', () => {
    expect(findScenario('Friday dinner with my boss')?.id).not.toBe('friday');
    expect(findScenario('I applied the software update')?.id).not.toBe('job-search');
  });
  it.each(['$8', '£4.50', '€12', '15 dollars'])('preserves a real price: %s', price => {
    expect(personalizeLine('The coffee costs {price}.', `I paid ${price} for coffee`)).toBe(`The coffee costs ${price}.`);
  });
  it('uses four different jokes before rotating the least recent one', () => {
    const previous: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = generateRoast('My printer needs ink again.', ['steve'], 'spicy', 42, false, previous);
      expect(previous).not.toContain(r.posts[0].text);
      previous.unshift(r.posts[0].text);
    }
    expect(generateRoast('My printer needs ink again.', ['steve'], 'spicy', 42, false, previous).posts[0].text).toBe(previous[3]);
  });
  it('selects complete jokes within the requested tone', () => {
    const lines = findScenario('My printer refuses to print')!.lines.gordon;
    for (let seed = 0; seed < 20; seed++) {
      expect(lines.slice(0, 2)).toContain(generateRoast('My printer refuses to print', ['gordon'], 'gentle', seed).posts[0].text);
      expect(lines.slice(2)).toContain(generateRoast('My printer refuses to print', ['gordon'], 'savage', seed).posts[0].text);
    }
  });
  it('responds to a new concrete complaint without echoing the input', () => {
    const roast = generateRoast('The printer refuses to print.', ['david'], 'spicy', 12);
    const input = 'And the recruiter ghosted me after my interview.';
    const reply = generateReply(input, 'david', roast, 15);
    expect(findScenario(input)!.lines.david).toContain(reply.text);
    expect(reply.text).not.toContain(input);
    expect(reply.origin).toBe('instant');
  });
  it('falls back to other material after a gentle scene is exhausted', () => {
    const roast = generateRoast('The printer refuses to print.', ['steve'], 'gentle', 12);
    roast.posts = findScenario(roast.topic)!.lines.steve.slice(0, 2).map((text, i) => ({ id: `used-${i}`, personaId: 'steve', text }));
    const reply = generateReply('And it is still doing that.', 'steve', roast, 99);
    expect(MATERIAL.steve.tech).toContain(reply.text);
    expect(roast.posts.map(p => p.text)).not.toContain(reply.text);
  });
  it('preserves old saved posts while refreshing the default feed', () => {
    const old = editorialById('editorial-1');
    expect(old).toBeDefined();
    expect(isRoast(old)).toBe(true);
    expect(editorialFeed([])).not.toContain(old);
    expect(editorialFeed(['editorial-1'])).toContain(old);
    expect(EDITORIAL).toHaveLength(40);
    expect(EDITORIAL.filter(r => r.posts.length > 1)).toHaveLength(8);
    expect(new Set(EDITORIAL.map(r => r.id)).size).toBe(40);
  });
});

describe('sharing an individual reply', () => {
  it('shares one selected reply without changing the original thread', () => {
    const roast = generateRoast('My printer refuses to print.', ['gordon', 'steve', 'elon'], 'spicy', 12);
    const quote = quotePost(roast, roast.posts[1].id);
    expect(quote.posts).toEqual([roast.posts[1]]);
    expect(quote.posts[0]).not.toBe(roast.posts[1]);
    expect(quote.topic).toBe(roast.topic);
    expect(quote.id).not.toBe(roast.id);
    expect(roast.posts).toHaveLength(3);
    expect(isRoast(quote)).toBe(true);
    expect(decodeShare(encodeShare(quote))).toEqual(quote);
    expect(roastText(quote).startsWith(quote.posts[0].text)).toBe(true);
    expect(roastText(quote)).toContain('Fictional parody');
  });
  it('keeps the selected reply’s provenance in mixed threads', () => {
    const roast = generateRoast('My printer refuses to print.', ['gordon', 'steve'], 'spicy', 12);
    roast.source = 'mixed'; roast.fallback = true;
    roast.posts[0].origin = 'ai'; roast.posts[1].origin = 'instant';
    expect(quotePost(roast, roast.posts[0].id)).toMatchObject({ source: 'ai', fallback: false });
    expect(quotePost(roast, roast.posts[1].id)).toMatchObject({ source: 'instant', fallback: true });
  });
  it('rejects missing or user replies and bounds IDs', () => {
    const roast = generateRoast('My printer refuses to print.', ['gordon'], 'spicy', 12);
    roast.id = 'a'.repeat(160);
    roast.posts.push({ id: 'user', personaId: 'you', text: 'Some private follow-up text' });
    expect(() => quotePost(roast, 'missing')).toThrow();
    expect(() => quotePost(roast, 'user')).toThrow();
    expect(isRoast(quotePost(roast, roast.posts[0].id))).toBe(true);
  });
  it('includes the relevant follow-up when quoting a later reply', () => {
    const roast = generateRoast('My printer refuses to print.', ['gordon'], 'spicy', 12);
    const input = 'The recruiter ghosted me after my interview.';
    const reply = generateReply(input, 'gordon', roast, 13);
    roast.posts.push({ id: 'you-followup', personaId: 'you', text: input }, reply);
    expect(quotePost(roast, reply.id).topic).toBe(input);
    expect(quotePost(roast, roast.posts[0].id).topic).toBe(roast.topic);
  });
});
