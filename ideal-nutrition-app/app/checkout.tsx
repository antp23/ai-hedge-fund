import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { api } from '@/src/api/client';
import type { OrderQuote } from '@/src/api/client';
import { Button, Card, Chip, Divider, Row } from '@/src/components/ui';
import { notify } from '@/src/lib/confirm';
import { scheduleOrderReadyNotification } from '@/src/lib/notifications';
import { useCart } from '@/src/store/cartStore';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';
import type {
  DeliveryZone,
  PickupSlot,
  RewardsProgram,
  StoreLocation,
} from '@/src/types';

export default function CheckoutScreen() {
  const cart = useCart();
  const account = useSession((s) => s.account);
  const refresh = useSession((s) => s.refresh);

  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [rewards, setRewards] = useState<RewardsProgram | null>(null);
  const [zip, setZip] = useState(account?.defaultZip ?? '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [zone, setZone] = useState<DeliveryZone | null>(null);
  const [zipChecked, setZipChecked] = useState(false);
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [placing, setPlacing] = useState(false);

  // Only stores with reserved online-pickup days (mirrors the live site's
  // pickup-location list); walk-in-only stores are browsable under Locations.
  const stores = useMemo(
    () =>
      locations.filter(
        (l) =>
          l.kind !== 'delivery-area' && !l.comingSoon && l.pickupDays.length > 0,
      ),
    [locations],
  );

  useEffect(() => {
    api().getLocations().then(setLocations);
    api().getRewardsProgram().then(setRewards);
  }, []);

  useEffect(() => {
    if (cart.method === 'pickup' && cart.locationId) {
      api().getPickupSlots(cart.locationId).then(setSlots);
    }
  }, [cart.method, cart.locationId]);

  useEffect(() => {
    let cancelled = false;
    api()
      .quoteOrder({
        lines: cart.lines,
        kind: cart.kind,
        method: cart.method,
        planId: cart.planId ?? undefined,
        redeemPoints: cart.redeemPoints,
      })
      .then((q) => {
        if (!cancelled) setQuote(q);
      });
    return () => {
      cancelled = true;
    };
  }, [cart.lines, cart.kind, cart.method, cart.planId, cart.redeemPoints]);

  const checkZip = async () => {
    const z = await api().checkZip(zip);
    setZone(z);
    setZipChecked(true);
  };

  const redemptions = rewards?.redemptions ?? [];
  const points = account?.points ?? 0;

  const canPlace =
    cart.lines.length > 0 &&
    (cart.method === 'pickup'
      ? Boolean(cart.locationId && cart.pickupSlotId)
      : Boolean(street && city && zip && zipChecked && zone));

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const input = {
        lines: cart.lines,
        kind: cart.kind,
        method: cart.method,
        locationId: cart.locationId ?? undefined,
        pickupSlotId: cart.pickupSlotId ?? undefined,
        deliveryAddress:
          cart.method === 'delivery' ? { street, city, zip } : undefined,
        redeemPoints: cart.redeemPoints,
        planId: cart.planId ?? undefined,
      };
      const order = await api().placeOrder(input);
      if (cart.kind === 'subscription') {
        await api().startSubscription(input);
      }
      await scheduleOrderReadyNotification(order.id, cart.method);
      cart.clear();
      await refresh();
      router.replace(`/order/${order.id}`);
    } catch (e) {
      notify('Something went wrong', String(e));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Fulfillment</Text>
      <Row style={{ gap: 8 }}>
        <Chip
          label="🏬 Pickup"
          selected={cart.method === 'pickup'}
          onPress={() => cart.setMethod('pickup')}
        />
        <Chip
          label="🚚 Delivery"
          selected={cart.method === 'delivery'}
          onPress={() => cart.setMethod('delivery')}
        />
      </Row>

      {cart.method === 'pickup' ? (
        <>
          <Text style={styles.subheading}>Choose your store</Text>
          <View style={{ gap: theme.spacing(2) }}>
            {stores.map((loc) => (
              <Card
                key={loc.id}
                style={[
                  styles.locationCard,
                  cart.locationId === loc.id && styles.locationCardActive,
                ]}
              >
                <Text
                  onPress={() => cart.setLocation(loc.id)}
                  style={styles.locationName}
                >
                  {loc.name}
                </Text>
                <Text
                  onPress={() => cart.setLocation(loc.id)}
                  style={styles.locationAddress}
                >
                  {loc.address ?? loc.city}
                </Text>
              </Card>
            ))}
            {stores.length === 0 ? (
              <Text style={styles.note}>Loading stores…</Text>
            ) : null}
          </View>

          {cart.locationId ? (
            <>
              <Text style={styles.subheading}>Reserve a pickup window</Text>
              {groupSlots(slots).map(({ date, daySlots }) => (
                <View key={date} style={{ marginBottom: theme.spacing(2) }}>
                  <Text style={styles.slotDate}>{formatDate(date)}</Text>
                  <Row style={{ gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                    {daySlots.map((s) => (
                      <Chip
                        key={s.id}
                        small
                        label={s.available ? s.window : `${s.window} · full`}
                        selected={cart.pickupSlotId === s.id}
                        onPress={
                          s.available ? () => cart.setPickupSlot(s.id) : undefined
                        }
                      />
                    ))}
                  </Row>
                </View>
              ))}
            </>
          ) : null}
        </>
      ) : (
        <>
          <Text style={styles.subheading}>Delivery address</Text>
          <TextInput
            style={styles.input}
            placeholder="Street address"
            placeholderTextColor={theme.colors.textFaint}
            value={street}
            onChangeText={setStreet}
          />
          <TextInput
            style={styles.input}
            placeholder="City"
            placeholderTextColor={theme.colors.textFaint}
            value={city}
            onChangeText={setCity}
          />
          <Row style={{ gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="ZIP code"
              placeholderTextColor={theme.colors.textFaint}
              value={zip}
              onChangeText={(v) => {
                setZip(v);
                setZipChecked(false);
                setZone(null);
              }}
              keyboardType="number-pad"
              maxLength={5}
            />
            <Button label="Check" variant="secondary" onPress={checkZip} />
          </Row>
          {zipChecked ? (
            zone ? (
              <Card style={styles.zoneOk}>
                <Text style={styles.zoneOkText}>
                  ✅ We deliver to {zip} ({zone.name})
                  {zone.deliveryDays.length
                    ? ` — ${zone.deliveryDays.join(' & ')}`
                    : ''}
                </Text>
              </Card>
            ) : (
              <Card style={styles.zoneBad}>
                <Text style={styles.zoneBadText}>
                  We don’t deliver to {zip} yet — pickup is available at any store.
                </Text>
              </Card>
            )
          ) : null}
        </>
      )}

      {redemptions.length > 0 ? (
        <>
          <Text style={styles.subheading}>
            Redeem points · {points.toLocaleString()} available
          </Text>
          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <Chip
              label="None"
              selected={cart.redeemPoints === 0}
              onPress={() => cart.setRedeemPoints(0)}
            />
            {redemptions.map((r) => (
              <Chip
                key={r.id}
                label={`${r.points} pts → $${r.amountOff} off`}
                selected={cart.redeemPoints === r.points}
                onPress={
                  points >= r.points
                    ? () => cart.setRedeemPoints(r.points)
                    : undefined
                }
              />
            ))}
          </Row>
        </>
      ) : null}

      {quote ? (
        <Card style={{ marginTop: theme.spacing(5) }}>
          <SummaryRow label="Subtotal" value={quote.subtotal} />
          {quote.discount > 0 ? (
            <SummaryRow label="Subscription savings" value={-quote.discount} accent />
          ) : null}
          {quote.pointsDiscount > 0 ? (
            <SummaryRow label="Points redeemed" value={-quote.pointsDiscount} accent />
          ) : null}
          <SummaryRow
            label={cart.method === 'delivery' ? 'Delivery' : 'Pickup'}
            value={quote.deliveryFee}
            freeLabel={cart.method === 'delivery' ? 'FREE' : 'FREE'}
          />
          <Divider />
          <SummaryRow label="Total" value={quote.total} bold />
          <Text style={styles.note}>
            Demo checkout — payment is simulated. Production connects Shopify
            Checkout / Apple Pay / Google Pay.
          </Text>
          <Button
            label={
              cart.kind === 'subscription'
                ? `Start subscription · $${quote.total.toFixed(2)}/wk`
                : `Place order · $${quote.total.toFixed(2)}`
            }
            disabled={!canPlace}
            loading={placing}
            onPress={placeOrder}
            style={{ marginTop: theme.spacing(3) }}
          />
        </Card>
      ) : null}
      <View style={{ height: 48 }} />
    </ScrollView>
  );
}

function groupSlots(slots: PickupSlot[]): { date: string; daySlots: PickupSlot[] }[] {
  const map = new Map<string, PickupSlot[]>();
  for (const s of slots) {
    map.set(s.date, [...(map.get(s.date) ?? []), s]);
  }
  return [...map.entries()].map(([date, daySlots]) => ({ date, daySlots }));
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function SummaryRow({
  label,
  value,
  bold,
  accent,
  freeLabel,
}: {
  label: string;
  value: number;
  bold?: boolean;
  accent?: boolean;
  freeLabel?: string;
}) {
  const display =
    value === 0 && freeLabel
      ? freeLabel
      : value < 0
        ? `−$${Math.abs(value).toFixed(2)}`
        : `$${value.toFixed(2)}`;
  return (
    <Row style={{ justifyContent: 'space-between', marginVertical: 3 }}>
      <Text
        style={[
          theme.text.body,
          { color: accent ? theme.colors.primary : theme.colors.textMuted },
          bold && { ...theme.text.heading, color: theme.colors.text },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          theme.text.body,
          {
            color:
              value === 0 && freeLabel
                ? theme.colors.primary
                : accent
                  ? theme.colors.primary
                  : theme.colors.text,
          },
          bold && theme.text.heading,
        ]}
      >
        {display}
      </Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  heading: { ...theme.text.title, color: theme.colors.text, marginBottom: theme.spacing(3) },
  subheading: {
    ...theme.text.heading,
    color: theme.colors.text,
    marginTop: theme.spacing(5),
    marginBottom: theme.spacing(2),
  },
  locationCard: { padding: theme.spacing(3) },
  locationCardActive: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
  },
  locationName: { ...theme.text.heading, color: theme.colors.text },
  locationAddress: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 2 },
  slotDate: { ...theme.text.label, color: theme.colors.text },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing(3.5),
    paddingVertical: theme.spacing(3),
    marginBottom: theme.spacing(2),
    ...theme.text.body,
    color: theme.colors.text,
  },
  zoneOk: { backgroundColor: theme.colors.accentSoft, marginTop: theme.spacing(2) },
  zoneOkText: { ...theme.text.label, color: '#1d7a68' },
  zoneBad: { backgroundColor: '#faeae6', marginTop: theme.spacing(2) },
  zoneBadText: { ...theme.text.label, color: theme.colors.danger },
  note: { ...theme.text.caption, color: theme.colors.textFaint, marginTop: theme.spacing(2) },
});
