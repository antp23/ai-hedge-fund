import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { api } from '@/src/api/client';
import { Badge, Card, Chip, Row } from '@/src/components/ui';
import { theme } from '@/src/theme/theme';
import type { DeliveryZone, StoreLocation } from '@/src/types';

export default function LocationsScreen() {
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [filter, setFilter] = useState<'stores' | 'delivery'>('stores');

  useEffect(() => {
    api().getLocations().then(setLocations);
    api().getDeliveryZones().then(setZones);
  }, []);

  const stores = useMemo(
    () => locations.filter((l) => l.kind !== 'delivery-area'),
    [locations],
  );

  const openMaps = (loc: StoreLocation) => {
    const q = encodeURIComponent(loc.address ?? `Ideal Nutrition ${loc.city} FL`);
    Linking.openURL(`https://maps.apple.com/?q=${q}`).catch(() => {
      Linking.openURL(`https://maps.google.com/?q=${q}`);
    });
  };

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      <Row style={{ gap: 8, marginBottom: theme.spacing(3) }}>
        <Chip
          label={`🏬 Stores (${stores.length})`}
          selected={filter === 'stores'}
          onPress={() => setFilter('stores')}
        />
        <Chip
          label={`🚚 Delivery zones (${zones.length})`}
          selected={filter === 'delivery'}
          onPress={() => setFilter('delivery')}
        />
      </Row>

      {filter === 'delivery' ? (
        <View style={{ gap: theme.spacing(2.5) }}>
          {zones.map((z) => (
            <Card key={z.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[theme.text.heading, { flex: 1 }]}>{z.name}</Text>
                <Badge label={`${z.zips.length} ZIPs`} tone="mint" />
              </Row>
              {z.deliveryDays.length > 0 ? (
                <Text style={styles.address}>
                  Delivery days: {z.deliveryDays.join(', ')} · 8 AM – 8 PM
                </Text>
              ) : null}
              {z.notes ? <Text style={styles.hours}>{z.notes}</Text> : null}
            </Card>
          ))}
          {zones.length === 0 ? (
            <Text style={styles.muted}>Loading delivery zones…</Text>
          ) : null}
        </View>
      ) : (
      <View style={{ gap: theme.spacing(2.5) }}>
        {stores.map((loc) => (
          <Card key={loc.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[theme.text.heading, { flex: 1 }]}>{loc.name}</Text>
              {loc.comingSoon ? (
                <Badge label="Coming soon" tone="gold" />
              ) : loc.kind === 'store' ? (
                <Badge label="Retail store" tone="green" />
              ) : loc.kind === 'pickup-point' ? (
                <Badge label="Pickup point" tone="mint" />
              ) : (
                <Badge label="Delivery" tone="mint" />
              )}
            </Row>
            {loc.address ? (
              <Text style={styles.address}>{loc.address}</Text>
            ) : (
              <Text style={styles.address}>{loc.city}, FL</Text>
            )}
            {loc.hours.length > 0 ? (
              <View style={{ marginTop: theme.spacing(2) }}>
                {loc.hours.map((h) => (
                  <Text key={h.days} style={styles.hours}>
                    {h.days}: {h.open} – {h.close}
                  </Text>
                ))}
              </View>
            ) : null}
            {loc.services.length > 0 ? (
              <Row style={{ gap: 6, flexWrap: 'wrap', marginTop: theme.spacing(2) }}>
                {loc.services.map((s) => (
                  <Badge key={s} label={s} tone="neutral" />
                ))}
              </Row>
            ) : null}
            {!loc.comingSoon && loc.kind !== 'delivery-area' ? (
              <Row style={{ gap: theme.spacing(4), marginTop: theme.spacing(3) }}>
                <Pressable onPress={() => openMaps(loc)}>
                  <Text style={styles.action}>Directions →</Text>
                </Pressable>
                {loc.phone ? (
                  <Pressable onPress={() => Linking.openURL(`tel:${loc.phone}`)}>
                    <Text style={styles.action}>Call</Text>
                  </Pressable>
                ) : null}
              </Row>
            ) : null}
          </Card>
        ))}
        {stores.length === 0 ? (
          <Text style={styles.muted}>Loading locations…</Text>
        ) : null}
      </View>
      )}
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  address: { ...theme.text.body, color: theme.colors.textMuted, marginTop: 4 },
  hours: { ...theme.text.caption, color: theme.colors.textMuted, lineHeight: 18 },
  action: { ...theme.text.label, color: theme.colors.primary },
  muted: { ...theme.text.caption, color: theme.colors.textMuted },
});
