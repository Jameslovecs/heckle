import { personaById, PERSONAS } from './data';
import { situationLines } from './scenarios';
import type { Category, Roast, Tone, Reply } from './types';

// Original, human-readable comedy material. No remote inference in Instant mode.
const MATERIAL: Record<string, Record<Category, string[]>> = {
  gordon: {
    work: ['The only thing getting cooked here is your free time. Send the entire management team back. They’re underdone.', 'All those meetings and not one person managed to bring a decision to the table. A spectacular waste of ingredients.', 'Your job has the emotional temperature of a walk-in freezer and somehow the organization of a food fight.', 'This workplace is a buffet of bad decisions. And somehow YOU are paying.'],
    dating: ['The red flags aren’t a garnish. They’re the entire bloody meal.', 'All that chemistry and they still managed to serve absolutely nothing. Remarkable.', 'That is not a mixed signal. That is a smoke alarm. Leave the kitchen.', 'Stop calling it a slow burn. Some people simply forgot to turn the oven on.'],
    tech: ['It has twelve features, three subscriptions, and cannot do the ONE thing on the box. Brilliant. A toaster with a philosophy degree.', 'Whoever designed this has clearly never met a human being. Or a deadline. Or a working button.', 'You’ve automated the easy part and made the simple part a bloody obstacle course.', 'That is not innovation. That is yesterday’s inconvenience with a charging cable.'],
    money: ['At that price, it had better come with a handwritten apology and a small property.', 'The only thing premium about this is the audacity. Michelin-star pricing. Gas-station execution.', 'We’ve somehow turned existing into fine dining. Tiny portions of happiness, enormous bill.', 'This budget has been reduced so far it is now a sauce.'],
    daily: ['A masterclass in turning one small task into a full-blown kitchen fire.', 'This day has been seasoned with incompetence and left on high heat. Start again.', 'The bar was on the floor. Somehow, they brought a shovel.', 'I’ve seen a soufflé collapse with more dignity than this situation.'],
    food: ['I wouldn’t serve that to a microwave I disliked.', 'Someone has mistaken “an interesting choice” for “an edible decision.”', 'The presentation says fine dining. The execution says witness protection.', 'You cannot put a leaf on a bad idea and call it artisan.'],
  },
  elon: {
    work: ['Obvious fix: replace all meetings with one extremely confident spreadsheet. We can fire the spreadsheet later.', 'This is why I’m developing a rocket that only launches middle management. Destination still in beta.', 'Productivity problem solved. We renamed overtime to “Founder Energy.” You’re welcome.', 'Have you tried sleeping at the office? Terrible advice, but it looks great in a documentary.'],
    dating: ['A relationship is just a startup with two founders and no exit strategy. The cap table is feelings.', 'Romance needs a subscription model. Wait. That’s just dating, but I can raise $400 million for it.', 'Interesting. Have you tried pivoting to a long-distance relationship with Mars?', 'The signals are not mixed. They’re decentralized. Nobody is responsible.'],
    tech: ['Obvious solution: add another app. And then an app to manage the apps. We’re creating jobs.', 'It doesn’t work yet, but the demo was incredible. Please focus on the demo.', 'Calling this a bug shows a lack of vision. We prefer “unexpected subscription opportunity.”', 'First principles: remove the part that worked. Announce a revolution. Sell it back next quarter.'],
    money: ['Have you considered simply being born with more money? We ran the numbers. Very scalable.', 'We’re disrupting affordability by removing it entirely. Investors love the margins.', 'Cash flow is just a mindset. Unfortunately your landlord has a very specific mindset.', 'Launching a coin to solve this. The coin will immediately become a new problem.'],
    daily: ['I could solve this with a tunnel. It doesn’t need a tunnel. But I’ve already announced the tunnel.', 'This is exactly why humanity needs a backup planet. Preferably one without customer support chatbots.', 'There’s a startup in this. A bad one. Valuation: $4 billion.', 'I’ve assembled a team to fix this. We have a logo. No timeline. Very excited.'],
    food: ['Food is inefficient. We’re pivoting to nutrients delivered by subscription drone. The drone is hungry too.', 'What if we disrupt dinner by removing the dinner? The pitch deck is already finished.', 'This meal has strong prototype energy. It should not have left the lab.', 'Calling it inedible is short-term thinking. We are beta-testing digestion.'],
  },
  taylor: {
    work: ['This is the origin story for an album called “Per My Last Breakdown.” The deluxe has the emails.', 'My availability is a limited edition. Please stop treating it like a free sample.', 'They wanted a team player. They got a narrator with receipts. Track seven is about this.', 'Putting this in the bridge. Not a musical bridge. The one I’m burning.'],
    dating: ['Congratulations on inspiring a bonus track. It’s called “Thanks for the Warning Signs.”', 'I used to see potential. Now I see excellent material for the liner notes.', 'The closure was terrible but the character development? Platinum.', 'This chapter is closed. The annotated anniversary edition is, however, still in production.'],
    tech: ['The app updated. The audacity stayed the same. Welcome to the re-recorded inconvenience.', 'Apparently we’re in our “accept all cookies and question everything” era.', 'It promised to understand me. Even my ex had a better loading time.', 'I would write a song about this, but the app would charge me to access the bridge.'],
    money: ['This is my financial heartbreak album. It’s just the sound of opening my banking app.', 'In my budgeting era. Please respect my privacy during these difficult eleven minutes.', 'The receipt is longer than the relationship I wrote three albums about.', 'Apparently “a little treat” is now a recurring character in my financial downfall.'],
    daily: ['Putting this in the memoir under “Things That Did Not Need to Be a Whole Thing.”', 'Today’s plot twist did not pass the vibe check. I’d like to speak to the writers.', 'An inconvenience? For you, maybe. For me, this is a twelve-track concept album.', 'I’m choosing peace. But I’m keeping the screenshots in a very organized folder.'],
    food: ['The menu promised a love story. The plate delivered a very confusing breakup.', 'This meal is in its experimental era. I would like the original recording, please.', 'I’ve had sweeter apologies and more satisfying endings. Neither was dinner.', 'The recipe said “with love.” I think they used a substitute.'],
  },
  snoop: {
    work: ['They can schedule the meeting. They cannot schedule my enthusiasm. Two separate departments.', 'That’s a lot of urgency for something that was not your emergency twelve minutes ago.', 'Work-life balance? Right now work is on the seesaw and life is looking for a lawyer.', 'Clock out mentally for a second. Even a laptop gets to sleep.'],
    dating: ['You can’t fix the signal by staring at the phone harder. Put it down. Water a plant.', 'If the energy is confusing, let the energy confuse somebody else for a while.', 'Sometimes the universe closes a door because the person inside was exhausting.', 'All that drama for free. At least a streaming service lets you skip the intro.'],
    tech: ['Technology is amazing. We used to do this in one step. Now we get to remember a password first.', 'The device is smart. The whole experience is deeply confused.', 'I don’t need it to be intelligent. I need it to work on Tuesday.', 'Turn it off and on again. Works on computers. Surprisingly decent for your day too.'],
    money: ['Everything costs more except my willingness to participate.', 'My money isn’t gone. It’s out there creating memories without me.', 'That price tag needs to take a deep breath and think about what it’s done.', 'I’m not broke. I’m practicing extremely minimalist ownership.'],
    daily: ['Some days the best response is a snack and a very long exhale.', 'That’s tomorrow’s problem wearing a fake mustache. I see you.', 'Life really said “side quest” when all you wanted was to go home.', 'Not every mess deserves your energy. Some messes are self-sufficient.'],
    food: ['That food has a backstory. Unfortunately nobody asked for the backstory.', 'I came here hungry. I’m leaving with questions. That’s a different service.', 'There’s cooking with love, and then there’s whatever happened here.', 'Sometimes dinner needs a second opinion. This one needs a whole committee.'],
  },
  steve: {
    work: ['Introducing Meeting Pro. All the inconvenience of a meeting, with none of the decisions. Remarkable.', 'We removed work-life balance. We think you’ll love the simplicity.', 'One more thing: the deadline was yesterday. We call it Time Backwards.', 'We’ve completely redesigned burnout. Thinner. Lighter. Always with you.'],
    dating: ['Introducing Closure. Sold separately. Compatibility with your situation is not guaranteed.', 'We believe connection should be seamless. That’s why we removed the connection.', 'This relationship has been discontinued. Support ended before you were informed.', 'It’s not ghosting. It’s a revolutionary reduction in notifications.'],
    tech: ['We took a problem that didn’t exist and made it beautifully impossible to ignore.', 'The feature you need is gone. But look how thin the device is.', 'This experience took courage. Specifically, the courage to ship it like this.', 'It just works. Provided you redefine both “just” and “works.”'],
    money: ['We believe everyone deserves access. Which is why access is sold separately.', 'The price is a feature. It tells people you paid the price.', 'Affordable was holding the design back. We made the difficult decision to remove it.', 'We’re excited to announce your wallet is now lighter than ever.'],
    daily: ['It used to take one step. Now it takes seven. But the animation between steps is exquisite.', 'This is our most personal inconvenience yet. Designed around you. Impossible to escape.', 'We’ve streamlined the experience by removing the part you enjoyed.', 'It isn’t broken. You’re experiencing it incorrectly.'],
    food: ['We removed the portion size. All that remains is pure experience.', 'Introducing Lunch Mini. It’s dinner pricing in a snack form factor.', 'The flavor is sold separately. A bold new direction for food.', 'We believe the plate should disappear into the experience. Unfortunately, so did the meal.'],
  },
  rock: {
    work: ['I wake up at 4 a.m. to get ahead. Somehow the emails are already awake. Respectfully: what the hell.', 'You know what builds character? Apparently this. I would like less character now.', 'We train hard. We stay focused. We still cannot find the attachment mentioned in the email.', 'The hardest rep is closing the laptop on time. Come on. One more. You’ve got this.'],
    dating: ['You cannot bench-press emotional unavailability. I have tried. The form is terrible.', 'Know your worth. Then add shipping. You’ve been carrying this entire situation.', 'Heartbreak is cardio I did not sign up for. Where is the cancellation form?', 'I respect the grind. I do not respect having to grind for a text back.'],
    tech: ['I can lift a car. I cannot convince this thing to connect to the printer. We all have limits.', 'This technology wants a fight. Fine. I’ve trained for years. It won on a technicality.', 'I tried brute force. Then patience. Then customer support. Brute force was the most helpful.', 'The real workout is remembering which password has the exclamation mark.'],
    money: ['Discipline. Dedication. Drive. None of these are accepted forms of payment at the grocery store.', 'I’m giving this budget 110%. The bank says that’s an overdraft.', 'I train six days a week and the cost of living is still gaining on me.', 'There is no cheat day for rent. I asked. The response was extremely unmotivational.'],
    daily: ['Not every battle needs a warrior. This one needs a nap and possibly a better system.', 'I’ve wrestled legends. This minor inconvenience is somehow my toughest opponent.', 'I believe in you. I do not believe this needed to be so difficult.', 'We rise. We grind. We spend forty minutes dealing with something that should take two.'],
    food: ['This was meant to fuel the workout. Now surviving it IS the workout.', 'My meal prep has entered its villain era. I was not consulted.', 'Protein: questionable. Disappointment: unlimited. Let’s call it a recovery day.', 'I count macros. This one counts as a setback.'],
  },
  oscar: {
    work: ['The modern office has perfected the art of making one feel busy and unnecessary at the same time.', 'How thoughtful of them to confuse your livelihood with your entire personality.', 'Nothing says “we value you” quite like a problem they have generously made yours.', 'A deadline is simply a wish someone else has decided you should suffer for.'],
    dating: ['One must admire the confidence of someone who brings so little and expects an audience.', 'The problem with potential is its rather consistent refusal to become anything else.', 'Some people are best enjoyed as a story you tell someone better.', 'An impressive demonstration of how absence can still be an inconvenience.'],
    tech: ['Progress is a wonderful thing. I look forward to being introduced to it.', 'We have taught machines to think, apparently without first establishing why we ourselves should bother.', 'How modern. A solution in search of someone patient enough to call it one.', 'The convenience is theoretical. The inconvenience appears to be fully operational.'],
    money: ['It is astonishing how expensive it has become to have absolutely nothing to show for it.', 'Luxury, apparently, is when the same disappointment arrives in a better bag.', 'A price so ambitious one feels obliged to applaud before declining.', 'I used to have disposable income. It appears the income has disposed of itself.'],
    daily: ['A beautifully unnecessary complication. Someone must have worked terribly hard on it.', 'The situation is not without charm. Unfortunately, I am without patience.', 'One expected very little. A mistake, apparently; even that was optimistic.', 'This would make an excellent anecdote if one did not have to experience it first.'],
    food: ['The meal had character. Regrettably, it was not a character I wished to know.', 'One appreciates ambition in a kitchen. One also appreciates lunch.', 'A bold interpretation of edible. The artist and I shall have to disagree.', 'They have mastered everything about dining except, perhaps, the food.'],
  },
  david: {
    work: ['Here, the manager performs an elaborate ritual called “circling back.” No progress is made. This is considered a success.', 'The worker signals distress. The organization responds with a branded water bottle. A fascinating survival strategy.', 'Observe the calendar. Once a rich habitat for actual work, it has been overtaken by an invasive species: meetings.', 'The human nods enthusiastically. Internally, it has left the ecosystem entirely.'],
    dating: ['The subject displays interest, then retreats for six business days. Scientists remain divided on the evolutionary advantage.', 'Here we witness an extraordinary courtship ritual: absolutely no communication, followed by “hey.”', 'The warning colors are vivid. Nonetheless, the human moves closer. A puzzling species.', 'The human checks its phone again. The phone, remarkably, has not developed a new answer.'],
    tech: ['The device announces it is smart. The human is now performing three additional tasks to accommodate it.', 'In a remarkable reversal, the human spends its afternoon caring for the machine that was meant to help it.', 'The loading circle continues its ancient dance. The human watches, helpless. Dinner grows cold.', 'The system requests proof of humanity. After the fifth traffic-light image, the human begins to question its own.'],
    money: ['The human opens its banking app. A brief silence follows. This is a defense mechanism.', 'In this harsh economic climate, the small treat has evolved into an apex predator.', 'The paycheck arrives. Within moments, a hungry ecosystem of subscriptions descends.', 'The human attempts to save. Unfortunately, the surrounding environment has other plans.'],
    daily: ['Observe: a simple task. Within minutes, it has attracted four new tasks. A thriving ecosystem.', 'The human had a plan. Nature, as ever, finds this amusing.', 'Faced with a minor obstacle, the human sighs with its entire body. A magnificent display.', 'The subject returns to its natural habitat: a chair, wondering how the day went so wrong.'],
    food: ['The creature studies its meal. The meal appears to study it back. Neither is comfortable.', 'In a bold evolutionary move, the restaurant has replaced nourishment with presentation.', 'The human follows the recipe precisely. The resulting specimen has never been observed in nature.', 'Food is essential to survival. This particular example appears to be testing the theory.'],
  },
};

