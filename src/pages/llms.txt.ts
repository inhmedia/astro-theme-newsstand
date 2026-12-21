/**
 * llms.txt: a plain-text map of the site for language models
 * (https://llmstxt.org). Sections, then every story with its dek.
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getArticles, getAuthors, getSection } from '../lib/content';
import { absolute, paths } from '../lib/urls';
import { site } from '../site.config';

export const GET: APIRoute = async ({ site: origin }) => {
  const url = (path: string) => absolute(path, origin ?? site.url);
  const articles = (await getArticles()).filter((article) => !article.data.noindex);
  const authors = await getAuthors();
  const pages = (await getCollection('pages')).filter((page) => !page.data.noindex);

  const lines = [`# ${site.title}`, '', `> ${site.description}`, ''];

  for (const section of site.sections) {
    const inSection = articles.filter((article) => article.data.section === section.slug);
    if (!inSection.length) continue;
    lines.push(`## ${section.name}`, '', section.description, '');
    for (const article of inSection) {
      lines.push(`- [${article.data.title}](${url(paths.article(article))}): ${article.data.dek}`);
    }
    lines.push('');
  }

  lines.push('## Contributors', '');
  for (const author of authors) {
    lines.push(`- [${author.data.name}](${url(paths.author(author))}): ${author.data.role}. ${author.data.bio}`);
  }
  lines.push('');

  lines.push('## Optional', '');
  for (const page of pages) {
    lines.push(`- [${page.data.title}](${url(`/${page.id}/`)})${page.data.description ? `: ${page.data.description}` : ''}`);
  }
  lines.push(`- [RSS feed](${url(paths.feed())}): every story, newest first`);
  for (const section of site.sections) {
    if (articles.some((article) => getSection(article.data.section) === section)) {
      lines.push(`- [${section.name} RSS feed](${url(paths.sectionFeed(section))})`);
    }
  }
  lines.push('');

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
