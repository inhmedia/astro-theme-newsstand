/**
 * JSON-LD helpers. Every node gets a stable `@id` so the graph links up:
 * WebSite → Organization (publisher) → WebPage → NewsArticle → Person.
 * Person nodes use the author page URL, so an article's author `@id`
 * resolves to the full Person on that author's page.
 */
import { site } from '../site.config';
import { absolute, paths } from './urls';

type Node = Record<string, unknown>;

export const ids = {
  website: (origin: URL | string) => `${absolute('/', origin)}#website`,
  organization: (origin: URL | string) => `${absolute('/', origin)}#organization`,
  person: (authorId: string, origin: URL | string) => `${absolute(paths.author(authorId), origin)}#person`,
  webpage: (canonical: string) => `${canonical}#webpage`,
  article: (canonical: string) => `${canonical}#article`,
  breadcrumb: (canonical: string) => `${canonical}#breadcrumb`,
};

export function websiteNode(origin: URL | string): Node {
  return {
    '@type': 'WebSite',
    '@id': ids.website(origin),
    url: absolute('/', origin),
    name: site.title,
    description: site.description,
    inLanguage: site.locale,
    publisher: { '@id': ids.organization(origin) },
  };
}

export function organizationNode(origin: URL | string): Node {
  return {
    '@type': 'NewsMediaOrganization',
    '@id': ids.organization(origin),
    name: site.organization.name,
    url: site.organization.url ?? absolute('/', origin),
    logo: {
      '@type': 'ImageObject',
      url: absolute(site.organization.logo, origin),
    },
    ...(site.social.length ? { sameAs: site.social.map((link) => link.href) } : {}),
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbNode(canonical: string, crumbs: Crumb[], origin: URL | string): Node {
  return {
    '@type': 'BreadcrumbList',
    '@id': ids.breadcrumb(canonical),
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absolute(crumb.path, origin),
    })),
  };
}

export interface PersonInput {
  id: string;
  name: string;
  role?: string;
  bio?: string;
  image?: string;
  links?: { href: string }[];
}

/** Full Person node (author pages) or a short reference with name and url (articles). */
export function personNode(person: PersonInput, origin: URL | string, full = false): Node {
  const node: Node = {
    '@type': 'Person',
    '@id': ids.person(person.id, origin),
    name: person.name,
    url: absolute(paths.author(person.id), origin),
  };
  if (!full) return node;
  return {
    ...node,
    ...(person.role ? { jobTitle: person.role } : {}),
    ...(person.bio ? { description: person.bio } : {}),
    ...(person.image ? { image: person.image } : {}),
    ...(person.links?.length ? { sameAs: person.links.map((link) => link.href) } : {}),
    worksFor: { '@id': ids.organization(origin) },
  };
}
