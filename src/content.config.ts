import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { site } from './site.config';

const sectionSlugs = site.sections.map((section) => section.slug);

/** One file per article: `src/content/articles/<slug>.md` or `.mdx`. */
const articles = defineCollection({
  loader: glob({ base: './src/content/articles', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) =>
    z.object({
      /** Headline. Also the <title>, unless it runs long (see Seo.astro). */
      title: z.string(),
      /** Optional display headline for the H1, when it should differ from the title tag. */
      heading: z.string().optional(),
      /** The standfirst under the headline. Also the meta description fallback. */
      dek: z.string(),
      /** Optional meta description. Falls back to the dek. */
      description: z.string().optional(),
      /** Must match a section slug in site.config.ts. */
      section: z.string().refine((value) => sectionSlugs.includes(value), {
        message: `section must be one of: ${sectionSlugs.join(', ')} (set in src/site.config.ts)`,
      }),
      /** One or more author ids (file names in src/content/authors/). */
      authors: z.array(reference('authors')).min(1),
      heroImage: image(),
      /** Alt text for the hero image. */
      heroAlt: z.string(),
      heroCaption: z.string().optional(),
      heroCredit: z.string().optional(),
      /** Featured stories appear in "In this issue"; the newest one is the cover story. */
      featured: z.boolean().default(false),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      noindex: z.boolean().default(false),
    }),
});

/** One file per contributor: `src/content/authors/<id>.md`. The body is the long bio. */
const authors = defineCollection({
  loader: glob({ base: './src/content/authors', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      /** Masthead role, e.g. "Technology editor". */
      role: z.string(),
      /** One-sentence bio for bylines and cards. */
      bio: z.string(),
      avatar: image(),
      /** Optional alt text for the avatar. "Portrait of {name}" without it. */
      avatarAlt: z.string().optional(),
      links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),
      /** Order on the masthead; lower comes first. */
      order: z.number().default(100),
    }),
});

/** Standalone pages such as About. */
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    heading: z.string().optional(),
    description: z.string().optional(),
    /** Use AboutPage schema for this page. */
    about: z.boolean().default(false),
    /** List the contributors (the masthead) after the text. */
    masthead: z.boolean().default(false),
    noindex: z.boolean().default(false),
  }),
});

export const collections = { articles, authors, pages };
