/**
 * Newsstand — site settings.
 *
 * Everything a publisher changes lives here: the publication's name, the
 * issue line in the masthead, the sections, the newsletter form and the
 * footer credit. Articles and authors live in `src/content/`.
 */

/** Section tab colours map to tokens in `src/styles/tokens.css`. */
export type SectionTab = 1 | 2 | 3;

export interface Section {
  /** URL segment and the value articles use in their `section` field. */
  slug: string;
  /** Display name, used in the nav, tabs and page titles. */
  name: string;
  /** One or two sentences, shown on the section page and in meta tags. */
  description: string;
  /**
   * Which of the three section colours (`--color-tab-1/2/3`) the tab uses.
   * Leave it out and the tab is set in ink.
   */
  tab?: SectionTab;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  /** Publication name. Used in the masthead, title tags and feeds. */
  title: string;
  /** Short line under the masthead wordmark. */
  tagline: string;
  /** Default meta description. */
  description: string;
  /** Production URL, no trailing slash. Also set in astro.config.mjs via this file. */
  url: string;
  /** BCP 47 locale for dates, e.g. "en-US" or "en-GB". */
  locale: string;
  /** Default byline for pages that aren't articles (the editor, usually). */
  author: { name: string; url?: string };
  /** The publisher. Emitted as Organization in JSON-LD. */
  organization: { name: string; logo: string; url?: string };
  /**
   * The issue line printed in the masthead. Set to `null` to hide it.
   * Change it each issue, or keep a standing line ("Published weekly").
   */
  issue: { volume?: string; number?: string; label: string } | null;
  /** Sections, in nav order. Each gets a paginated page and its own feed. */
  sections: Section[];
  /** Extra links after the sections in the masthead nav. */
  nav: NavLink[];
  /** Profiles listed in the footer and in Organization `sameAs`. */
  social: NavLink[];
  /** Newsletter block on the home page. */
  newsletter: {
    enabled: boolean;
    title: string;
    blurb: string;
    /**
     * Form action URL from your email provider. Leave it empty and the form
     * renders in demo mode: it validates the address but submits nowhere.
     */
    action: string;
    method: 'post' | 'get';
    /** Name attribute of the email field your provider expects. */
    emailName: string;
    buttonLabel: string;
    /** Optional small print under a connected form, e.g. how often you write. */
    note?: string;
  };
  /** Articles per page on section pages. */
  pageSize: number;
  /** The footer colophon: a sentence or two about who publishes the magazine and how. */
  colophon: string;
  /** Default Open Graph image (1200×630) in `public/`, and its alt text. */
  defaultImage: { src: string; alt: string };
  /** Footer credit: "Theme: Newsstand by PixelRaider". Set to false to remove it. */
  credit: boolean;
}

export const site: SiteConfig = {
  title: 'Copperline',
  tagline: 'Culture and technology from the Halvern Valley',
  description:
    'An independent magazine about the people, places and machines of the Halvern Valley: its music halls and repair benches, bus routes and back rooms.',
  url: 'https://newsstand.pixelraider.com',
  locale: 'en-US',
  author: { name: 'Odile Marsh', url: '/authors/odile-marsh/' },
  organization: { name: 'Copperline', logo: '/logo.png' },
  issue: { volume: 'Vol. 4', number: 'No. 11', label: 'Winter 2026' },
  sections: [
    {
      slug: 'culture',
      name: 'Culture',
      description: 'Film, music, print and the rooms they happen in, from the valley’s stages to its back rooms.',
      tab: 1,
    },
    {
      slug: 'technology',
      name: 'Technology',
      description: 'The machines the valley runs on, and the people who keep them working.',
      tab: 2,
    },
    {
      slug: 'city',
      name: 'City',
      description: 'Streets, buildings, buses and the decisions that shape them.',
      tab: 3,
    },
    {
      slug: 'essays',
      name: 'Essays',
      description: 'Longer arguments from our writers and readers.',
    },
  ],
  nav: [{ label: 'About', href: '/about/' }],
  social: [
    // { label: 'Mastodon', href: 'https://example.social/@copperline' },
  ],
  newsletter: {
    enabled: true,
    title: 'The Copperline Letter',
    blurb: 'A short note from the editors each Friday: what we published, what we’re reporting, and one thing worth leaving the house for.',
    action: '',
    method: 'post',
    emailName: 'email',
    buttonLabel: 'Subscribe',
  },
  pageSize: 4,
  colophon:
    'Copperline is an independent magazine published in the Halvern Valley. Headlines are set in Archivo, condensed; text in Source Serif 4. Illustrations by the Copperline Studio.',
  defaultImage: {
    src: '/og-default.png',
    alt: 'Geometric cover art in signal red, ink and paper tones',
  },
  credit: true,
};
