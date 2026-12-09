import type { Category, Persona, Roast, Tone } from './types';

export const PERSONAS: Persona[] = [
  { id: 'gordon', name: 'Gordon Rantsay', handle: 'yeschefffs', inspiration: 'Gordon Ramsay', role: 'Chief roasting officer', bio: 'Three imaginary Michelin stars. Absolutely zero patience. Will send your entire day back to the kitchen.', color: '#ffe4a9', ink: '#7d4700', initial: 'GR', voice: 'An explosive celebrity chef. Culinary metaphors, theatrical outrage, short sharp sentences. Criticize the situation, not the person asking.' },
  { id: 'elon', name: 'Elon Miff', handle: 'technokingofnothing', inspiration: 'Elon Musk', role: 'CEO of unnecessary solutions', bio: 'Solving problems nobody had. Shipping promises at the speed of light. The rocket is mostly vibes.', color: '#dcebdc', ink: '#3b6040', initial: 'EM', voice: 'A grandiose tech billionaire. Absurd startups, space metaphors, unnecessary engineering, dry short posts. Self-important and oblivious.' },
  { id: 'taylor', name: 'Taylor Thrift', handle: 'itsmehiparody', inspiration: 'Taylor Swift', role: 'In her petty era', bio: 'Every inconvenience is a 10-track album. Every receipt is getting a deluxe edition. This is the petty era.', color: '#e9e0fc', ink: '#6e449d', initial: 'TT', voice: 'A pop-star diarist. Eras, breakup albums, bridge, deluxe editions and receipts. Witty conversational prose. Never quote or imitate actual song lyrics.' },
  { id: 'snoop', name: 'Snoop Fog', handle: 'snoopandletgo', inspiration: 'Snoop Dogg', role: 'Unbothered, professionally', bio: 'A deeply relaxed observer of deeply unrelaxed people. The only thing on his calendar is not caring.', color: '#d9e9fb', ink: '#315f89', initial: 'SF', voice: 'A laid-back rapper archetype. Calm, slow, warm, dry observations, funny metaphors about everyday life. No stereotyped dialect.' },
  { id: 'steve', name: 'Steve NoJobs', handle: 'onemoreinvoice', inspiration: 'Steve Jobs', role: 'Reinventing the inconvenience', bio: 'Beautifully designed problems. Courageously removed solutions. Available in three shades of expensive.', color: '#e4e4e4', ink: '#4c4c4c', initial: 'SJ', voice: 'A minimalist product-launch visionary. Grandiose keynote announcements, premium prices, removing features and elegant design. Deadpan sales pitch.' },
  { id: 'rock', name: 'The Pebble', handle: 'smellwhatscoping', inspiration: 'Dwayne Johnson', role: 'Emotionally jacked', bio: 'Up at 4 a.m. to wrestle his inbox. Turns minor setbacks into unnecessarily motivational training montages.', color: '#fbded4', ink: '#884b38', initial: 'TP', voice: 'An absurdly motivational action star. Gym metaphors, waking up at 4 AM, over-the-top intensity applied to tiny inconveniences. Warm and funny.' },
  { id: 'oscar', name: 'Oscar Mild', handle: 'importanceofbeingpetty', inspiration: 'Oscar Wilde', role: 'Elegantly disappointed', bio: 'An overdressed sentence at an underwhelming party. Delivers insults with the manners of a dinner invitation.', color: '#f1dfd0', ink: '#78523c', initial: 'OM', voice: 'A fictional Victorian wit. Original concise epigrams, elegant irony, social observation and understated judgment. Do not quote an existing author.' },
  { id: 'david', name: 'David Attenbruh', handle: 'planetwhoasked', inspiration: 'David Attenborough', role: 'Narrating your nonsense', bio: 'Here, in its natural habitat, we observe the human making the exact same mistake again. Extraordinary.', color: '#e1ebc9', ink: '#506832', initial: 'DA', voice: 'A gentle nature-documentary narrator. Observe humans as baffling wildlife, habitats and rituals. Quiet, precise, comically fascinated.' },
];
export const personaById = (id: string) => PERSONAS.find(p => p.id === id) ?? PERSONAS[0];
export const CATEGORIES: { id: Category | 'all'; name: string; emoji: string }[] = [
  { id: 'all', name: 'Everything', emoji: '✳' }, { id: 'work', name: 'Work life', emoji: '💼' }, { id: 'dating', name: 'Dating', emoji: '💔' }, { id: 'tech', name: 'Tech nonsense', emoji: '🤖' }, { id: 'money', name: 'Being broke', emoji: '💸' }, { id: 'daily', name: 'Daily chaos', emoji: '🫠' }, { id: 'food', name: 'Food crimes', emoji: '🍳' },
];
export const TONES: { id: Tone; label: string; description: string; emoji: string }[] = [
  { id: 'gentle', label: 'Gentle', description: 'A little side-eye', emoji: '🌶' },
  { id: 'spicy', label: 'Spicy', description: 'A proper roasting', emoji: '🌶🌶' },
  { id: 'savage', label: 'Savage', description: 'Maximum dramatic damage', emoji: '🌶🌶🌶' },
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
const editorial = [
  ['gordon', 'work', 'Meetings that could have been emails', 'A meeting about productivity. Forty-five minutes. Twelve people. Zero decisions. I’ve seen a frozen lasagna with more internal structure.'],
  ['elon', 'tech', 'Everything needs an AI now', 'Putting AI in a toothbrush is insane. Anyway, announcing ToothGPT. It hallucinates your teeth. $8/month.'],
  ['taylor', 'dating', 'The “not ready for a relationship” guy', 'He said he needed space. So I gave him an entire album, a documentary, and a commemorative tote bag. Enjoy the space.'],
  ['david', 'work', 'The office microwave ecosystem', 'Here we observe the office employee reheating fish. A bold territorial display. Within seconds, the rest of the colony has migrated.'],
  ['steve', 'money', 'Subscription fatigue', 'Today, we’re introducing Rent Pro. All the features of Rent. Now with a monthly subscription to the ability to pay it. We think you’re going to tolerate it.'],
  ['snoop', 'daily', 'Unread emails', 'My inbox has 4,308 unread emails. At this point it’s not a to-do list. It’s a nature reserve. Let them grow.'],
  ['rock', 'food', 'The price of protein', '4 a.m. Cold shower. Two hours of training. Then I saw the price of Greek yogurt and needed to sit quietly for a while.'],
  ['oscar', 'dating', 'Modern dating', 'Dating apps are a remarkable invention. Never before have so many people been able to disappoint one another without leaving the house.'],
  ['gordon', 'food', 'A $24 deconstructed sandwich', '“Deconstructed sandwich.” You put the bread next to the cheese and charged me for YOUR lack of commitment. Finish the bloody job.'],
  ['elon', 'work', 'Return to office', 'The future of work is remote. Unless you work for me. Then the future is a 90-minute commute to a Zoom call.'],
  ['taylor', 'money', 'A little treat economy', 'I’m in my saving-money era. It’s the shortest era. There will not be a tour.'],
  ['david', 'tech', 'The printer ritual', 'The human presses “print” again. Nothing happens. It presses harder. A ritual dating back decades, with no recorded evidence of success.'],
  ['steve', 'tech', 'Smart appliances', 'We removed the buttons from your washing machine. Now you can experience the magic of resetting your password in wet socks. Courage.'],
  ['snoop', 'dating', 'Being left on read', 'They left you on read? Good. Now you know they can read. That’s one mystery solved. Take a walk.'],
  ['rock', 'work', 'Calendar overload', 'You want to know real strength? Declining a meeting with no agenda. No explanation. Just decline. That’s my leg day.'],
  ['oscar', 'daily', 'Group chat etiquette', 'A group chat is where “a quick question” goes to acquire seventeen opinions and no answer.'],
  ['gordon', 'tech', 'QR code menus', 'I came here to eat, not to download your origin story. Give me a menu. A physical menu. The technology is called PAPER.'],
  ['elon', 'money', 'Housing prices', 'Housing is too expensive. Simple solution: live on Mars. The commute is six months but the landlord is only technically me.'],
  ['taylor', 'work', 'The performance review', 'My performance review said “exceeds expectations.” My raise said “let’s just be friends.” The acoustic version drops Friday.'],
  ['david', 'daily', 'The snooze button', 'At 7 a.m., the alarm sounds. The human negotiates for nine more minutes. It will repeat this ceremony until its entire morning is endangered.'],
  ['steve', 'food', 'Coffee prices', 'Introducing Coffee Air. We took everything you love about coffee and removed the coffee. It’s an empty cup and a feeling. Starting at $7.'],
  ['snoop', 'money', 'Checking the bank account', 'Checked my balance. Closed the app. Opened it again, in case it was a creative decision. It was not.'],
  ['rock', 'daily', 'The fitted sheet', 'I’ve moved mountains. Pulled trucks. Wrestled legends. This fitted sheet has me in a headlock and I need an adult.'],
  ['oscar', 'tech', 'Screen time reports', 'My phone sends me a weekly report of how much time I spend on it. An admirably bold move from the accomplice.'],
] as const;
export const EDITORIAL: Roast[] = editorial.map(([id, category, topic, text], i) => ({ id: `editorial-${i + 1}`, topic, category, tone: 'spicy', posts: [{ id: `ed-${i}`, personaId: id, text }], createdAt: 0, source: 'editorial' }));
