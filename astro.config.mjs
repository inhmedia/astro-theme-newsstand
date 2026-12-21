// @ts-check
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import { baseLinks, pathWithoutBase, readBase } from './src/lib/base-links.mjs';
import { scrollableTables } from './src/lib/scrollable-tables.mjs';
import { site } from './src/site.config.ts';

/**
 * Pages whose frontmatter sets `noindex: true` stay out of the sitemap.
 * The sitemap integration only sees URLs, so we read the frontmatter here.
 */
function noindexPaths() {
  const paths = new Set();
  const scan = (/** @type {string} */ dir, /** @type {(id: string, fm: string) => string | null} */ toPath) => {
    let files = [];
    try {
      files = readdirSync(dir);
    } catch {
      return;
    }
    for (const file of files) {
      if (!/\.mdx?$/.test(file)) continue;
      const source = readFileSync(join(dir, file), 'utf8');
      const fm = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
      if (!/^noindex:\s*true\s*$/m.test(fm)) continue;
      const id = fm.match(/^slug:\s*['"]?([^'"\s]+)/m)?.[1] ?? file.replace(/\.mdx?$/, '').toLowerCase();
      const path = toPath(id, fm);
      if (path) paths.add(path);
    }
  };
  scan('./src/content/articles', (id, fm) => {
    const section = fm.match(/^section:\s*['"]?([\w-]+)/m)?.[1];
    return section ? `/${section}/${id}/` : null;
  });
  scan('./src/content/pages', (id) => `/${id}/`);
  return paths;
}

const excluded = noindexPaths();

// https://astro.build/config
export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  markdown: {
    processor: satteri({ hastPlugins: [baseLinks, scrollableTables] }),
  },
  integrations: [
    readBase,
    mdx(),
    sitemap({
      filter: (page) => !excluded.has(pathWithoutBase(page)),
    }),
  ],
  fonts: [
    {
      // Variable Archivo with its width axis (62–125), so one file serves
      // both the condensed headlines and the normal-width interface text.
      provider: fontProviders.fontsource(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      weights: ['100 900'],
      styles: ['normal'],
      stretch: '62% 125%',
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Source Serif 4',
      cssVariable: '--font-source-serif',
      weights: ['200 900'],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['serif'],
    },
  ],
});
