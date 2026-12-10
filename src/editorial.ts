import type { Category, Roast } from './types';
import { LEGACY_EDITORIAL } from './editorial-archive';

// Original, edited posts. IDs are versioned so existing bookmarks keep their old text.
const singles: readonly [string, Category, string, string][] = [
  ['gordon', 'food', 'The expensive salad', 'Eighteen dollars for a salad. At that price I expect the leaves to have a LinkedIn.'],
  ['elon', 'tech', 'AI appliances', 'We put AI in the toaster. It now explains why the bread is still bread.'],
  ['taylor', 'dating', 'Bad at texting', 'he said he’s bad at texting. then sent 900 words about crypto. apparently i’m not a growth sector.'],
  ['david', 'work', 'Office politeness', 'The human types “haha no worries.” Its jaw now exerts enough pressure to open a coconut.'],
  ['steve', 'tech', 'The next charging cable', 'Today we’re announcing a new cable. We achieved this by making your existing cable wrong.'],
  ['snoop', 'food', 'Family-size snacks', 'the bag says family size. bold of the chips to assume i’m sharing custody.'],
  ['rock', 'work', 'Following up', 'I can lift 500 pounds. The email said “just following up” and my skeleton left.'],
  ['oscar', 'dating', 'The intellectual', 'He calls himself an intellectual. He has confused a podcast subscription with a qualification.'],
  ['gordon', 'work', 'Screen-sharing a meeting', 'Twelve people watching you find a PDF. I could have taught all of them to make pasta by now.'],
  ['elon', 'work', 'Autonomous agents', 'My AI agent hired another AI agent to do the work. Finally, it understands management.'],
  ['taylor', 'money', 'The cancel survey', 'the subscription asked if i was sure. we watched one show. please stop talking like we have children.'],
  ['david', 'dating', 'Story views', 'The subject cannot answer a text, but has viewed all seventeen stories. Selective eyesight has reached a remarkable new stage.'],
  ['steve', 'money', 'Upgrading the rent', 'Your rent now includes an annual upgrade. To your rent.'],
  ['snoop', 'daily', 'Going outside', 'i left the house to feel better. outside has prices. i have returned.'],
  ['rock', 'food', 'The tip screen', 'I have stared down professional wrestlers. I tipped 30% because a teenager rotated an iPad.'],
  ['oscar', 'work', 'The confident colleague', 'I admire his confidence. It seems entirely self-funded.'],
  ['gordon', 'tech', 'Smart fridges', 'You put AI in the fridge. It can write a poem about the milk but can’t tell you the milk’s fucking dead.'],
  ['elon', 'money', 'Customer retention', 'Customer retention is up 400%. We removed the exit. The board is thrilled with the innovation.'],
  ['taylor', 'work', 'A very long interview', 'Five interview rounds. At this point, either hire me or meet my parents.'],
  ['david', 'work', 'The fast worker', 'The employee works efficiently. It is rewarded with the work of the employee who does not.'],
  ['steve', 'tech', 'Authentication', 'Your account is safe. We’ve ensured even its owner cannot approach it.'],
  ['snoop', 'work', 'Volunteering', 'i said “sounds good” without knowing what sounded good. now i’m leading it.'],
  ['rock', 'daily', 'Strength training', 'I moved a truck for a movie. Today a duvet cover asked for assistance. I called for assistance.'],
  ['oscar', 'dating', 'Dating profile requirements', 'The profile lists honesty as a hobby. One had hoped it was a default setting.'],
  ['gordon', 'food', 'The recipe preamble', 'The recipe begins with a childhood memory. The chicken’s been defrosting long enough to develop one.'],
  ['elon', 'tech', 'Customer-led engineering', 'We shipped it broken so customers can participate in the engineering process.'],
  ['taylor', 'daily', 'Moving on', 'i’m over it. the screenshots are simply organized by date for archival reasons.'],
  ['david', 'money', 'Rental maintenance', 'The tenant reports a leak. The landlord enters a dormant state, emerging only on the first of the month.'],
  ['steve', 'food', 'A simpler mug', 'We’ve removed the handle from the mug. We believe this will deepen your relationship with heat.'],
  ['snoop', 'tech', 'Screen time', 'my phone says i’m spending too much time on my phone. strong words from the device that keeps lighting up.'],
  ['rock', 'work', 'The quick reply', 'I answered one email too quickly. I now have a reputation I will spend years escaping.'],
  ['oscar', 'daily', 'Brutal honesty', 'He describes himself as brutally honest. Remarkable how the enthusiasm falls entirely on the first word.'],
];
const conversations: { topic: string; category: Category; posts: [string, string][] }[] = [
  { topic: 'The cancel button', category: 'money', posts: [
    ['elon', 'People say they can’t find the cancel button. That’s our most successful feature.'],
    ['steve', 'We removed ours. Yours still has unnecessary visual clutter.'],
    ['gordon', 'Two billionaires explaining a locked door like they invented fucking hospitality.'],
  ] },
  { topic: 'A meeting to end meetings', category: 'work', posts: [
    ['elon', 'Effective immediately: no more meetings. I’ve scheduled a call to explain the exceptions.'],
    ['david', 'The alpha male has banned the watering hole. The herd must gather there to receive instructions.'],
    ['snoop', 'i’m declining both, for environmental reasons.'],
  ] },
  { topic: 'Printer negotiations', category: 'tech', posts: [
    ['gordon', 'The printer needs blue ink to print a black sentence. I’m beginning to understand why people talk to appliances.'],
    ['elon', 'Have you tried offering it a performance bonus?'],
    ['oscar', 'It already receives expensive supplies for doing nothing. Promoting it would be redundant.'],
  ] },
  { topic: 'The rotating tip screen', category: 'food', posts: [
    ['rock', 'I can flip a tractor tire. Apparently I cannot say no to a rotating iPad.'],
    ['taylor', 'that screen has better audience control than my entire production team.'],
    ['steve', 'We’ve put the no-tip button in a smaller font. Typography can do wonderful things to a margin.'],
  ] },
  { topic: 'The job application', category: 'work', posts: [
    ['taylor', 'the job wanted a résumé, a cover letter, a video, and my salary expectations. i’m auditioning to update a spreadsheet.'],
    ['elon', 'We’re looking for someone who goes the extra mile. We won’t reimburse the mile.'],
    ['gordon', 'You’ve requested a tasting menu and budgeted for a fucking breadstick.'],
  ] },
  { topic: 'The AI summary', category: 'tech', posts: [
    ['elon', 'Our AI turns a sentence into an email. The other person’s AI turns the email back into a sentence.'],
    ['steve', 'We charge for both directions.'],
    ['david', 'Two machines have exchanged invoices. The humans consider this a productive afternoon.'],
  ] },
  { topic: 'The gym attendance record', category: 'daily', posts: [
    ['rock', 'Show up. Do the work. Repeat. That’s the whole secret.'],
    ['snoop', 'my gym has a different secret. i pay and don’t show up. everybody seems happy.'],
    ['elon', 'Please don’t disrupt this. It’s the only business model I completely understand.'],
  ] },
  { topic: 'Not ready for a relationship', category: 'dating', posts: [
    ['taylor', 'he’s “not ready for a relationship.” apparently he is ready for matching holiday pajamas with someone else.'],
    ['steve', 'You were on the trial version.'],
    ['oscar', 'How fortunate the trial revealed the full product.'],
  ] },
];
const posts: Roast[] = singles.map(([id, category, topic, text], i) => ({
  id: 'editorial-v2-' + (i + 1), topic, category, tone: 'spicy',
  posts: [{ id: 'ed-v2-' + i, personaId: id, text }], createdAt: 0, source: 'editorial',
}));
const threads: Roast[] = conversations.map((c, i) => ({
  id: 'editorial-chat-v2-' + i, topic: c.topic, category: c.category, tone: 'spicy',
  posts: c.posts.map(([personaId, text], j) => ({ id: 'chat-' + i + '-' + j, personaId, text })),
  createdAt: 0, source: 'editorial',
}));
// A conversation every few posts makes the premise visible before the visitor composes.
export const EDITORIAL: Roast[] = posts.flatMap((post, i) => i % 4 === 2 && threads[Math.floor(i / 4)] ? [post, threads[Math.floor(i / 4)]] : [post]);
export function editorialById(id: string): Roast | undefined {
  return EDITORIAL.find(r => r.id === id) ?? LEGACY_EDITORIAL.find(r => r.id === id);
}
export function editorialFeed(saved: readonly string[]): Roast[] {
  return [...EDITORIAL, ...LEGACY_EDITORIAL.filter(r => saved.includes(r.id))];
}
