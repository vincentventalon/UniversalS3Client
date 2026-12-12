import React from 'react';
import { Image, Linking, View } from 'react-native';
import {
  continuousCorners,
  Header,
  Icon,
  makeStyles,
  radius,
  Row,
  Screen,
  Section,
  space,
  Text,
  useToast,
} from '../ui';

const LINKS = {
  review: 'https://apps.apple.com/app/id6747045182?action=write-review',
  issues: 'https://github.com/vincentventalon/UniversalS3Client/issues',
  github: 'https://github.com/vincentventalon/UniversalS3Client',
  x: 'https://x.com/10x_vibecoding',
  privacy: 'https://universals3client.com/privacy',
} as const;

interface SettingsProps {
  onBack: () => void;
  /** `expo.version` from app.json. */
  appVersion: string;
  /** Saved connections, for the "Remove All" row (hidden at 0). */
  connectionCount?: number;
  /** Asks for confirmation, then removes every saved connection. */
  onRemoveAll?: () => void;
}

export default function Settings({ onBack, appVersion, connectionCount = 0, onRemoveAll }: SettingsProps) {
  const styles = useStyles();
  const toast = useToast();

  const open = (url: string, name: string) => {
    Linking.openURL(url).catch(() => toast.error(`Couldn't open ${name}.`));
  };

  const external = <Icon name="open-in-new" size={18} color="tertiary" />;

  return (
    <Screen header={<Header title="Settings" onBack={onBack} backLabel="Buckets" />} scroll>
      <View style={styles.hero}>
        <Image
          source={require('../../assets/aws_buckets3.png')}
          style={styles.icon}
          accessibilityIgnoresInvertColors
          aria-hidden
        />
        <Text variant="title3" align="center" accessibilityRole="header">
          Universal S3 Client
        </Text>
        <Text variant="subhead" color="secondary" align="center" style={styles.tagline}>
          Free and open source. No ads, no tracking.
        </Text>
      </View>

      <Section footer="A review helps other people find the app. Thank you!">
        <Row
          title="Rate on the App Store"
          icon="star-outline"
          iconTone="warning"
          trailing={external}
          onPress={() => open(LINKS.review, 'the App Store')}
        />
      </Section>

      <Section
        title="Feedback"
        footer="Found a bug or have an idea? Open an issue on GitHub. Pull requests are welcome too."
      >
        <Row
          title="Report a Bug or Idea"
          icon="bug-outline"
          trailing={external}
          onPress={() => open(LINKS.issues, 'GitHub')}
        />
        <Row
          title="Source Code on GitHub"
          icon="github"
          iconTone="neutral"
          trailing={external}
          onPress={() => open(LINKS.github, 'GitHub')}
        />
        <Row
          title="Follow on X"
          subtitle="@10x_vibecoding"
          icon="twitter"
          iconTone="neutral"
          trailing={external}
          onPress={() => open(LINKS.x, 'X')}
        />
      </Section>

      <Section
        title="About"
        footer="Hi, I'm Vincent! I built this app to help developers and power users manage their S3 storage. It's a passion project I maintain in my free time."
      >
        <Row title="Version" value={appVersion} icon="information-outline" iconTone="neutral" />
        <Row
          title="Privacy Policy"
          icon="shield-lock-outline"
          iconTone="neutral"
          trailing={external}
          onPress={() => open(LINKS.privacy, 'the privacy policy')}
        />
      </Section>

      {connectionCount > 0 && onRemoveAll ? (
        <Section
          title="Data"
          footer={`Removes the ${
            connectionCount === 1 ? 'saved connection' : `${connectionCount} saved connections`
          } and their keys from this device. Your buckets and files aren't affected.`}
        >
          <Row
            title={connectionCount === 1 ? 'Remove Saved Bucket' : 'Remove All Buckets'}
            icon="delete-sweep-outline"
            destructive
            onPress={onRemoveAll}
          />
        </Section>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  hero: {
    alignItems: 'center',
    paddingTop: space.sm,
    paddingBottom: space.xxl,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    marginBottom: space.md,
    ...continuousCorners,
  },
  tagline: {
    marginTop: space.xxs,
  },
}));
