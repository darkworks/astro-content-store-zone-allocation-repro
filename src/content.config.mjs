import { defineCollection } from 'astro:content';

// 1,400 entries of 100,000 Devanagari characters each: about 140 million two-byte characters in the data store,
// just over the 134,217,726 that V8's JSON.stringify fast path can take before it aborts (nodejs/node#66489).
// Any non-Latin-1 text is two-byte; a real multilingual site reaches this size with translated pages.
const ENTRIES = Number(process.env.ENTRIES ?? 1400);
const CHARS = 100_000;

const pages = defineCollection({
  // every entry's text is different: the store's serializer writes a repeated value only once
  loader: () => Array.from({ length: ENTRIES }, (_, i) => ({ id: `page-${i}`, text: `${i} ${'ह'.repeat(CHARS)}` })),
});

export const collections = { pages };
