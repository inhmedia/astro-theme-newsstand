/**
 * Content queries shared by the pages. The home page's discovery surfaces
 * (cover story, In this issue, latest, section rails, contributors) are
 * all cut from the same sorted list here.
 */
import { type CollectionEntry, getCollection, getEntries } from 'astro:content';
import { type Section, site } from '../site.config';

export type Article = CollectionEntry<'articles'>;
export type Author = CollectionEntry<'authors'>;

const byNewest = (a: Article, b: Article) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

/** All articles, newest first. */
export async function getArticles(): Promise<Article[]> {
  const articles = await getCollection('articles');
  for (const article of articles) {
    if (/^\d+$/.test(article.id)) {
      throw new Error(
        `Article "${article.id}" has a numeric slug, which would collide with section page numbers. Rename the file.`,
      );
    }
  }
  return articles.sort(byNewest);
}

/** All authors in masthead order. */
export async function getAuthors(): Promise<Author[]> {
  const authors = await getCollection('authors');
  return authors.sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
}

export async function getArticleAuthors(article: Article): Promise<Author[]> {
  return getEntries(article.data.authors);
}

export function getSection(slug: string): Section {
  const section = site.sections.find((item) => item.slug === slug);
  if (!section) throw new Error(`Unknown section "${slug}". Add it to sections in src/site.config.ts.`);
  return section;
}

/** Byline data for a list of articles, fetched once. */
export async function bylines(articles: Article[]): Promise<Map<string, Author[]>> {
  const map = new Map<string, Author[]>();
  await Promise.all(articles.map(async (article) => map.set(article.id, await getArticleAuthors(article))));
  return map;
}

/** Everything the home page shows, without repeating stories in the top band. */
export async function getFrontPage() {
  const articles = await getArticles();
  const featured = articles.filter((article) => article.data.featured);
  const cover = featured[0] ?? articles[0];
  const rest = articles.filter((article) => article !== cover);

  // "In this issue": the other featured stories, topped up with the newest if there are too few.
  const issue = featured.filter((article) => article !== cover).slice(0, 4);
  for (const article of rest) {
    if (issue.length >= 3) break;
    if (!issue.includes(article)) issue.push(article);
  }

  const shown = new Set([cover, ...issue]);
  const latest = rest.filter((article) => !shown.has(article)).slice(0, 6);

  const rails = site.sections
    .map((section) => ({
      section,
      articles: rest.filter((article) => article.data.section === section.slug).slice(0, 3),
    }))
    .filter((rail) => rail.articles.length > 0);

  return { articles, cover, issue, latest, rails };
}
