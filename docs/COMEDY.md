# Writing for the Heckle timeline

Heckle should read like a feed worth sending to a friend: a recognizable irritation, a character with a flaw, and a last detail that changes the meaning. The character can be the idiot. Profanity is seasoning; it cannot rescue a missing joke.

This revision replaces assembled introductions, category metaphors, and generic “savage” endings with complete, edited jokes. The interface stays simple so the writing does the work.

## What we studied

The sources below informed the editing decisions. The app's material is original: we did not import their jokes, scrape their feeds into a training set, or present invented posts as real statements by public figures.

| Source | Useful lesson | Decision in Heckle |
| --- | --- | --- |
| [The Onion editor Joe Randazzo, Big Think](https://bigthink.com/videos/big-think-interview-with-joe-randazzo/) | Straight delivery can make an absurd premise stronger; conspicuous comic wording can weaken it. | Remove stock greetings and the extra sentence explaining how ridiculous something is. |
| [The Onion writer Jocelyn Richard, Johns Hopkins](https://hub.jhu.edu/2014/02/26/the-onion-jocelyn-richard/) | The angle and presentation of an event matter, and writing benefits from selection and revision. | Give the same frustration several different angles instead of swapping adjectives. |
| [ClickHole writer Adam Levine, UChicago Magazine](https://mag.uchicago.edu/arts-humanities/how-one-uchicago-alum-turned-lols) | Absurdity works when the premise has an internal logic that can develop. | Escalate a real detail, such as a missing cancel button, into a character's confident business decision. |
| [The Onion and ClickHole, Freethink](https://www.freethink.com/culture/how-the-internet-changed-news-according-to-the-onion) | A familiar publishing form can carry the parody; delivery and length are part of the joke. | Keep the timeline plain, with short posts and no promotional wrapper around every punchline. |
| [dril profile, The Ringer](https://www.theringer.com/2023/04/12/tech/dril-twitter-interview-profile-identity) | A recurring character and worldview can be more distinctive than a succession of isolated quips. | Define each character's blind spot. Elon Miff's attempted solution often exposes his own incentives. |
| [Wendy's Roast Day 2021 examples](https://www.wendys.com/index.php/blog/wendys-spiciest-roasts-from-roast-day-2021) | Short, situational replies can turn a concrete detail into the entire joke. | Prefer a rotating tip tablet or a missing ink cartridge to a vague complaint about modern life. |
| [Wendy's Roast Day 2023](https://www.wendys.com/blog/wendysr-square-deal-blog/national-roast-day-2023-wendys-roasts-again) | Roasting is an interaction with a participating audience. This is the brand's own account of its campaign. | Visitors choose a situation and the cast; the replies target that frustration. |
| [Ryanair's Michael Corcoran, Social Creatures](https://sproutsocial.com/insights/podcasts/socialcreatures/ryanair-social-media-marketing/) | A brand's self-awareness and willingness to acknowledge its flaws help establish a consistent voice. | Let the confident founder, product presenter, and strongman lose face themselves. |
| [Duolingo's Zaria Parvez, NZ Marketing](https://nzmarketingmag.co.nz/obsess-over-comments-says-zaria-parvez/) | A character develops through continuing interactions and audience responses; excessive polish can work against it. | Add eight cast conversations whose replies respond to one another, plus economical, conversational voices. |
| [Work posts, FunnyTweeter](https://www.funnytweeter.com/funny-tweets/work/) and [dating posts](https://www.funnytweeter.com/funny-tweets/dating/) | These curated examples show compact dialogue, reversals, and self-owns built around recognizable behavior. They are inspiration for forms, not verified performance rankings. | Use specific evidence, a small status reversal, or a confession. Do not add a moral or encouragement afterward. |
| [Gordon Ramsay's Twitter replies, TIME](https://time.com/4677008/gordon-ramsay-twitter-diss/) | Reactions to a specific submitted object are more grounded than free-floating abuse. | The fictional chef applies a concrete kitchen standard to the user's situation; no copied catchphrases. |
| [Berger and Milkman, “What Makes Online Content Viral?”](https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf) | Research on news sharing connects emotional arousal with sharing behavior. Its setting is not today's X feed, and it does not establish a formula for viral jokes. | Optimize for an immediate reaction and an easy sharing action. Do not claim that sharper jokes guarantee distribution. |

## Eight voices, eight comic flaws

| Character | Comic mechanism | Avoid |
| --- | --- | --- |
| Gordon Rantsay | Restaurant standards applied to a tiny everyday failure | A shouted greeting followed by a generic insult |
| Elon Miff | Confident solution reveals that he created the problem | Random rocket words attached to any topic |
| Taylor Thrift | Suspiciously specific emotional evidence; petty, self-aware conclusions | Calling every inconvenience an album or an era |
| Snoop Fog | Calmly opting out of an absurd demand | A pep talk or stereotyped dialect |
| Steve NoJobs | Sincerely selling a worse experience | Starting every line with “Introducing” |
| The Pebble | Physical confidence defeated by mundane administration | Motivational advice after the joke |
| Oscar Mild | Polite observation exposes vanity or hypocrisy | Long strings of ornate synonyms |
| David Attenbruh | Precise human behavior described as a scientific discovery | Reusing “Here we observe” as the whole voice |

Examples from the new, original material:

> **Elon Miff:** We put AI in the toaster. It now explains why the bread is still bread.

> **Taylor Thrift:** he said he’s bad at texting. then sent 900 words about crypto. apparently i’m not a growth sector.

> **David Attenbruh:** The human types “haha no worries.” Its jaw now exerts enough pressure to open a coconut.

A conversation should add a new move, not three versions of the same complaint:

> **Elon Miff:** Our AI turns a sentence into an email. The other person’s AI turns the email back into a sentence.
>
> **Steve NoJobs:** We charge for both directions.
>
> **David Attenbruh:** Two machines have exchanged invoices. The humans consider this a productive afternoon.

## Editing rules

1. Identify one observable detail. A price, a button, an exact message, an object, or a physical action is useful.
2. Choose the character's wrong interpretation or self-serving response.
3. Write one turn: a reversal, escalation, exposed incentive, literal reading, or self-own.
4. Put the strongest detail at the end. Cut the explanation after it.
5. Read it without the prompt. If it needs context, keep that context visible when sharing.
6. Read several posts by the same character together. Remove repeated openings, metaphors, and rhythms.
7. Leave controls and error messages understandable. Not every button needs to perform comedy.

## Implementation

- `src/scenarios.ts`: 16 scenes, four complete jokes for each of eight characters: 512 lines. Gentle uses the first two; Savage uses the sharper two; Spicy uses all four. These are editorial distinctions, not a claim that every person finds the same line harsher.
- `src/material.ts`: 96 broader fallback lines across six categories. Fallback topics have less tailored material and less tone variation.
- `src/editorial.ts`: 32 individual posts and eight three-character conversations, or 40 feed items / 56 character posts.
- `src/editorial-archive.ts`: previous editorial IDs and text, retained for existing bookmarks and links.
- `src/engine.ts`: specific scenes take priority over broad categories; real prices are preserved where the material uses a price. Creation uses unseen material first, then the least recently seen eligible line. The library is finite.
- Replies prioritize a recognized new situation; vague replies retain the original scene. After exhausting a scene, replies can use broader category material. Instant mode does not understand arbitrary conversation like a language model.
- The optional local model receives the new voice guidance and a compact writing brief. Boilerplate, overlong, failed, or rejected output falls back to the written material. This is a reliability check, not an automated humor judge.
- An individual character reply can be shared as a link, text, or a quote-first PNG. The relevant prompt and explicit parody attribution travel with it. A quoted follow-up uses the preceding visitor message as context. Whole-thread sharing remains available.

## What the checks can and cannot establish

Automated checks cover complete material, length, scenario ambiguity, prices, rotation, tone selection, reply context, old bookmarks, sharing, and AI fallback. Browser checks cover whether a visitor can actually create, reply, and share.

Neither check proves that a joke is funny or will spread. That requires people reading, choosing, and sharing it. There are no invented popularity numbers or analytics in this release. A useful next editorial pass would use voluntarily supplied favorite and least-favorite posts, not claim virality from the size of the joke library.
