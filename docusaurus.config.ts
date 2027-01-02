import {readFileSync} from 'node:fs';
import {crc32} from 'node:zlib';
import {themes as prismThemes, type PrismTheme} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {scenes} from './apps/playground/src/scenes';
import {consentHeadScript, measurementIdFor} from './src/components/CookieConsent/headScript';
import {DISCUSSIONS, GITHUB, PLAYGROUND} from './src/data/links';
import navigation from './src/data/navigation.json';
import {SITE_REPOSITORY} from './src/data/siteRepository';

// Both sites use the same production stream on main. Cloudflare branch
// previews stay off even when a Worker has a measurement ID override.
const GA_MEASUREMENT_ID = measurementIdFor(process.env);

const editUrl = `https://github.com/${SITE_REPOSITORY}/tree/main/`;

// Retain the Prism presets' syntax groups, replacing low-contrast token colors.
function codeTheme(
  theme: PrismTheme,
  colors: Record<string, string>,
  backgroundColor = theme.plain.backgroundColor,
): PrismTheme {
  return {
    ...theme,
    plain: {...theme.plain, backgroundColor},
    styles: theme.styles.map(rule => {
      const color = rule.style.color && colors[rule.style.color];
      return color ? {...rule, style: {...rule.style, color}} : rule;
    }),
  };
}

const config: Config = {
  title: 'Mesozoic Labs',
  tagline: 'Building robots inspired by Mesozoic animals',
  favicon: `favicon.ico?v=${crc32(readFileSync('./static/favicon.ico')).toString(16)}`,

  // Production site URL - used for sitemap, canonical URLs, and social sharing
  url: navigation.website,
  baseUrl: '/',

  // cloudflare.config.ts treats addresses the same way.
  trailingSlash: false,

  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // Google Analytics with Consent Mode (basic).  The inline script sets all
  // four consent signals to denied before anything else and requests
  // gtag.js only once the visitor has accepted (see consentHeadScript), so
  // nothing reaches Google before consent; that is also why there is no
  // preconnect to googletagmanager.com.  A build without a measurement ID
  // gets no analytics script, and the cookie banner stays hidden.
  headTags: [
    {tagName: 'link', attributes: {rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png'}},
    ...(GA_MEASUREMENT_ID
      ? [{tagName: 'script', attributes: {}, innerHTML: consentHeadScript(GA_MEASUREMENT_ID)}]
      : []),
  ],

  clientModules: [
    './src/clientModules/accessibility.ts',
    './src/clientModules/frontPage.ts',
    './src/clientModules/journey.ts',
  ],

  plugins: [
    require.resolve('./plugins/animal-pages.cjs'),
    require.resolve('./plugins/share-cards.cjs'),
    // Run just after the classic theme's preference script, before any page content.
    () => ({
      name: 'playground-color-mode',
      injectHtmlTags: () => ({
        preBodyTags: [{tagName: 'script', innerHTML: readFileSync(require.resolve('./src/colorMode.js'), 'utf8')}],
      }),
    }),
  ],

  presets: [
    [
      'classic',
      {
        sitemap: {
          async createSitemapItems({defaultCreateSitemapItems, ...params}) {
            const pages = await defaultCreateSitemapItems(params);
            // Playground has its own Worker and keeps trailing slashes. Its first scene is canonical at /play/.
            return [...pages, ...scenes.map(({canonical}) => ({url: canonical}))];
          },
        },
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl,
        },
        blog: {
          blogTitle: 'Robotics and simulation blog',
          blogDescription:
            'Follow the Mesozoic Labs team as we train dinosaur models in MuJoCo, measure balance and work toward a walking Triceratops robot.',
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          editUrl,
        },
        theme: {
          customCss: [require.resolve('@fontsource-variable/mona-sans/standard.css'), './src/css/custom.css'],
        },
        // NOTE: the preset's `gtag` plugin is intentionally NOT used — it
        // loads gtag.js for every visitor and injects its gtag('config')
        // snippet before any siteConfig headTags.  GA is loaded manually
        // above (headTags) only after consent.  It counts page changes
        // inside the site by itself, as long as a setting in the GA account
        // stays on (see README.md), so a page_view sent from here would
        // count them twice.
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    navbar: {
      items: [
        ...navigation.items.map(item => {
          const position = 'right' as const;
          // Keep Playground in this tab. A label on an external link announces a new tab.
          if (item.playground) return {href: PLAYGROUND, html: item.label, target: '_self', position};
          if (!item.path) throw new Error(`Missing navigation path for ${item.label}`);
          return {
            to: item.path,
            label: item.label,
            position,
            className: item.mobileShortcut ? 'nav-animals' : undefined,
          };
        }),
        {type: 'custom-cookiePreferences', position: 'right'},
      ],
    },
    footer: {
      links: [
        {
          title: 'Explore',
          items: [
            {label: 'Animals', to: '/animals'},
            {label: 'Playground', to: PLAYGROUND, target: '_self'},
            {label: 'Blog', to: '/blog'},
          ],
        },
        {
          title: 'Project',
          items: [
            {label: 'The Robot', to: '/robot'},
            {label: 'Timeline', to: '/timeline'},
            {label: 'Docs', to: '/docs'},
            {label: 'GitHub', href: GITHUB},
          ],
        },
        {
          title: 'Community',
          items: [
            {label: 'Join in', to: '/collaborate'},
            {label: 'Discussions', href: DISCUSSIONS},
            {label: 'Contact', to: '/collaborate#contact'},
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Mesozoic Labs.`,
    },
    prism: {
      theme: codeTheme(prismThemes.github, {
        '#999988': '#546454',
        '#e3116c': '#b11056',
        '#36acaa': '#176664',
        '#00a4db': '#005d80',
        '#d73a49': '#ae2330',
      }),
      darkTheme: codeTheme(
        prismThemes.dracula,
        {
          'rgb(98, 114, 164)': '#a2b3e1',
          'rgb(255, 85, 85)': '#ff9090',
        },
        '#191b1d',
      ), // as --museum-panel in the dark theme
    },
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
