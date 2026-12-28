import {themes as prismThemes, type PrismTheme} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {borrowedPages, guidePlugins, parseFrontMatter} from './plugins/build-guides.cjs';
import {consentHeadScript, measurementIdFor} from './src/components/CookieConsent/headScript';
import {BUILDS, DISCUSSIONS, GITHUB, PLAYGROUND, ROBOT_LICENSES} from './src/data/links';
import {SITE_REPOSITORY} from './src/data/siteRepository';

// Google Analytics measurement ID, or null for a build without analytics:
// GA_MEASUREMENT_ID if set, else the production ID only when Cloudflare
// builds the main branch (see measurementIdFor).
const GA_MEASUREMENT_ID = measurementIdFor(process.env);

const editUrl = `https://github.com/${SITE_REPOSITORY}/tree/main/`;

// Retain the Prism presets' syntax groups, replacing low-contrast token colors.
function codeTheme(theme: PrismTheme, colors: Record<string, string>, backgroundColor = theme.plain.backgroundColor): PrismTheme {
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
  favicon: 'img/favicon.ico',

  // Production site URL - used for sitemap, canonical URLs, and social sharing
  url: 'https://mesozoiclabs.com',
  baseUrl: '/',

  // cloudflare.config.ts treats addresses the same way.
  trailingSlash: false,

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    parseFrontMatter,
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
  headTags: GA_MEASUREMENT_ID
    ? [
        {
          tagName: 'script',
          attributes: {},
          innerHTML: consentHeadScript(GA_MEASUREMENT_ID),
        },
      ]
    : [],

  clientModules: ['./src/clientModules/accessibility.ts', './src/clientModules/frontPage.ts'],

  plugins: [require.resolve('./plugins/animal-pages.cjs'), require.resolve('./plugins/play-pages.cjs'), ...guidePlugins()],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl,
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          editUrl,
        },
        // /play shows the first question, which also has an address of its own.
        sitemap: {ignorePatterns: ['/play', ...borrowedPages()]},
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
    // Appears when someone shares a link to a page without a picture of its own.
    image: 'img/share/home.jpg',
    navbar: {
      title: 'Mesozoic Labs',
      items: [
        {href: '/#robot', label: 'Robot', position: 'right'},
        {to: PLAYGROUND, label: 'Playground', position: 'right'},
        {href: '/#join', label: 'Join in', position: 'right'},
        {href: GITHUB, label: 'GitHub', position: 'right'},
      ],
    },
    footer: {
      links: [
        {label: 'Robot', href: '/#robot'},
        {label: 'Build guides', to: BUILDS},
        {label: 'Docs', to: '/docs'},
        {label: 'Animals', to: '/animals'},
        {label: 'Timeline', to: '/timeline'},
        {label: 'Blog', to: '/blog'},
        {label: 'GitHub', href: GITHUB},
        {label: 'Discussions', href: DISCUSSIONS},
        {label: 'Contact', to: '/collaborate#contact'},
        {label: 'Robot licenses', href: ROBOT_LICENSES},
        {label: 'Privacy and cookies', to: '/docs/privacy#cookie-settings'},
        {label: 'Finding Theta', href: 'https://findingtheta.com'},
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Mesozoic Labs. Built with Docusaurus.`,
    },
    prism: {
      additionalLanguages: ['bash'], // for the build guides
      theme: codeTheme(prismThemes.github, {
        '#999988': '#546454',
        '#e3116c': '#b11056',
        '#36acaa': '#176664',
        '#00a4db': '#005d80',
        '#d73a49': '#ae2330',
      }),
      darkTheme: codeTheme(prismThemes.dracula, {
        'rgb(98, 114, 164)': '#a2b3e1',
        'rgb(255, 85, 85)': '#ff9090',
      }, '#191b1d'), // as --museum-panel in the dark theme
    },
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
