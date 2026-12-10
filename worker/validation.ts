import { CHANNELS, COMPANIES } from "../src/workplace/catalog";
import type { Draft, Mood } from "../src/workplace/types";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const isId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-zA-Z0-9-]{8,80}$/.test(id);
export function field(
  value: unknown,
  name: string,
  min: number,
  max: number,
): string {
  if (typeof value !== "string")
    throw new ApiError(400, `${name} is required.`);
  const text = value.trim().replace(/\r\n/g, "\n");
  if (text.length < min || text.length > max)
    throw new ApiError(400, `${name} needs ${min}–${max} characters.`);
  return text;
}
export function checkContent(text: string): void {
  if (
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text) ||
    /(?:\+?\d[\s().-]*){10,}/.test(text) ||
    /\b\d{1,5}\s+\w+(?:\s+\w+)?\s+(?:street|avenue|road|lane|drive|boulevard)\b/i.test(
      text,
    )
  )
    throw new ApiError(
      400,
      "Leave out contact details and addresses. Keep the story, lose the identifying details.",
    );
  if (
    /\b(?:kill|murder|hurt|shoot|stab)\s+(?:myself|yourself|him|her|them|you|my boss|my manager)\b|\b(?:doxx?|home address)\b/i.test(
      text,
    )
  )
    throw new ApiError(
      400,
      "Roast the situation without threats or private information.",
    );
  if (/\b(?:n[i1]gg[ae]r|fagg[o0]t|k[i1]ke|tr[a4]nn[yie])s?\b/i.test(text))
    throw new ApiError(
      400,
      "Keep the joke about work, not someone’s identity.",
    );
  if (
    /\b(?:my boss|my manager|my coworker)\s+(?:named|called)\s+[A-Z][a-z]+\s+[A-Z][a-z]+/.test(
      text,
    )
  )
    throw new ApiError(
      400,
      "Use “my boss” or “my coworker” instead of their full name.",
    );
}
export function validateDraft(value: Record<string, unknown>): Draft {
  if (!isId(value.id))
    throw new ApiError(
      400,
      "This draft needs a valid ID. Please reopen the composer.",
    );
  const title = field(value.title, "Title", 8, 140),
    body = field(value.body, "Story", 12, 2000);
  const company = typeof value.company === "string" ? value.company : "",
    channel = typeof value.channel === "string" ? value.channel : "";
  if (
    !COMPANIES.some((c) => c.id === company) ||
    !CHANNELS.some((c) => c.id === channel)
  )
    throw new ApiError(400, "Choose an available company topic and channel.");
  if (!["roast", "win", "confession"].includes(String(value.mood)))
    throw new ApiError(400, "Choose a post style.");
  const options = Array.isArray(value.options)
    ? value.options.map((x) => field(x, "Poll option", 1, 80))
    : [];
  if (
    options.length === 1 ||
    options.length > 4 ||
    new Set(options.map((x) => x.toLowerCase())).size !== options.length
  )
    throw new ApiError(400, "A poll needs 2–4 different answers.");
  checkContent([title, body, ...options].join("\n"));
  return {
    id: value.id,
    title,
    body,
    company,
    channel,
    mood: channel === "wins" ? "win" : (value.mood as Mood),
    options,
  };
}
