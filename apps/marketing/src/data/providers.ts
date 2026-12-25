// S3-compatible storage providers for the programmatic "GUI for <provider>" pages.
//
// One file per provider in ./providers/<slug>.ts; this file holds the types and the list.
// Add a provider = add its file, then add it to `providers` below.
//
// Two sources, and they must not be confused:
// - what the PROVIDER does (endpoint, regions, prices, S3 features): its own documentation and pricing page,
//   linked in `docs` and `pricingUrl`. Re-check them and bump PROVIDERS_REVIEWED when you edit a figure.
// - what the APP does (which preset, which fields, which regions it offers): apps/app/src/config/providers.ts
//   and apps/app/src/components/connectionModel.ts. `appName`, `appRegions` and `connect` mirror those files.

import { awsS3 } from './providers/aws-s3';
import { backblazeB2 } from './providers/backblaze-b2';
import { cloudflareR2 } from './providers/cloudflare-r2';
import { digitaloceanSpaces } from './providers/digitalocean-spaces';
import { googleCloudStorage } from './providers/google-cloud-storage';
import { hetzner } from './providers/hetzner';
import { ibmCloud } from './providers/ibm-cloud';
import { idriveE2 } from './providers/idrive-e2';
import { linode } from './providers/linode';
import { minio } from './providers/minio';
import { oracleCloud } from './providers/oracle-cloud';
import { scaleway } from './providers/scaleway';
import { vultr } from './providers/vultr';
import { wasabi } from './providers/wasabi';

/** The day the provider facts and prices below were last checked against the providers' own pages. */
export const PROVIDERS_REVIEWED = '2026-12-25';

export type ProviderFaq = { q: string; a: string };

export type ProviderGroup = 'hyperscaler' | 'independent' | 'selfhosted';

export type Row = { label: string; value: string };

export type Support = 'yes' | 'partial' | 'no';

export type CompatRow = { feature: string; support: Support; note: string };

export type Fix = { problem: string; fix: string };

export type DocLink = { label: string; url: string };

/** What the directory and the link strips need. */
export type ProviderSummary = {
  slug: string;
  name: string;
  // Short form for tables and tight sentences ("R2", "B2", "Spaces").
  short: string;
  // One line, shown in the hero and on the directory cards.
  tagline: string;
  // Endpoint pattern an S3 client connects to.
  endpoint: string;
  group: ProviderGroup;
};

// Fields marked "HTML" are rendered with set:html: <code>, <strong> and <a> are allowed, nothing else.
// FAQ answers stay plain text, they also go into the FAQPage JSON-LD.
export type Provider = ProviderSummary & {
  // Name of the entry to pick in the app's provider list.
  appName: string;
  // Meta description, 150 characters or so, no placeholder in braces.
  metaDescription: string;
  // Two or three paragraphs: what the service is, and what is particular about its S3 API. HTML.
  overview: string[];
  // Region string a SigV4 client signs with.
  signingRegion: string;
  // Where buckets can live, at the provider.
  regions: string;
  // What the app's preset offers, and what to do for the rest. HTML.
  appRegions: string;
  // Headline prices, also shown in the comparison table of /gui.
  storage: string;
  egress: string;
  // The rest of the bill: requests, minimums, free allowance.
  pricing: Row[];
  pricingUrl: string;
  // Three reasons people pick this provider.
  highlights: string[];
  // Where access keys are created.
  consoleUrl: string;
  consoleName: string;
  // Steps to create S3 credentials. HTML.
  keySteps: string[];
  // How far the key can be restricted. HTML.
  keyScope: string;
  // Optional snippet shown under the steps (a policy, a command).
  keyExample?: { title: string; code: string };
  // The connection form of the app, field by field.
  connect: Row[];
  // The same connection from a terminal, to check the keys outside the app.
  cli: string;
  // What the provider's S3 API supports.
  compat: CompatRow[];
  // Things that surprise people. HTML.
  quirks: string[];
  // Provider-specific failures and their fix. `fix` is HTML.
  fixes: Fix[];
  faq: ProviderFaq[];
  // Slugs of 3 related providers.
  related: string[];
  // Slugs of blog posts worth reading next.
  guides: string[];
  // Official documentation.
  docs: DocLink[];
};

/** Providers the app connects to over the S3 API. Each one gets a /gui/<slug> page. */
export const providers: Provider[] = [
  awsS3,
  cloudflareR2,
  backblazeB2,
  wasabi,
  hetzner,
  digitaloceanSpaces,
  scaleway,
  googleCloudStorage,
  oracleCloud,
  ibmCloud,
  vultr,
  linode,
  idriveE2,
  minio,
];

/**
 * Azure Blob Storage has no S3 API: no S3 client can connect to it, this app included.
 * It keeps a page (src/pages/gui/azure-blob.astro) that says so and explains what works instead,
 * and it is listed in the directory, apart from the S3-compatible providers.
 */
export const azureBlob: ProviderSummary = {
  slug: 'azure-blob',
  name: 'Azure Blob Storage',
  short: 'Azure Blob',
  tagline: 'Microsoft’s object storage has its own API, not the S3 one. What that means for S3 clients.',
  endpoint: 'https://{account}.blob.core.windows.net',
  group: 'hyperscaler',
};

export function getProvider(slug: string): Provider | undefined {
  return providers.find((p) => p.slug === slug);
}

/** "December 2026", for "checked in …" lines. */
export const PROVIDERS_REVIEWED_LABEL = new Date(`${PROVIDERS_REVIEWED}T00:00:00Z`).toLocaleDateString('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
