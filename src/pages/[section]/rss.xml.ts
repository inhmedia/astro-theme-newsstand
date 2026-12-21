import rss from '@astrojs/rss';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getArticles } from '../../lib/content';
import { absolute, paths } from '../../lib/urls';
import { type Section, site } from '../../site.config';

export const getStaticPaths = (() =>
  site.sections.map((section) => ({ params: { section: section.slug }, props: { section } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ section: Section }> = async ({ props, site: origin }) => {
  const { section } = props;
  const articles = (await getArticles()).filter((article) => article.data.section === section.slug);
  return rss({
    title: `${site.title}: ${section.name}`,
    description: section.description,
    site: absolute(paths.section(section), origin ?? site.url),
    trailingSlash: false,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description ?? article.data.dek,
      pubDate: article.data.pubDate,
      link: absolute(paths.article(article), origin ?? site.url),
      categories: [section.name],
    })),
    customData: `<language>${site.locale}</language>`,
  });
};
