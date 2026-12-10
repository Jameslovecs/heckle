import { personaById, PERSONAS } from './data';
import { findScenario, personalizeLine } from './scenarios';
import { MATERIAL } from './material';
import type { Category, Roast, Tone, Reply } from './types';

export function categorize(topic: string): Category {
  const patterns: [Category, RegExp][] = [
    ['work', /\b(boss|job|work|office|meeting|email|coworker|colleague|manager|deadline|salary|promotion|career|company|raise)\b/i],
    ['dating', /\b(date|dating|boyfriend|girlfriend|relationship|ex|tinder|hinge|ghosted|ghosting|romance|wedding|crush|breakup)\b/i],
    ['tech', /\b(ai|app|apps|phone|wifi|wi-fi|printer|computer|software|update|password|laptop|internet|bluetooth|crypto|chatbot)\b/i],
    ['money', /\b(money|rent|landlord|price|paid|pay|broke|cost|costs|expensive|bank|budget|subscription|fee|bill|tip|dollars|\$\d+)\b/i],
    ['food', /\b(food|cook|cooking|recipe|meal|dinner|lunch|breakfast|coffee|restaurant|sandwich|pizza|eat|delivery|chef|fridge)\b/i],
  ];
  return findScenario(topic)?.category ?? patterns.find(([, re]) => re.test(topic))?.[0] ?? 'daily';
}
export function hash(s: string): number { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function cleanText(s: string): string { return s.replace(/\b(bloody|damn(?:ed)?|hell|shit(?:show|ty)?|fuck(?:ing|ed|er)?|bullshit)\b/gi, '…').replace(/ {2,}/g, ' '); }
export function validateTopic(input: string): string | null {
  if (input.trim().length < 8) return 'Give us the incident. At least 8 characters.';
  if (input.trim().length > 500) return 'Keep it under 500 characters. Save some evidence for the sequel.';
  if (/(?:\b(?:kill|murder|hurt)\s+(?:myself|yourself|him|her|them)\b|\b(?:suicide|doxx?|home address)\b)/i.test(input)) return 'This cast is for everyday frustrations. Try a situation without threats, private details, or harm.';
  if (/\b(?:n[i1]gg[ae]r|fagg[o0]t|k[i1]ke|tr[a4]nn[yie])s?\b/i.test(input)) return 'Aim the joke at a frustrating situation, not someone’s identity.';
  return null;
}

const normalize = (text: string) => cleanText(text).toLowerCase().replace(/\s+/g, ' ').trim();
const eligibleLines = (lines: readonly string[], tone: Tone): readonly string[] => lines.length >= 4 ? tone === 'gentle' ? lines.slice(0, 2) : tone === 'savage' ? lines.slice(2) : lines : lines;
function chooseLine(lines: readonly string[], tone: Tone, seed: number, topic: string, avoid: readonly string[], clean: boolean): string {
  const candidates = eligibleLines(lines, tone);
  const render = (line: string) => {
    const text = personalizeLine(line, topic);
    return clean || tone === 'gentle' ? cleanText(text) : text;
  };
  const rendered = candidates.map(render);
  // Callers pass recent posts newest first. Exhausted sets rotate the oldest line.
  const lastSeen = (text: string) => avoid.findIndex(previous => normalize(previous).includes(normalize(text)));
  const unused = rendered.filter(text => lastSeen(text) < 0);
  const oldest = Math.max(...rendered.map(lastSeen));
  const pool = unused.length ? unused : rendered.filter(text => lastSeen(text) === oldest);
  return pool[seed % pool.length];
}

export function generateRoast(topic: string, ids: string[], tone: Tone, seed = Date.now(), clean = false, avoid: readonly string[] = []): Roast {
  const error = validateTopic(topic); if (error) throw new Error(error);
  const cast = [...new Set(ids)].filter(id => PERSONAS.some(p => p.id === id)).slice(0, 3);
  if (!cast.length) throw new Error('Choose at least one character.');
  const category = categorize(topic);
  const scenario = findScenario(topic);
  const posts = cast.map((id, i) => ({
    id: seed + '-' + id + '-' + i,
    personaId: id,
    text: chooseLine(scenario?.lines[id] ?? MATERIAL[id][category], tone, hash(topic.toLowerCase() + id + seed), topic, avoid, clean),
  }));
  return { id: 'roast-' + seed + '-' + hash(topic + cast.join('')), topic: topic.trim(), category, tone, posts, createdAt: Date.now(), source: 'instant' };
}

export function generateReply(input: string, personaId: string, roast: Roast, seed = Date.now(), clean = false): Reply {
  const error = validateTopic(input); if (error) throw new Error(error);
  const id = personaById(personaId).id;
  // A concrete new complaint takes priority; vague follow-ups retain the original scene.
  const scenario = findScenario(input) ?? findScenario(roast.topic);
  const category = scenario?.category ?? (categorize(input) === 'daily' ? roast.category : categorize(input));
  const topic = input + ' ' + roast.topic;
  const avoid = roast.posts.map(p => p.text).reverse();
  let options: readonly string[] = scenario?.lines[id] ?? MATERIAL[id][category];
  const rendered = eligibleLines(options, roast.tone).map(line => personalizeLine(line, topic));
  if (rendered.every(line => avoid.some(text => normalize(text).includes(normalize(line))))) options = MATERIAL[id][category];
  const text = chooseLine(options, roast.tone, hash(input + seed + id), topic, avoid, clean);
  return { id: 'reply-' + seed, personaId: id, text, origin: 'instant' };
}
