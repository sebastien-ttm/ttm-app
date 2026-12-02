import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ApiError } from '@/api/client';
import { staffAttendance } from '@/api/resources';
import type { TrainingAttendanceSession } from '@/api/types';
import { EmptyState, ErrorState, FullScreenLoading } from '@/components/Loading';
import { formatEventWhen } from '@/components/gestion/EmargementTab';
import { CheckRow } from '@/components/minibus/CheckRow';
import { COLORS, RADIUS, SPACING } from '@/config';
import { confirmAction } from '@/utils/confirm';

const DEFAULT_MAX = 500;

/** « 18 » ou « ≈ 18 » (nombre approximatif). */
function countLabel(session: TrainingAttendanceSession): string {
  if (!session.present) return '—';
  return `${session.present.approximate ? '≈ ' : ''}${session.present.count}`;
}

/** « 17 adhérents dans 2 groupes » : le total calculé des groupes d'entraînement du créneau. */
function groupsLabel(session: TrainingAttendanceSession): string {
  const { count, members } = session.groups;
  return `${members} adhérent${members > 1 ? 's' : ''} dans ${count} groupe${count > 1 ? 's' : ''}`;
}

/** « saisi par Luc Faure le 01/12 à 19:40 ». */
function recordedLabel(session: TrainingAttendanceSession): string | null {
  const present = session.present;
  if (!present) return null;
  const at = new Date(present.recordedAt);
  const when = `${at.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} à ${at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  return `Saisi${present.recordedBy ? ` par ${present.recordedBy}` : ''} le ${when}`;
}

/**
 * Vue « Effectifs » de l'onglet Entraînements de l'espace Staff : le nombre de personnes présentes à chaque créneau
 * des deux dernières semaines, saisi par un entraîneur ou un encadrant (exact, ou « approximatif »). Sous chaque créneau,
 * le total calculé automatiquement des adhérents réunis dans ses groupes d'entraînement sert de repère — et de valeur de
 * départ à reprendre d'un geste. Le back-office permet de corriger ces nombres.
 */
export function AttendanceTab() {
  const [sessions, setSessions] = useState<TrainingAttendanceSession[]>([]);
  const [maxCount, setMaxCount] = useState(DEFAULT_MAX);
  const [windowDays, setWindowDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openOcc, setOpenOcc] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await staffAttendance.list();
      setSessions(res.data);
      setMaxCount(res.maxCount);
      setWindowDays(res.windowDays);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  /** Remplace un créneau par sa nouvelle version (après saisie ou effacement) et referme son éditeur. */
  const onSaved = useCallback((updated: TrainingAttendanceSession) => {
    setSessions((list) => list.map((s) => (s.occ === updated.occ ? updated : s)));
    setOpenOcc(null);
  }, []);

  if (loading) return <FullScreenLoading />;
  if (error && sessions.length === 0) return <ErrorState message={error} onRetry={load} />;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <Text style={styles.sectionTitle}>👥 Effectifs des entraînements</Text>
      <Text style={styles.hint}>
        Indiquez le nombre de personnes présentes à chaque créneau des {windowDays} derniers jours ; cochez « approximatif » si
        le nombre n'est pas exact. Le total des groupes d'entraînement du créneau est calculé automatiquement.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {sessions.length === 0 ? (
        <EmptyState
          icon="👥"
          title="Aucun créneau récent"
          message="Les créneaux d'entraînement commencés depuis moins de deux semaines apparaîtront ici."
        />
      ) : (
        sessions.map((s) => (
          <SessionCard
            key={s.occ}
            session={s}
            maxCount={maxCount}
            open={openOcc === s.occ}
            onToggle={() => setOpenOcc((cur) => (cur === s.occ ? null : s.occ))}
            onSaved={onSaved}
          />
        ))
      )}
    </ScrollView>
  );
}

function SessionCard({ session, maxCount, open, onToggle, onSaved }: {
  session: TrainingAttendanceSession;
  maxCount: number;
  open: boolean;
  onToggle: () => void;
  onSaved: (updated: TrainingAttendanceSession) => void;
}) {
  const [count, setCount] = useState(session.present ? String(session.present.count) : '');
  const [approximate, setApproximate] = useState(session.present?.approximate ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recorded = recordedLabel(session);
  const digits = String(maxCount).length;

  /** À l'ouverture de l'éditeur, repart de la valeur enregistrée (une saisie abandonnée n'est pas conservée). */
  const toggle = () => {
    if (!open) {
      setCount(session.present ? String(session.present.count) : '');
      setApproximate(session.present?.approximate ?? false);
      setError(null);
    }
    onToggle();
  };

  const save = async () => {
    if (!/^\d+$/.test(count) || Number(count) > maxCount) {
      setError(`Indiquez un nombre de présents entre 0 et ${maxCount}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onSaved(await staffAttendance.set(session.occ, Number(count), approximate));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Enregistrement impossible. Réessayez.');
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    const ok = await confirmAction('Effacer le nombre de présents ?', `Le créneau « ${session.title} » redeviendra « non renseigné ».`, 'Effacer');
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      onSaved(await staffAttendance.clear(session.occ));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Suppression impossible. Réessayez.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.card, !session.present && styles.cardEmpty]}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${session.title}, ${session.present ? `${countLabel(session)} présents` : 'nombre de présents non renseigné'}`}
        style={({ pressed }) => [styles.head, pressed && { opacity: 0.7 }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={2}>{session.sportIcon} {session.title}</Text>
          <Text style={styles.sub}>
            {formatEventWhen(session.startsAt, false)}{session.location ? ` · ${session.location}` : ''}
          </Text>
          {session.groups.count > 0 ? (
            <Text style={styles.groups}>Groupes : {groupsLabel(session)}</Text>
          ) : null}
          {recorded ? <Text style={styles.recorded}>{recorded}</Text> : null}
        </View>
        <View style={styles.countBox}>
          <Text style={[styles.countNumber, !session.present && { color: COLORS.textSubtle }]}>{countLabel(session)}</Text>
          <Text style={styles.countLabel}>{session.present ? (session.present.approximate ? 'environ' : 'présents') : 'à saisir'}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textMuted} />
      </Pressable>

      {open && (
        <View style={styles.editor}>
          <Text style={styles.label}>Nombre de personnes présentes</Text>
          <TextInput
            value={count}
            onChangeText={(t) => setCount(t.replace(/\D/g, '').slice(0, digits))}
            placeholder="Ex : 18"
            placeholderTextColor={COLORS.textSubtle}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={digits}
            style={[styles.input, { maxWidth: 160 }]}
            editable={!busy}
            accessibilityLabel="Nombre de personnes présentes"
          />
          {session.groups.members > 0 ? (
            <Pressable
              onPress={() => setCount(String(Math.min(session.groups.members, maxCount)))}
              disabled={busy}
              style={[styles.reuse, busy && { opacity: 0.5 }]}
            >
              <Ionicons name="calculator-outline" size={16} color={COLORS.secondary} />
              <Text style={styles.reuseLabel}>Reprendre le total des groupes ({session.groups.members})</Text>
            </Pressable>
          ) : null}

          <View style={{ marginTop: SPACING.md }}>
            <CheckRow
              label="Nombre approximatif"
              hint="Cochez si vous n'avez pas pu compter précisément."
              checked={approximate}
              onChange={setApproximate}
              disabled={busy}
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <Pressable
              onPress={save}
              disabled={busy || count === ''}
              style={[styles.submit, (busy || count === '') && { opacity: 0.5 }]}
              accessibilityRole="button"
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitLabel}>Enregistrer</Text>}
            </Pressable>
            {session.present ? (
              <Pressable onPress={clear} disabled={busy} style={[styles.clear, busy && { opacity: 0.5 }]} accessibilityRole="button">
                <Text style={styles.clearLabel}>Effacer</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.sm },
  hint: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17, marginBottom: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
    overflow: 'hidden',
  },
  cardEmpty: { borderLeftColor: COLORS.warning },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: SPACING.md },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  groups: { fontSize: 12, color: COLORS.secondaryDark, marginTop: 4, fontWeight: '600' },
  recorded: { fontSize: 11, color: COLORS.textSubtle, marginTop: 2 },
  countBox: { alignItems: 'center', minWidth: 60 },
  countNumber: { fontSize: 22, fontWeight: '800', color: COLORS.success },
  countLabel: { fontSize: 11, color: COLORS.textMuted },
  editor: {
    paddingHorizontal: SPACING.md, paddingBottom: SPACING.md, paddingTop: SPACING.sm,
    borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.surfaceAlt,
  },
  label: { color: COLORS.text, fontWeight: '600', fontSize: 13, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 18, fontWeight: '700', color: COLORS.text, borderWidth: 1, borderColor: COLORS.border,
  },
  reuse: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, alignSelf: 'flex-start', paddingVertical: 4 },
  reuseLabel: { color: COLORS.secondary, fontWeight: '700', fontSize: 13 },
  error: {
    color: COLORS.error, backgroundColor: '#fee2e2', padding: 12, borderRadius: RADIUS.sm,
    marginBottom: SPACING.md, marginTop: SPACING.md, fontSize: 13, fontWeight: '500',
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: SPACING.md },
  submit: {
    flex: 1, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 13, alignItems: 'center',
  },
  submitLabel: { color: '#fff', fontWeight: '700', fontSize: 15 },
  clear: {
    paddingVertical: 13, paddingHorizontal: 16, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  clearLabel: { color: COLORS.error, fontWeight: '600', fontSize: 14 },
});
