import { ProviderConfig, S3ProviderType } from '../types';

export const PROVIDER_CONFIGS: Record<S3ProviderType, ProviderConfig> = {
  aws: {
    name: 'AWS',
    type: 'aws',
    endpointPattern: 'https://s3.{region}.amazonaws.com',
    regions: [
      { value: 'us-east-1', label: 'us-east-1 (N. Virginia)' },
      { value: 'us-east-2', label: 'us-east-2 (Ohio)' },
      { value: 'us-west-1', label: 'us-west-1 (N. California)' },
      { value: 'us-west-2', label: 'us-west-2 (Oregon)' },
      { value: 'af-south-1', label: 'af-south-1 (Cape Town)' },
      { value: 'ap-east-1', label: 'ap-east-1 (Hong Kong)' },
      { value: 'ap-south-2', label: 'ap-south-2 (Hyderabad)' },
      { value: 'ap-southeast-3', label: 'ap-southeast-3 (Jakarta)' },
      { value: 'ap-southeast-5', label: 'ap-southeast-5 (Kuala Lumpur)' },
      { value: 'ap-southeast-4', label: 'ap-southeast-4 (Melbourne)' },
      { value: 'ap-south-1', label: 'ap-south-1 (Mumbai)' },
      { value: 'ap-northeast-3', label: 'ap-northeast-3 (Osaka)' },
      { value: 'ap-northeast-2', label: 'ap-northeast-2 (Seoul)' },
      { value: 'ap-southeast-1', label: 'ap-southeast-1 (Singapore)' },
      { value: 'ap-southeast-2', label: 'ap-southeast-2 (Sydney)' },
      { value: 'ap-northeast-1', label: 'ap-northeast-1 (Tokyo)' },
      { value: 'ca-central-1', label: 'ca-central-1 (Central Canada)' },
      { value: 'ca-west-1', label: 'ca-west-1 (Calgary)' },
      { value: 'eu-central-1', label: 'eu-central-1 (Frankfurt)' },
      { value: 'eu-west-1', label: 'eu-west-1 (Ireland)' },
      { value: 'eu-west-2', label: 'eu-west-2 (London)' },
      { value: 'eu-south-1', label: 'eu-south-1 (Milan)' },
      { value: 'eu-west-3', label: 'eu-west-3 (Paris)' },
      { value: 'eu-south-2', label: 'eu-south-2 (Spain)' },
      { value: 'eu-north-1', label: 'eu-north-1 (Stockholm)' },
      { value: 'eu-central-2', label: 'eu-central-2 (Zurich)' },
      { value: 'il-central-1', label: 'il-central-1 (Tel Aviv)' },
      { value: 'me-south-1', label: 'me-south-1 (Bahrain)' },
      { value: 'me-central-1', label: 'me-central-1 (UAE)' },
      { value: 'mx-central-1', label: 'mx-central-1 (Mexico City)' },
      { value: 'sa-east-1', label: 'sa-east-1 (São Paulo)' },
      { value: 'ap-east-2', label: 'ap-east-2 (Taipei)' },
      { value: 'ap-southeast-6', label: 'ap-southeast-6 (New Zealand)' },
      { value: 'ap-southeast-7', label: 'ap-southeast-7 (Thailand)' },
      { value: 'sa-west-1', label: 'sa-west-1 (Chile)' },
      { value: 'us-gov-east-1', label: 'us-gov-east-1 (GovCloud US-East)' },
      { value: 'us-gov-west-1', label: 'us-gov-west-1 (GovCloud US-West)' },
    ],
  },

  hetzner: {
    name: 'Hetzner',
    type: 'hetzner',
    endpointPattern: 'https://{region}.your-objectstorage.com',
    regions: [
      { value: 'fsn1', label: 'Falkenstein (fsn1)' },
      { value: 'nbg1', label: 'Nuremberg (nbg1)' },
      { value: 'hel1', label: 'Helsinki (hel1)' },
    ],
  },

  cloudflare: {
    name: 'Cloudflare R2',
    type: 'cloudflare',
    endpointPattern: 'https://{accountId}.r2.cloudflarestorage.com',
    requiresAccountId: true,
    supportsLocationHints: true,
    regions: [
      { value: 'auto', label: 'Automatic' },
    ],
    locationHints: [
      { value: 'wnam', label: 'Western North America' },
      { value: 'enam', label: 'Eastern North America' },
      { value: 'weur', label: 'Western Europe' },
      { value: 'eeur', label: 'Eastern Europe' },
      { value: 'apac', label: 'Asia-Pacific' },
      { value: 'oc', label: 'Oceania' },
    ],
  },

  digitalocean: {
    name: 'DigitalOcean',
    type: 'digitalocean',
    endpointPattern: 'https://{region}.digitaloceanspaces.com',
    regions: [
      { value: 'nyc3', label: 'New York (nyc3)' },
      { value: 'sfo2', label: 'San Francisco (sfo2)' },
      { value: 'sfo3', label: 'San Francisco (sfo3)' },
      { value: 'atl1', label: 'Atlanta (atl1)' },
      { value: 'ric1', label: 'Richmond (ric1)' },
      { value: 'mkc1', label: 'Kansas City (mkc1)' },
      { value: 'tor1', label: 'Toronto (tor1)' },
      { value: 'ams3', label: 'Amsterdam (ams3)' },
      { value: 'lon1', label: 'London (lon1)' },
      { value: 'fra1', label: 'Frankfurt (fra1)' },
      { value: 'sgp1', label: 'Singapore (sgp1)' },
      { value: 'blr1', label: 'Bangalore (blr1)' },
      { value: 'syd1', label: 'Sydney (syd1)' },
    ],
  },

  wasabi: {
    name: 'Wasabi',
    type: 'wasabi',
    endpointPattern: 'https://s3.{region}.wasabisys.com',
    regions: [
      { value: 'us-east-1', label: 'us-east-1 (N. Virginia)' },
      { value: 'us-east-2', label: 'us-east-2 (N. Virginia)' },
      { value: 'us-central-1', label: 'us-central-1 (Texas)' },
      { value: 'us-west-1', label: 'us-west-1 (Oregon)' },
      { value: 'us-west-2', label: 'us-west-2 (San Jose)' },
      { value: 'ca-central-1', label: 'ca-central-1 (Toronto)' },
      { value: 'eu-central-1', label: 'eu-central-1 (Amsterdam)' },
      { value: 'eu-central-2', label: 'eu-central-2 (Frankfurt)' },
      { value: 'eu-west-1', label: 'eu-west-1 (United Kingdom)' },
      { value: 'eu-west-2', label: 'eu-west-2 (Paris)' },
      { value: 'eu-west-3', label: 'eu-west-3 (United Kingdom)' },
      { value: 'eu-south-1', label: 'eu-south-1 (Milan)' },
      { value: 'ap-northeast-1', label: 'ap-northeast-1 (Tokyo)' },
      { value: 'ap-northeast-2', label: 'ap-northeast-2 (Osaka)' },
      { value: 'ap-southeast-1', label: 'ap-southeast-1 (Singapore)' },
      { value: 'ap-southeast-2', label: 'ap-southeast-2 (Sydney)' },
    ],
  },

  backblaze: {
    name: 'Backblaze',
    type: 'backblaze',
    endpointPattern: 'https://s3.{region}.backblazeb2.com',
    regions: [
      { value: 'us-west-000', label: 'us-west-000 (US West)' },
      { value: 'us-west-001', label: 'us-west-001 (California)' },
      { value: 'us-west-002', label: 'us-west-002 (Arizona)' },
      { value: 'eu-central-003', label: 'eu-central-003 (Amsterdam)' },
      { value: 'us-west-004', label: 'us-west-004 (US West)' },
      { value: 'us-east-005', label: 'us-east-005 (US East)' },
      { value: 'ca-east-006', label: 'ca-east-006 (Canada East)' },
    ],
  },

  scaleway: {
    name: 'Scaleway',
    type: 'scaleway',
    endpointPattern: 'https://s3.{region}.scw.cloud',
    regions: [
      { value: 'fr-par', label: 'fr-par (Paris)' },
      { value: 'nl-ams', label: 'nl-ams (Amsterdam)' },
      { value: 'pl-waw', label: 'pl-waw (Warsaw)' },
      { value: 'it-mil', label: 'it-mil (Milan)' },
    ],
  },

  vultr: {
    name: 'Vultr',
    type: 'vultr',
    endpointPattern: 'https://{region}.vultrobjects.com',
    regions: [
      { value: 'ewr1', label: 'ewr1 (New Jersey)' },
      { value: 'ewr2', label: 'ewr2 (New Jersey)' },
      { value: 'chi3', label: 'chi3 (Chicago)' },
      { value: 'lax1', label: 'lax1 (Los Angeles)' },
      { value: 'sea1', label: 'sea1 (Seattle)' },
      { value: 'sjc1', label: 'sjc1 (Silicon Valley)' },
      { value: 'atl1', label: 'atl1 (Atlanta)' },
      { value: 'atl2', label: 'atl2 (Atlanta)' },
      { value: 'ams1', label: 'ams1 (Amsterdam)' },
      { value: 'ams2', label: 'ams2 (Amsterdam)' },
      { value: 'lhr1', label: 'lhr1 (London)' },
      { value: 'mxp1', label: 'mxp1 (Milan)' },
      { value: 'blr1', label: 'blr1 (Bangalore)' },
      { value: 'blr2', label: 'blr2 (Bangalore)' },
      { value: 'del1', label: 'del1 (Delhi)' },
      { value: 'sgp1', label: 'sgp1 (Singapore)' },
      { value: 'sgp2', label: 'sgp2 (Singapore)' },
      { value: 'nrt1', label: 'nrt1 (Tokyo)' },
      { value: 'syd1', label: 'syd1 (Sydney)' },
    ],
  },

  linode: {
    name: 'Linode',
    type: 'linode',
    endpointPattern: 'https://{clusterId}.linodeobjects.com',
    requiresClusterId: true,
    regions: [
      { value: 'us-east-1', label: 'us-east-1 (Newark)' },
      { value: 'eu-central-1', label: 'eu-central-1 (Frankfurt)' },
      { value: 'ap-south-1', label: 'ap-south-1 (Singapore)' },
    ],
  },

  oracle: {
    name: 'Oracle',
    type: 'oracle',
    endpointPattern: 'https://{namespace}.compat.objectstorage.{region}.oraclecloud.com',
    requiresNamespace: true,
    regions: [
      { value: 'us-ashburn-1', label: 'us-ashburn-1 (Ashburn)' },
      { value: 'us-chicago-1', label: 'us-chicago-1 (Chicago)' },
      { value: 'us-phoenix-1', label: 'us-phoenix-1 (Phoenix)' },
      { value: 'us-sanjose-1', label: 'us-sanjose-1 (San Jose)' },
      { value: 'ca-montreal-1', label: 'ca-montreal-1 (Montreal)' },
      { value: 'ca-toronto-1', label: 'ca-toronto-1 (Toronto)' },
      { value: 'mx-queretaro-1', label: 'mx-queretaro-1 (Querétaro)' },
      { value: 'mx-monterrey-1', label: 'mx-monterrey-1 (Monterrey)' },
      { value: 'sa-saopaulo-1', label: 'sa-saopaulo-1 (São Paulo)' },
      { value: 'sa-vinhedo-1', label: 'sa-vinhedo-1 (Vinhedo)' },
      { value: 'sa-santiago-1', label: 'sa-santiago-1 (Santiago)' },
      { value: 'sa-valparaiso-1', label: 'sa-valparaiso-1 (Valparaíso)' },
      { value: 'sa-bogota-1', label: 'sa-bogota-1 (Bogotá)' },
      { value: 'eu-amsterdam-1', label: 'eu-amsterdam-1 (Amsterdam)' },
      { value: 'eu-frankfurt-1', label: 'eu-frankfurt-1 (Frankfurt)' },
      { value: 'eu-zurich-1', label: 'eu-zurich-1 (Zurich)' },
      { value: 'eu-paris-1', label: 'eu-paris-1 (Paris)' },
      { value: 'eu-marseille-1', label: 'eu-marseille-1 (Marseille)' },
      { value: 'eu-milan-1', label: 'eu-milan-1 (Milan)' },
      { value: 'eu-turin-1', label: 'eu-turin-1 (Turin)' },
      { value: 'eu-madrid-1', label: 'eu-madrid-1 (Madrid)' },
      { value: 'eu-madrid-3', label: 'eu-madrid-3 (Madrid 3)' },
      { value: 'eu-stockholm-1', label: 'eu-stockholm-1 (Stockholm)' },
      { value: 'uk-london-1', label: 'uk-london-1 (London)' },
      { value: 'uk-cardiff-1', label: 'uk-cardiff-1 (Newport)' },
      { value: 'il-jerusalem-1', label: 'il-jerusalem-1 (Jerusalem)' },
      { value: 'af-casablanca-1', label: 'af-casablanca-1 (Casablanca)' },
      { value: 'af-johannesburg-1', label: 'af-johannesburg-1 (Johannesburg)' },
      { value: 'me-riyadh-1', label: 'me-riyadh-1 (Riyadh)' },
      { value: 'me-jeddah-1', label: 'me-jeddah-1 (Jeddah)' },
      { value: 'me-abudhabi-1', label: 'me-abudhabi-1 (Abu Dhabi)' },
      { value: 'me-dubai-1', label: 'me-dubai-1 (Dubai)' },
      { value: 'ap-mumbai-1', label: 'ap-mumbai-1 (Mumbai)' },
      { value: 'ap-hyderabad-1', label: 'ap-hyderabad-1 (Hyderabad)' },
      { value: 'ap-seoul-1', label: 'ap-seoul-1 (Seoul)' },
      { value: 'ap-chuncheon-1', label: 'ap-chuncheon-1 (Chuncheon)' },
      { value: 'ap-tokyo-1', label: 'ap-tokyo-1 (Tokyo)' },
      { value: 'ap-osaka-1', label: 'ap-osaka-1 (Osaka)' },
      { value: 'ap-singapore-1', label: 'ap-singapore-1 (Singapore)' },
      { value: 'ap-singapore-2', label: 'ap-singapore-2 (Singapore 2)' },
      { value: 'ap-batam-1', label: 'ap-batam-1 (Batam)' },
      { value: 'ap-kulai-2', label: 'ap-kulai-2 (Kulai)' },
      { value: 'ap-sydney-1', label: 'ap-sydney-1 (Sydney)' },
      { value: 'ap-melbourne-1', label: 'ap-melbourne-1 (Melbourne)' },
    ],
  },

  ibm: {
    name: 'IBM',
    type: 'ibm',
    endpointPattern: 'https://s3.{region}.cloud-object-storage.appdomain.cloud',
    regions: [
      { value: 'us', label: 'Cross-Region US' },
      { value: 'eu', label: 'Cross-Region EU' },
      { value: 'ap', label: 'Cross-Region Asia-Pacific' },
      { value: 'us-south', label: 'us-south (Dallas)' },
      { value: 'us-east', label: 'us-east (Washington DC)' },
      { value: 'eu-gb', label: 'eu-gb (London)' },
      { value: 'eu-de', label: 'eu-de (Frankfurt)' },
      { value: 'jp-tok', label: 'jp-tok (Tokyo)' },
      { value: 'au-syd', label: 'au-syd (Sydney)' },
      { value: 'eu-es', label: 'eu-es (Madrid)' },
      { value: 'jp-osa', label: 'jp-osa (Osaka)' },
      { value: 'ca-tor', label: 'ca-tor (Toronto)' },
      { value: 'ca-mon', label: 'ca-mon (Montreal)' },
      { value: 'br-sao', label: 'br-sao (São Paulo)' },
      { value: 'in-che', label: 'in-che (Chennai)' },
      { value: 'in-mum', label: 'in-mum (Mumbai)' },
      { value: 'ams03', label: 'ams03 (Amsterdam, single site)' },
      { value: 'che01', label: 'che01 (Chennai, single site)' },
      { value: 'mon01', label: 'mon01 (Montreal, single site)' },
      { value: 'par01', label: 'par01 (Paris, single site)' },
      { value: 'sjc04', label: 'sjc04 (San Jose, single site)' },
      { value: 'sng01', label: 'sng01 (Singapore, single site)' },
    ],
  },

  // Note: MinIO would also be S3-compatible but requires custom deployment
  minio: {
    name: 'MinIO',
    type: 'minio',
    endpointPattern: 'https://{customEndpoint}', // User provides custom endpoint
    regions: [
      { value: 'custom', label: 'Custom Endpoint' },
    ],
  },

  idrive: {
    name: 'iDrive e2',
    type: 'idrive',
    endpointPattern: 'https://{customEndpoint}',
    regions: [
      { value: 'custom', label: 'Custom Endpoint' },
    ],
  },

  google: {
    name: 'Google Cloud Storage',
    type: 'google',
    endpointPattern: 'https://storage.googleapis.com',
    regions: [
      // Americas
      { value: 'us-central1', label: 'us-central1 (Iowa)' },
      { value: 'us-east1', label: 'us-east1 (South Carolina)' },
      { value: 'us-east4', label: 'us-east4 (Northern Virginia)' },
      { value: 'us-east5', label: 'us-east5 (Columbus)' },
      { value: 'us-south1', label: 'us-south1 (Dallas)' },
      { value: 'us-west1', label: 'us-west1 (Oregon)' },
      { value: 'us-west2', label: 'us-west2 (Los Angeles)' },
      { value: 'us-west3', label: 'us-west3 (Salt Lake City)' },
      { value: 'us-west4', label: 'us-west4 (Las Vegas)' },
      { value: 'northamerica-northeast1', label: 'northamerica-northeast1 (Montréal)' },
      { value: 'northamerica-northeast2', label: 'northamerica-northeast2 (Toronto)' },
      { value: 'southamerica-east1', label: 'southamerica-east1 (São Paulo)' },
      { value: 'southamerica-west1', label: 'southamerica-west1 (Santiago)' },
      
      // Europe
      { value: 'europe-central2', label: 'europe-central2 (Warsaw)' },
      { value: 'europe-north1', label: 'europe-north1 (Finland)' },
      { value: 'europe-southwest1', label: 'europe-southwest1 (Madrid)' },
      { value: 'europe-west1', label: 'europe-west1 (Belgium)' },
      { value: 'europe-west2', label: 'europe-west2 (London)' },
      { value: 'europe-west3', label: 'europe-west3 (Frankfurt)' },
      { value: 'europe-west4', label: 'europe-west4 (Netherlands)' },
      { value: 'europe-west6', label: 'europe-west6 (Zurich)' },
      { value: 'europe-west8', label: 'europe-west8 (Milan)' },
      { value: 'europe-west9', label: 'europe-west9 (Paris)' },
      { value: 'europe-west10', label: 'europe-west10 (Berlin)' },
      { value: 'europe-west12', label: 'europe-west12 (Turin)' },
      
      // Asia Pacific
      { value: 'asia-east1', label: 'asia-east1 (Taiwan)' },
      { value: 'asia-east2', label: 'asia-east2 (Hong Kong)' },
      { value: 'asia-northeast1', label: 'asia-northeast1 (Tokyo)' },
      { value: 'asia-northeast2', label: 'asia-northeast2 (Osaka)' },
      { value: 'asia-northeast3', label: 'asia-northeast3 (Seoul)' },
      { value: 'asia-south1', label: 'asia-south1 (Mumbai)' },
      { value: 'asia-south2', label: 'asia-south2 (Delhi)' },
      { value: 'asia-southeast1', label: 'asia-southeast1 (Singapore)' },
      { value: 'asia-southeast2', label: 'asia-southeast2 (Jakarta)' },
      { value: 'australia-southeast1', label: 'australia-southeast1 (Sydney)' },
      { value: 'australia-southeast2', label: 'australia-southeast2 (Melbourne)' },
      
      // Middle East and Africa
      { value: 'me-central1', label: 'me-central1 (Doha)' },
      { value: 'me-central2', label: 'me-central2 (Dammam)' },
      { value: 'me-west1', label: 'me-west1 (Tel Aviv)' },
      { value: 'africa-south1', label: 'africa-south1 (Johannesburg)' },
      
      // Multi-regional
      { value: 'us', label: 'US (Multi-regional)' },
      { value: 'eu', label: 'EU (Multi-regional)' },
      { value: 'asia', label: 'ASIA (Multi-regional)' },
    ],
  },

  azure: {
    name: 'Azure',
    type: 'azure',
    endpointPattern: 'https://{accountId}.blob.core.windows.net',
    regions: [
      { value: 'eastus', label: 'East US' },
      { value: 'westus', label: 'West US' },
      { value: 'northeurope', label: 'North Europe' },
      { value: 'westeurope', label: 'West Europe' },
      { value: 'southeastasia', label: 'Southeast Asia' },
    ],
  },
};

export function getProviderConfig(type: S3ProviderType): ProviderConfig {
  return PROVIDER_CONFIGS[type];
}

export function generateEndpoint(
  type: S3ProviderType,
  region?: string,
  accountId?: string,
  namespace?: string,
  clusterId?: string,
  customEndpoint?: string
): string {
  const config = getProviderConfig(type);
  let endpoint = config.endpointPattern;

  if (region) {
    endpoint = endpoint.replace('{region}', region);
  }
  if (accountId) {
    endpoint = endpoint.replace('{accountId}', accountId);
  }
  if (namespace) {
    endpoint = endpoint.replace('{namespace}', namespace);
  }
  if (clusterId) {
    endpoint = endpoint.replace('{clusterId}', clusterId);
  }
  if (customEndpoint) {
    // Strip any user-pasted scheme so we don't end up with https://https://...
    const cleaned = customEndpoint.replace(/^https?:\/\//i, '');
    endpoint = endpoint.replace('{customEndpoint}', cleaned);
  }

  return endpoint;
}