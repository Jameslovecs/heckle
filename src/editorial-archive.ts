import type { Roast } from './types';
// Preserve bookmarked first-release posts when the active timeline changes.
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
export const LEGACY_EDITORIAL: Roast[] = editorial.map(([id, category, topic, text], i) => ({ id: `editorial-${i + 1}`, topic, category, tone: 'spicy', posts: [{ id: `ed-${i}`, personaId: id, text }], createdAt: 0, source: 'editorial' }));
