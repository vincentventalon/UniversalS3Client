import React from 'react';
import { View } from 'react-native';
import { S3ProviderType } from '../types';
import { continuousCorners, Hue, radius, Text, useAppTheme } from '../ui';

/** Short monogram and brand-ish hue per provider, so a long list scans at a glance. */
export const PROVIDER_BADGES: Record<S3ProviderType, { monogram: string; hue: Hue }> = {
  aws: { monogram: 'AWS', hue: 'orange' },
  azure: { monogram: 'Az', hue: 'blue' },
  backblaze: { monogram: 'B2', hue: 'red' },
  cloudflare: { monogram: 'R2', hue: 'orange' },
  digitalocean: { monogram: 'DO', hue: 'blue' },
  google: { monogram: 'GCS', hue: 'indigo' },
  hetzner: { monogram: 'H', hue: 'red' },
  ibm: { monogram: 'IBM', hue: 'indigo' },
  idrive: { monogram: 'e2', hue: 'teal' },
  linode: { monogram: 'L', hue: 'green' },
  minio: { monogram: 'M', hue: 'pink' },
  oracle: { monogram: 'OCI', hue: 'red' },
  scaleway: { monogram: 'SW', hue: 'purple' },
  vultr: { monogram: 'V', hue: 'blue' },
  wasabi: { monogram: 'W', hue: 'green' },
};

/** Rounded tinted square with the provider's monogram. Decorative: the row names the provider. */
export function ProviderTile({ type, size = 36 }: { type: S3ProviderType; size?: number }) {
  const theme = useAppTheme();
  const badge = PROVIDER_BADGES[type] ?? { monogram: '?', hue: 'gray' as Hue };
  const tint = theme.colors.hues[badge.hue];
  const long = badge.monogram.length >= 3;
  const fontSize = Math.round(size * (long ? 0.32 : 0.42));
  const shape = {
    width: size,
    height: size,
    borderRadius: size <= 36 ? radius.sm : Math.round(size * 0.24),
    ...continuousCorners,
  };
  return (
    // Opaque surface under the translucent tint keeps the hue clean on grouped backgrounds.
    <View aria-hidden style={[shape, { backgroundColor: theme.colors.surface }]}>
      <View style={[shape, { backgroundColor: tint.bg, alignItems: 'center', justifyContent: 'center' }]}>
        <Text
          variant="subhead"
          weight="bold"
          color="inherit"
          allowFontScaling={false}
          numberOfLines={1}
          style={{ color: tint.fg, fontSize, lineHeight: Math.round(fontSize * 1.2), letterSpacing: long ? 0.2 : 0 }}
        >
          {badge.monogram}
        </Text>
      </View>
    </View>
  );
}
