import { getPermalink, getBlogPermalink } from './utils/permalinks';
import { APP_STORE_URL, GITHUB_URL } from './data/links';
import { azureBlob, providers } from './data/providers';

export const headerData = {
  links: [
    {
      text: 'Providers',
      href: getPermalink('/gui'),
    },
    {
      text: 'Guides',
      href: getBlogPermalink(),
    },
    {
      text: 'About',
      href: getPermalink('/about'),
    },
  ],
  actions: [{ text: 'Download', href: APP_STORE_URL, target: '_blank' }],
};

// Every provider page is one click away from every page: two footer columns.
const providerLinks = providers.map((provider) => ({ text: provider.name, href: `/gui/${provider.slug}` }));
const half = Math.ceil(providerLinks.length / 2);

export const footerData = {
  links: [
    {
      title: 'Universal S3 Client',
      links: [
        { text: 'Download on the App Store', href: APP_STORE_URL },
        { text: 'Source code on GitHub', href: GITHUB_URL },
        { text: 'All providers, compared', href: getPermalink('/gui') },
        { text: 'About', href: getPermalink('/about') },
      ],
    },
    {
      title: 'Guides',
      links: [
        { text: 'S3 presigned URLs', href: '/blog/s3-presigned-urls' },
        { text: 'S3 connection errors', href: '/blog/s3-connection-errors' },
        { text: 'S3 bucket best practices', href: '/blog/s3-best-practices' },
        { text: 'Static website on S3 + CloudFront', href: '/blog/host-static-website-s3-cloudfront' },
        { text: 'All guides', href: getBlogPermalink() },
      ],
    },
    {
      title: 'Providers',
      links: providerLinks.slice(0, half),
    },
    {
      title: 'More providers',
      links: [...providerLinks.slice(half), { text: `${azureBlob.name} (not S3)`, href: `/gui/${azureBlob.slug}` }],
    },
  ],
  secondaryLinks: [
    { text: 'Terms', href: getPermalink('/terms') },
    { text: 'Privacy Policy', href: getPermalink('/privacy') },
  ],
  socialLinks: [
    { ariaLabel: 'X', icon: 'tabler:brand-x', href: 'https://x.com/VincentVentalon' },
    { ariaLabel: 'GitHub', icon: 'tabler:brand-github', href: GITHUB_URL },
  ],
  footNote: `
Made by <a class="text-primary underline" href="https://vincentventalon.com/">Vincent Ventalon</a> · MIT licensed
  `,
};
