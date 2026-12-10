import { cleanText, validateTopic } from './engine';
import type { Roast, Reply } from './types';

export async function completeAIThread(base: Roast, generate: (post: Reply) => Promise<string>, clean: boolean, onProgress?: (current: number, total: number) => void): Promise<Roast> {
  const posts: Reply[] = [];
  let generated = 0;
  for (let i = 0; i < base.posts.length; i++) {
    const original = base.posts[i];
    onProgress?.(i + 1, base.posts.length);
    try {
      let text = (await generate(original)).trim().replace(/^['"]|['"]$/g, '');
      const boilerplate = /^(?:as an? (?:ai|language model)|i (?:can(?:not|’t|'t)|am unable to)|(?:sure[!,.:]?\s*)?here(?:’s|'s| is) (?:a|your)|(?:roast|punchline|explanation):)/i;
      if (text.length < 20 || text.length > 420 || boilerplate.test(text) || validateTopic(text)) throw new Error('Unusable local model output.');
      if (clean || base.tone === 'gentle') text = cleanText(text);
      posts.push({ ...original, text, origin: 'ai' });
      generated++;
    } catch {
      // Preserve good replies and use a disclosed, already-validated Instant fallback.
      posts.push({ ...original, origin: 'instant' });
    }
  }
  return { ...base, posts, source: generated === posts.length ? 'ai' : generated > 0 ? 'mixed' : 'instant', fallback: generated < posts.length };
}
