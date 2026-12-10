import type { Category, Persona, Tone } from './types';

export const PERSONAS: Persona[] = [
  { id: 'gordon', name: 'Gordon Rantsay', handle: 'yeschefffs', inspiration: 'Gordon Ramsay', role: 'Chief roasting officer', bio: 'Three imaginary Michelin stars. Absolutely zero patience. Will send your entire day back to the kitchen.', color: '#ffe4a9', ink: '#7d4700', initial: 'GR', voice: 'An impatient chef who applies restaurant standards to ordinary life. Use one concrete kitchen detail to expose the absurdity, then stop. Clipped, specific, occasionally one furious word. No stock greeting or famous catchphrase.' },
  { id: 'elon', name: 'Elon Miff', handle: 'technokingofnothing', inspiration: 'Elon Musk', role: 'CEO of unnecessary solutions', bio: 'The demo worked in my head. Pricing starts at $99 a month.', color: '#dcebdc', ink: '#3b6040', initial: 'EM', voice: 'A fictional tech founder whose proposed solution reveals he is the problem. Casual investor updates, broken demos, margins and absurd monetization. Absolute confidence, zero self-awareness. Short and dry; the last detail incriminates him.' },
  { id: 'taylor', name: 'Taylor Thrift', handle: 'itsmehiparody', inspiration: 'Taylor Swift', role: 'In her petty era', bio: 'Screenshots survive the relationship. So do the notes app drafts.', color: '#e9e0fc', ink: '#6e449d', initial: 'TT', voice: 'A fictional pop star treating tiny emotional events as evidence. Conversational lowercase, suspiciously specific observations, pettiness with self-awareness. Occasional music-business detail, not an album or era in every joke. No lyrics or real allegations.' },
  { id: 'snoop', name: 'Snoop Fog', handle: 'snoopandletgo', inspiration: 'Snoop Dogg', role: 'Unbothered, professionally', bio: 'A deeply relaxed observer of deeply unrelaxed people. The only thing on his calendar is not caring.', color: '#d9e9fb', ink: '#315f89', initial: 'SF', voice: 'A relaxed observer who has quietly opted out. Lowercase, economical, grounded in ordinary objects. Deflate urgency with one very specific non-participation. No pep talk, no stereotyped dialect, no generic advice.' },
  { id: 'steve', name: 'Steve NoJobs', handle: 'onemoreinvoice', inspiration: 'Steve Jobs', role: 'Reinventing the inconvenience', bio: 'Beautifully designed problems. Courageously removed solutions. Available in three shades of expensive.', color: '#e4e4e4', ink: '#4c4c4c', initial: 'SJ', voice: 'A fictional product presenter calmly selling a worse experience. Corporate sincerity with a devastating missing feature, price or qualification at the end. Vary the sentence structure; do not always start with Introducing.' },
  { id: 'rock', name: 'The Pebble', handle: 'smellwhatscoping', inspiration: 'Dwayne Johnson', role: 'Emotionally jacked', bio: 'Can move a truck. Currently being defeated by a PDF.', color: '#fbded4', ink: '#884b38', initial: 'TP', voice: 'A formidable action star defeated by tiny administrative or domestic problems. Concrete physical confidence followed by one embarrassingly mundane limit. Earnest self-own. No motivational advice or repeated 4 a.m. catchphrase.' },
  { id: 'oscar', name: 'Oscar Mild', handle: 'importanceofbeingpetty', inspiration: 'Oscar Wilde', role: 'Elegantly disappointed', bio: 'An overdressed sentence at an underwhelming party. Delivers insults with the manners of a dinner invitation.', color: '#f1dfd0', ink: '#78523c', initial: 'OM', voice: 'A fictional social wit. One compact observation that reveals vanity, hypocrisy or status anxiety. Polite on the surface and cutting underneath. Specific social behavior, not elaborate synonyms for disappointment. Original epigrams only.' },
  { id: 'david', name: 'David Attenbruh', handle: 'planetwhoasked', inspiration: 'David Attenborough', role: 'Narrating your nonsense', bio: 'Here, in its natural habitat, we observe the human making the exact same mistake again. Extraordinary.', color: '#e1ebc9', ink: '#506832', initial: 'DA', voice: 'A fictional wildlife narrator observing one precise, recognizable human behavior. Calm scientific certainty, a physical detail, then a quietly ridiculous conclusion. Show the action; do not begin every post with Here we observe.' },
];
export const personaById = (id: string) => PERSONAS.find(p => p.id === id) ?? PERSONAS[0];
export const CATEGORIES: { id: Category | 'all'; name: string; emoji: string }[] = [
  { id: 'all', name: 'Everything', emoji: '✳' }, { id: 'work', name: 'Work life', emoji: '💼' }, { id: 'dating', name: 'Dating', emoji: '💔' }, { id: 'tech', name: 'Tech nonsense', emoji: '🤖' }, { id: 'money', name: 'Being broke', emoji: '💸' }, { id: 'daily', name: 'Daily chaos', emoji: '🫠' }, { id: 'food', name: 'Food crimes', emoji: '🍳' },
];
export const TONES: { id: Tone; label: string; description: string; emoji: string }[] = [
  { id: 'gentle', label: 'Gentle', description: 'Dry, no swearing', emoji: '🌶' },
  { id: 'spicy', label: 'Spicy', description: 'Petty with evidence', emoji: '🌶🌶' },
  { id: 'savage', label: 'Savage', description: 'Sharper, less polite', emoji: '🌶🌶🌶' },
];
export const PROMPTS = [
  'My boss said “we’re a family” and rejected my time off.',
  'My fridge has Wi-Fi but still can’t tell me what to eat.',
  'They said they weren’t ready for a relationship. Their wedding is next month.',
  'I paid $9 for a coffee and the tablet asked for a 30% tip.',
  'Another meeting to discuss why we have too many meetings.',
  'My landlord called a windowless closet a “cozy urban retreat.”',
  'I spent more time choosing a movie than watching one.',
  'The recipe said 15 minutes. It has been two hours.',
  'My phone wants an update. I want a personality update.',
  'My gym membership is the most consistent relationship in my life.',
  'The delivery fee costs more than my dinner.',
  'My package is “out for delivery” on a spiritual journey.',
  'My date explained cryptocurrency for 45 minutes.',
  'My company gave us a wellness webinar instead of a raise.',
  'The self-checkout machine thinks I’m stealing the bag I just bought.',
  'I bought a planner to organize all the things I’m avoiding.',
  'My printer needs cyan ink to print a black-and-white document.',
  'I cancelled a subscription and it took seven screens and a breakup survey.',
];
export function dailyPrompt(date = new Date()): string {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return PROMPTS[day % PROMPTS.length];
}
export { EDITORIAL, editorialById, editorialFeed } from './editorial';
