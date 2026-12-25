import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import partytown from '@astrojs/partytown';
import { unified } from '@astrojs/markdown-remark';
import icon from 'astro-icon';
import compress from 'astro-compress';
import type { AstroIntegration } from 'astro';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

import astrowind from './vendor/integration';

import { readingTimeRemarkPlugin, responsiveTablesRehypePlugin, lazyImagesRehypePlugin } from './src/utils/frontmatter';
import { PROVIDERS_REVIEWED } from './src/data/providers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// <lastmod> in the sitemap: a post's own date (updateDate, else publishDate), and for the pages built from
// src/data/providers.ts the day its facts were last checked. Everything else gets no lastmod rather than a made-up one.
const postsDir = path.resolve(__dirname, 'src/data/post');
const postDates = new Map(
  fs
    .readdirSync(postsDir)
    .filter((file) => /\.mdx?$/.test(file))
    .map((file): [string, string | undefined] => {
      const source = fs.readFileSync(path.join(postsDir, file), 'utf8');
      const date = (source.match(/^updateDate:\s*(\S+)/m) ?? source.match(/^publishDate:\s*(\S+)/m))?.[1];
      return [file.replace(/\.mdx?$/, ''), date];
    })
);

const hasExternalScripts = false;
const whenExternalScripts = (items: (() => AstroIntegration) | (() => AstroIntegration)[] = []) =>
  hasExternalScripts ? (Array.isArray(items) ? items.map((item) => item()) : [items()]) : [];

export default defineConfig({
  output: 'static',

  // Astro 7 defaults to 'jsx' whitespace rules, which would change the visible text.
  compressHTML: true,

  integrations: [
    sitemap({
      // Tag archives are `noindex` (config.yaml › apps.blog.tag): they don't belong in the sitemap.
      filter: (page) => !page.includes('/blog/tag/'),
      serialize(item) {
        const pathname = new URL(item.url).pathname.replace(/\/$/, '');
        const postDate = postDates.get(pathname.replace(/^\/blog\//, ''));
        if (pathname.startsWith('/blog/') && postDate) item.lastmod = new Date(postDate).toISOString();
        else if (pathname === '' || pathname.startsWith('/gui'))
          item.lastmod = new Date(PROVIDERS_REVIEWED).toISOString();
        return item;
      },
    }),
    mdx(),
    icon({
      include: {
        tabler: ['*'],
        'flat-color-icons': [
          'template',
          'gallery',
          'approval',
          'document',
          'advertising',
          'currency-exchange',
          'voice-presentation',
          'business-contact',
          'database',
        ],
      },
    }),

    ...whenExternalScripts(() =>
      partytown({
        config: { forward: ['dataLayer.push'] },
      })
    ),

    compress({
      CSS: true,
      HTML: {
        'html-minifier-terser': {
          removeAttributeQuotes: false,
        },
      },
      Image: false,
      JavaScript: true,
      SVG: false,
      Logger: 1,
    }),

    astrowind({
      config: './src/config.yaml',
    }),
  ],

  image: {
    domains: ['cdn.pixabay.com'],
  },

  markdown: {
    // Astro 7's default processor (Sätteri) doesn't run unified remark/rehype plugins.
    processor: unified({
      remarkPlugins: [readingTimeRemarkPlugin],
      rehypePlugins: [responsiveTablesRehypePlugin, lazyImagesRehypePlugin],
    }),
  },

  vite: {
    build: {
      // Same CSS minifier and target as before Astro 7. Vite 8's default (Lightning CSS) rounds lengths (1px shifts),
      // strips prefixes, and writes `@media (width>=...)`, which the csso step of astro-compress silently deletes.
      // Without this target, esbuild drops -webkit-backdrop-filter, still needed by Safari before 18.
      cssMinify: 'esbuild',
      cssTarget: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    },
    // @astrojs/tailwind is capped at Astro 5: Tailwind v3 now runs as a plain PostCSS plugin.
    css: {
      postcss: {
        plugins: [tailwindcss(), autoprefixer()],
      },
    },
    resolve: {
      alias: {
        '~': path.resolve(__dirname, './src'),
      },
    },
  },
});
