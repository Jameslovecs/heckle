import type { Company, Channel } from "./types";
export const COMPANIES: Company[] = [
  {
    id: "everywhere",
    name: "Every workplace",
    initials: "ew",
    color: "#59616b",
    description: "Same circus. Different email signature.",
  },
  {
    id: "google",
    name: "Google",
    initials: "G",
    color: "#4285f4",
    description: "The answer may be in another document.",
  },
  {
    id: "amazon",
    name: "Amazon",
    initials: "a",
    color: "#d57808",
    description: "Delivering opinions. No Prime required.",
  },
  {
    id: "meta",
    name: "Meta",
    initials: "m",
    color: "#0866ff",
    description: "Move fast. Mute the group chat.",
  },
  {
    id: "microsoft",
    name: "Microsoft",
    initials: "MS",
    color: "#087b58",
    description: "This conversation could have been a Teams reaction.",
  },
  {
    id: "apple",
    name: "Apple",
    initials: "A",
    color: "#52525b",
    description: "One more thing. Then we can go home.",
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    initials: "N",
    color: "#58880b",
    description: "High-performance computing. Low-performance Mondays.",
  },
  {
    id: "openai",
    name: "OpenAI",
    initials: "o",
    color: "#2a7566",
    description: "Can the model take this meeting for us?",
  },
  {
    id: "netflix",
    name: "Netflix",
    initials: "N",
    color: "#d72c33",
    description: "Are you still working?",
  },
  {
    id: "salesforce",
    name: "Salesforce",
    initials: "sf",
    color: "#1689c6",
    description: "A single source of truth. Several tabs of confusion.",
  },
  {
    id: "bytedance",
    name: "ByteDance",
    initials: "bd",
    color: "#7253d8",
    description: "Just one more scroll before the stand-up.",
  },
  {
    id: "startups",
    name: "Startups",
    initials: "s",
    color: "#dd6538",
    description: "Stealth mode. Including the business model.",
  },
  {
    id: "other",
    name: "Other companies",
    initials: "+",
    color: "#75808b",
    description: "Your employer may be niche. The meeting is universal.",
  },
];
export const CHANNELS: Channel[] = [
  {
    id: "boss",
    name: "Boss stories",
    description: "Management decisions. Comedic consequences.",
    icon: "briefcase",
  },
  {
    id: "meetings",
    name: "Meeting hell",
    description: "Could this entire channel have been an email?",
    icon: "calendar",
  },
  {
    id: "culture",
    name: "Corporate nonsense",
    description: "The perks, the slogans, the mandatory fun.",
    icon: "coffee",
  },
  {
    id: "money",
    name: "Payday feelings",
    description: "Compensation for emotional damage, pending.",
    icon: "wallet",
  },
  {
    id: "tech",
    name: "Tech broke again",
    description: "The tools are also having a day.",
    icon: "monitor",
  },
  {
    id: "remote",
    name: "Office & remote",
    description: "Commuting from one absurdity to another.",
    icon: "home",
  },
  {
    id: "wins",
    name: "Small wins",
    description: "Tiny victories. Unreasonably loud applause.",
    icon: "party",
  },
];
export const companyById = (id: string) =>
  COMPANIES.find((c) => c.id === id) ?? COMPANIES[0];
export const channelById = (id: string) =>
  CHANNELS.find((c) => c.id === id) ?? CHANNELS[0];
export const MOODS = [
  { id: "roast", label: "A little roast", hint: "Find the absurd part." },
  {
    id: "confession",
    label: "Office confession",
    hint: "We have all been there.",
  },
  { id: "win", label: "Small win", hint: "Let us over-celebrate." },
] as const;
export const REACTIONS = [
  { id: "laugh", label: "Made me laugh", short: "Ha!" },
  { id: "same", label: "Same here", short: "Same" },
  { id: "cheer", label: "You got this", short: "Cheers" },
] as const;
export const PROMPTS = [
  {
    title: "My manager, as a push notification",
    body: "“Storage almost full.” Except the storage is my calendar.",
    channel: "boss",
    mood: "roast",
  },
  {
    title: "The meeting that finally became an email",
    body: "They cancelled the call and sent three bullet points. I am nominating those bullet points for leadership.",
    channel: "wins",
    mood: "win",
  },
  {
    title: "An honest out-of-office message",
    body: "I am away from my desk and, briefly, my personality as an employee.",
    channel: "remote",
    mood: "confession",
  },
  {
    title: "A tiny win that deserves too much applause",
    body: "Today I finally…",
    channel: "wins",
    mood: "win",
  },
  {
    title: "Describe your week as a product review",
    body: "Two stars. Good coffee. Confusing plot. Too many recurring characters.",
    channel: "culture",
    mood: "roast",
  },
  {
    title: "The weirdest thing we called “urgent”",
    body: "The email signature font. The font was apparently a business emergency.",
    channel: "boss",
    mood: "roast",
  },
] as const;
export const TRANSLATIONS = [
  {
    phrase: "Let’s circle back",
    meaning:
      "We have successfully converted a decision into another calendar invitation.",
    tags: /circle back|revisit|touch base/i,
  },
  {
    phrase: "We’re a family",
    meaning:
      "You will inherit responsibilities. The equity is staying with the parents.",
    tags: /family|families/i,
  },
  {
    phrase: "Take ownership",
    meaning: "You may now be blamed with considerably less supervision.",
    tags: /ownership|own this|own it/i,
  },
  {
    phrase: "Quick sync?",
    meaning: "I have one question and a spectacular lack of faith in typing.",
    tags: /quick|sync|15 minutes/i,
  },
  {
    phrase: "Be more visible",
    meaning:
      "The work is complete. Please begin the separate project of announcing the work.",
    tags: /visib|exposure/i,
  },
  {
    phrase: "We value work-life balance",
    meaning: "Please balance these two jobs within your one life.",
    tags: /work.life|balance/i,
  },
  {
    phrase: "Do more with less",
    meaning: "The spreadsheet has discovered magic. You will perform it.",
    tags: /more with less|lean|headcount/i,
  },
  {
    phrase: "Competitive salary",
    meaning:
      "The salary is competing with your rent. Your rent is training harder.",
    tags: /salary|compensation|competitive/i,
  },
  {
    phrase: "Optional team event",
    meaning:
      "Attendance is optional. Explaining your absence is a group activity.",
    tags: /optional|team event|bonding/i,
  },
  {
    phrase: "Exciting new direction",
    meaning: "The old direction is still due Friday.",
    tags: /direction|pivot|strategy|priorit/i,
  },
  {
    phrase: "Can you put that in a deck?",
    meaning:
      "I understand the idea. I would now like to understand it horizontally.",
    tags: /deck|slide|powerpoint/i,
  },
  {
    phrase: "No action needed",
    meaning:
      "A rare and beautiful email. Protect it. Show it to future generations.",
    tags: /no action|fyi|no need/i,
  },
];
export function translateCorporate(input: string) {
  return TRANSLATIONS.find((t) => t.tags.test(input));
}
