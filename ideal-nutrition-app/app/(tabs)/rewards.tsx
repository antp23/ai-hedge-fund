import React, { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/src/api/client';
import { Badge, Button, Card, Divider, Row } from '@/src/components/ui';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';
import type { RewardsProgram, RewardTier } from '@/src/types';

export default function RewardsScreen() {
  const account = useSession((s) => s.account);
  const [program, setProgram] = useState<RewardsProgram | null>(null);

  useEffect(() => {
    api().getRewardsProgram().then(setProgram);
  }, []);

  if (!program || !account) {
    return <SafeAreaView style={styles.safe} edges={['top']} />;
  }

  const tiers = [...program.tiers].sort((a, b) => a.threshold - b.threshold);
  const currentIndex = Math.max(
    0,
    tiers.findIndex((t) => t.id === account.tierId),
  );
  const currentTier: RewardTier | undefined = tiers[currentIndex];
  const nextTier: RewardTier | undefined = tiers[currentIndex + 1];
  const progress = nextTier
    ? Math.min(
        1,
        (account.lifetimePoints - (currentTier?.threshold ?? 0)) /
          Math.max(1, nextTier.threshold - (currentTier?.threshold ?? 0)),
      )
    : 1;

  const shareReferral = () => {
    Share.share({
      message: `Get fresh, chef-crafted meals from Ideal Nutrition! Use my code ${account.referralCode} for a discount on your first order. 🥗`,
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Ideal Rewards</Text>

        <Card style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Available points</Text>
          <Text style={styles.balanceValue}>{account.points.toLocaleString()}</Text>
          {currentTier ? (
            <Row style={{ gap: 8, marginTop: 4 }}>
              <Badge label={`${currentTier.name} member`} tone="gold" />
              <Text style={styles.balanceMeta}>
                {account.lifetimePoints.toLocaleString()} lifetime points
              </Text>
            </Row>
          ) : null}
          {nextTier ? (
            <>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { flex: progress }]} />
                <View style={{ flex: 1 - progress }} />
              </View>
              <Text style={styles.progressLabel}>
                {Math.max(
                  0,
                  nextTier.threshold - account.lifetimePoints,
                ).toLocaleString()}{' '}
                points to {nextTier.name}
              </Text>
            </>
          ) : null}
        </Card>

        <Text style={styles.section}>Redeem</Text>
        <View style={{ gap: theme.spacing(2) }}>
          {program.redemptions.map((r) => (
            <Card key={r.id} style={styles.redeemCard}>
              <View style={{ flex: 1 }}>
                <Text style={theme.text.heading}>{r.label}</Text>
                <Text style={styles.redeemPoints}>{r.points} points</Text>
              </View>
              <Badge
                label={account.points >= r.points ? 'Available' : 'Keep earning'}
                tone={account.points >= r.points ? 'green' : 'neutral'}
              />
            </Card>
          ))}
          {program.redemptions.length === 0 ? (
            <Text style={styles.muted}>Redemption catalog loading…</Text>
          ) : null}
        </View>

        <Text style={styles.section}>How you earn</Text>
        <Card>
          {program.earnRules.map((rule, i) => (
            <View key={rule.action}>
              {i > 0 ? <Divider /> : null}
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[theme.text.body, { color: theme.colors.text, flex: 1 }]}>
                  {rule.action}
                </Text>
                <Text style={styles.earnPoints}>
                  +{rule.points} {rule.unit}
                </Text>
              </Row>
            </View>
          ))}
        </Card>

        <Text style={styles.section}>Membership tiers (preview)</Text>
        <View style={{ gap: theme.spacing(2) }}>
          {tiers.map((t, i) => (
            <Card
              key={t.id}
              style={[
                i === currentIndex && {
                  borderWidth: 2,
                  borderColor: theme.colors.gold,
                },
              ]}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={theme.text.heading}>{t.name}</Text>
                <Text style={styles.muted}>
                  {t.threshold === 0
                    ? 'Everyone'
                    : `${t.threshold.toLocaleString()}+ pts`}
                </Text>
              </Row>
              {t.perks.map((p) => (
                <Text key={p} style={styles.perk}>
                  · {p}
                </Text>
              ))}
            </Card>
          ))}
        </View>

        {program.referral ? (
          <Card style={styles.referralCard}>
            <Text style={theme.text.heading}>Refer a friend 🎁</Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>
              They get {program.referral.give}. You get {program.referral.get}.
            </Text>
            <Row style={{ gap: 8, marginTop: theme.spacing(3) }}>
              <View style={styles.codeBox}>
                <Text style={styles.code}>{account.referralCode}</Text>
              </View>
              <Button label="Share" onPress={shareReferral} />
            </Row>
          </Card>
        ) : null}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  title: { ...theme.text.hero, color: theme.colors.text, marginBottom: theme.spacing(3) },
  balanceCard: { backgroundColor: theme.colors.primary },
  balanceLabel: { ...theme.text.label, color: '#cfe8d2' },
  balanceValue: { fontSize: 40, fontWeight: '800', color: '#ffffff' },
  balanceMeta: { ...theme.text.caption, color: '#cfe8d2' },
  progressTrack: {
    flexDirection: 'row',
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 4,
    marginTop: theme.spacing(3),
    overflow: 'hidden',
  },
  progressFill: { backgroundColor: theme.colors.gold, borderRadius: 4 },
  progressLabel: { ...theme.text.caption, color: '#cfe8d2', marginTop: 6 },
  section: {
    ...theme.text.title,
    color: theme.colors.text,
    marginTop: theme.spacing(6),
    marginBottom: theme.spacing(2.5),
  },
  redeemCard: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing(2) },
  redeemPoints: { ...theme.text.caption, color: theme.colors.primary, marginTop: 2 },
  earnPoints: { ...theme.text.label, color: theme.colors.primary },
  muted: { ...theme.text.caption, color: theme.colors.textMuted },
  perk: { ...theme.text.body, color: theme.colors.textMuted, marginTop: 4 },
  referralCard: { marginTop: theme.spacing(6), backgroundColor: theme.colors.accentSoft },
  codeBox: {
    flex: 1,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { ...theme.text.heading, color: theme.colors.primary, letterSpacing: 1 },
});
