import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getArticles, getSection } from '../lib/content';
import { absolute, paths } from '../lib/urls';
import { site } from '../site.config';

export const GET: APIRoute = async ({ site: origin }) => {
  const articles = await getArticles();
  return rss({
    title: site.title,
    description: site.description,
    site: absolute(paths.home(), origin ?? site.url),
    trailingSlash: false,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description ?? article.data.dek,
      pubDate: article.data.pubDate,
      link: absolute(paths.article(article), origin ?? site.url),
      categories: [getSection(article.data.section).name],
    })),
    customData: `<language>${site.locale}</language>`,
  });
};
