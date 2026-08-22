import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/src/api/client';
import { Card, Chip, Row } from '@/src/components/ui';
import { theme } from '@/src/theme/theme';
import type { CompanyInfo, Faq } from '@/src/types';

export default function FaqsScreen() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [topic, setTopic] = useState<string>('all');
  const [open, setOpen] = useState<Set<number>>(new Set());

  useEffect(() => {
    api().getFaqs().then(setFaqs);
    api().getCompanyInfo().then(setCompany);
  }, []);

  const topics = useMemo(
    () => ['all', ...new Set(faqs.map((f) => f.topic))],
    [faqs],
  );
  const visible = useMemo(
    () => (topic === 'all' ? faqs : faqs.filter((f) => f.topic === topic)),
    [faqs, topic],
  );

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      {company?.foodSafety.length ? (
        <Card style={styles.safetyCard}>
          <Text style={theme.text.heading}>Fresh & safe, always 🌿</Text>
          {company.foodSafety.slice(0, 4).map((f) => (
            <Text key={f} style={styles.safetyItem}>
              · {f}
            </Text>
          ))}
        </Card>
      ) : null}

      <Row style={{ gap: 8, flexWrap: 'wrap', marginVertical: theme.spacing(3) }}>
        {topics.map((t) => (
          <Chip
            key={t}
            small
            label={t === 'all' ? 'All' : t}
            selected={topic === t}
            onPress={() => setTopic(t)}
          />
        ))}
      </Row>

      <View style={{ gap: theme.spacing(2) }}>
        {visible.map((f, i) => {
          const expanded = open.has(i);
          return (
            <Pressable
              key={`${f.question}-${i}`}
              onPress={() => {
                const next = new Set(open);
                if (expanded) next.delete(i);
                else next.add(i);
                setOpen(next);
              }}
            >
              <Card>
                <Row style={{ justifyContent: 'space-between', gap: 8 }}>
                  <Text style={[theme.text.heading, { flex: 1 }]}>{f.question}</Text>
                  <Text style={{ color: theme.colors.primary, fontSize: 16 }}>
                    {expanded ? '−' : '+'}
                  </Text>
                </Row>
                {expanded ? <Text style={styles.answer}>{f.answer}</Text> : null}
              </Card>
            </Pressable>
          );
        })}
        {visible.length === 0 ? (
          <Text style={styles.muted}>FAQs loading…</Text>
        ) : null}
      </View>

      {company?.story ? (
        <>
          <Text style={styles.storyHeading}>Our story</Text>
          <Card>
            <Text style={styles.answer}>{company.story}</Text>
          </Card>
          {company.timeline.length > 0 ? (
            <Card style={{ marginTop: theme.spacing(2) }}>
              {company.timeline.map((t) => (
                <Row key={t.year} style={{ alignItems: 'flex-start', marginVertical: 4 }}>
                  <Text style={styles.timelineYear}>{t.year}</Text>
                  <Text style={[styles.answer, { flex: 1, marginTop: 0 }]}>
                    {t.event}
                  </Text>
                </Row>
              ))}
            </Card>
          ) : null}
        </>
      ) : null}
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  safetyCard: { backgroundColor: theme.colors.primarySoft },
  safetyItem: { ...theme.text.body, color: theme.colors.textMuted, marginTop: 4 },
  answer: {
    ...theme.text.body,
    color: theme.colors.textMuted,
    lineHeight: 21,
    marginTop: theme.spacing(2),
  },
  muted: { ...theme.text.caption, color: theme.colors.textMuted },
  storyHeading: {
    ...theme.text.title,
    color: theme.colors.text,
    marginTop: theme.spacing(6),
    marginBottom: theme.spacing(2.5),
  },
  timelineYear: {
    ...theme.text.label,
    color: theme.colors.primary,
    width: 76,
  },
});
