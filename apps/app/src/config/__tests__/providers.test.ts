import { generateEndpoint, PROVIDER_CONFIGS } from '../providers';
import { S3ProviderType } from '../../types';

const types = Object.keys(PROVIDER_CONFIGS) as S3ProviderType[];

describe('provider presets', () => {
  it('lists each region once per provider', () => {
    for (const type of types) {
      const values = PROVIDER_CONFIGS[type].regions.map((region) => region.value);
      expect({ type, duplicates: values.filter((value, index) => values.indexOf(value) !== index) }).toEqual({
        type,
        duplicates: [],
      });
    }
  });

  it('gives every region a label', () => {
    for (const type of types) {
      for (const region of PROVIDER_CONFIGS[type].regions) {
        expect(region.label.trim()).not.toBe('');
      }
    }
  });

  // Vultr serves <cluster>.vultrobjects.com: the number is part of the host name (ewr1, not ewr).
  it('builds Vultr host names with the cluster number', () => {
    for (const region of PROVIDER_CONFIGS.vultr.regions) {
      expect(region.value).toMatch(/^[a-z]{3}\d+$/);
    }
    expect(generateEndpoint('vultr', 'ewr1')).toBe('https://ewr1.vultrobjects.com');
  });

  it('builds the regional endpoints of the multi-region providers', () => {
    expect(generateEndpoint('aws', 'ap-southeast-7')).toBe('https://s3.ap-southeast-7.amazonaws.com');
    expect(generateEndpoint('wasabi', 'eu-central-2')).toBe('https://s3.eu-central-2.wasabisys.com');
    expect(generateEndpoint('backblaze', 'us-west-004')).toBe('https://s3.us-west-004.backblazeb2.com');
    expect(generateEndpoint('digitalocean', 'lon1')).toBe('https://lon1.digitaloceanspaces.com');
    expect(generateEndpoint('scaleway', 'it-mil')).toBe('https://s3.it-mil.scw.cloud');
    expect(generateEndpoint('ibm', 'eu-es')).toBe('https://s3.eu-es.cloud-object-storage.appdomain.cloud');
    expect(generateEndpoint('oracle', 'eu-madrid-1', undefined, 'mynamespace')).toBe(
      'https://mynamespace.compat.objectstorage.eu-madrid-1.oraclecloud.com'
    );
  });
});