export function categorize(topic: string): Category {
  const patterns: [Category, RegExp][] = [
    ['work', /\b(boss|job|work|office|meeting|email|coworker|colleague|manager|deadline|salary|promotion|career|company|raise)\b/i],
    ['dating', /\b(date|dating|boyfriend|girlfriend|relationship|ex|tinder|hinge|ghosted|ghosting|romance|wedding|crush|breakup)\b/i],
    ['tech', /\b(ai|app|apps|phone|wifi|wi-fi|printer|computer|software|update|password|laptop|internet|bluetooth|crypto|chatbot)\b/i],
    ['money', /\b(money|rent|landlord|price|paid|pay|broke|cost|costs|expensive|bank|budget|subscription|fee|bill|tip|dollars|\$\d+)\b/i],
    ['food', /\b(food|cook|cooking|recipe|meal|dinner|lunch|breakfast|coffee|restaurant|sandwich|pizza|eat|delivery|chef|fridge)\b/i],
  ];
  return patterns.find(([, re]) => re.test(topic))?.[0] ?? 'daily';
}
export function hash(s: string): number { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function cleanText(s: string): string { return s.replace(/\b(bloody|damn(?:ed)?|hell|shit(?:show|ty)?|fuck(?:ing|ed|er)?|bullshit)\b/gi, '…').replace(/ {2,}/g, ' '); }
export function validateTopic(input: string): string | null {
  if (input.trim().length < 8) return 'Give the cast a little more to work with — at least 8 characters.';
  if (input.trim().length > 500) return 'Keep your setup under 500 characters. The cast can handle the drama from there.';
  if (/(?:\b(?:kill|murder|hurt)\s+(?:myself|yourself|him|her|them)\b|\b(?:suicide|doxx?|home address)\b)/i.test(input)) return 'This cast is for everyday frustrations. Try a situation without threats, private details, or harm.';
  if (/\b(?:n[i1]gg[ae]r|fagg[o0]t|k[i1]ke|tr[a4]nn[yie])s?\b/i.test(input)) return 'Aim the joke at a frustrating situation, not someone’s identity.';
  return null;
}
const opener: Record<string, string[]> = {
  gordon: ['Right. Let’s inspect this disaster.', 'Oh, for the love of seasoning.', 'Who approved this service?', 'I have notes. None of them are compliments.'],
  elon: ['Concerning. Looking into it.', 'Big opportunity here.', 'This is a systems problem.', 'Hear me out.'],
  taylor: ['New era just dropped.', 'I have the receipts.', 'Okay, this is going in the vault.', 'Well, that’s the album title sorted.'],
  snoop: ['Okay, take a breath.', 'Let’s sit with that for a second.', 'Well. That happened.', 'See, this is what I mean.'],
  steve: ['We think you’re going to love this.', 'One more thing.', 'Let’s take a closer look.', 'We’ve reimagined everything.'],
  rock: ['Alright. Deep breath.', 'Let’s talk about the real challenge.', 'Stay strong. This is ridiculous.', 'Time to face the final boss.'],
  oscar: ['How exquisitely disappointing.', 'Well. That is certainly a choice.', 'One hesitates to applaud.', 'A most revealing development.'],
  david: ['And here we are.', 'Let us observe closely.', 'An extraordinary development.', 'The plot, as they say, thickens.'],
};
const SAVAGE: Record<string, string[]> = {
  gordon: ['Close the kitchen. We’re starting civilization again.', 'What an absolute shitshow. And not even a well-produced one.'],
  elon: ['Acquiring this problem for $44 billion. Immediately making it worse.', 'We’re putting the entire situation on a rocket. No return ticket.'],
  taylor: ['The diss track has a diss track.', 'I have enough material for a ten-year residency.'],
  snoop: ['Even my patience just put in its two weeks.', 'This deserves a professional sigh. From the diaphragm.'],
  steve: ['Apologies are not included in the box.', 'Emotional support dongle sold separately.'],
  rock: ['I’m bench-pressing my expectations straight into the floor.', 'I’m going back to bed. Tell absolutely nobody.'],
  oscar: ['I would offer constructive criticism, but one must first find something to construct.', 'A tragedy, if only it deserved the dignity of a plot.'],
  david: ['Extinction begins to make a certain administrative sense.', 'The species has survived ice ages. This, however, may be pushing it.'],
};
export function generateRoast(topic: string, ids: string[], tone: Tone, seed = Date.now(), clean = false): Roast {
  const error = validateTopic(topic); if (error) throw new Error(error);
  const cast = [...new Set(ids)].filter(id => PERSONAS.some(p => p.id === id)).slice(0, 3);
  if (!cast.length) throw new Error('Choose at least one character.');
  const category = categorize(topic);
  const posts = cast.map((id, i) => {
    const h = hash(topic.toLowerCase() + id + seed);
    const focused = situationLines(topic, id);
    const choices = focused ?? MATERIAL[id][category];
    const main = choices[h % choices.length];
    let text = (tone === 'gentle' ? '' : opener[id][(h >>> 4) % 4] + ' ') + main;
    if (tone === 'savage') text += ' ' + SAVAGE[id][(h >>> 6) % 2];
    if (clean || tone === 'gentle') text = cleanText(text);
    return { id: `${seed}-${id}-${i}`, personaId: id, text };
  });
  return { id: `roast-${seed}-${hash(topic + cast.join(''))}`, topic: topic.trim(), category, tone, posts, createdAt: Date.now(), source: 'instant' };
}
export function generateReply(input: string, personaId: string, roast: Roast, seed = Date.now(), clean = false): Reply {
  const error = validateTopic(input); if (error) throw new Error(error);
  const id = personaById(personaId).id;
  const category = categorize(input) === 'daily' ? roast.category : categorize(input);
  const h = hash(input + seed + id);
  const quote = input.length > 92 ? input.slice(0, 89).trimEnd() + '…' : input;
  const options = [...(situationLines(input, id) ?? []), ...MATERIAL[id][category]];
  const unused = options.filter(line => !roast.posts.some(p => p.text.includes(line)));
  const pool = unused.length ? unused : options;
  const body = `“${quote}” ${opener[id][(h >>> 4) % 4]} ${pool[h % pool.length]}`;
  return { id: `reply-${seed}`, personaId: id, text: clean || roast.tone === 'gentle' ? cleanText(body) : body };
}
