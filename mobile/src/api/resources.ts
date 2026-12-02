import type { LiveState } from '@/hooks/useLiveSync';

import { api } from './client';
import type {
  BoardItemInput,
  BoardMeetingDetail,
  BoardMeetingSummary,
  BoardOpenAction,
  BoardOption,
  MinibusBookingDetail,
  MinibusCheckInput,
  MinibusCheckType,
  MinibusList,
  MinibusRequestInput,
  VolunteerApplication,
  VolunteerApplicationStatus,
  VolunteerCampaign,
  VolunteerCampaignRef,
  VolunteerManageResponse,
  VolunteerPoleForViewer,
  VolunteerRoleDetail,
  AdminNotice,
  StaffYouth,
  YouthDocument,
  YouthDocumentKind,
  YouthDocumentsDetail,
  ArticleAttachment,
  TrainingGroup,
  TrainingGroupComment,
  TrainingGroupInput,
  SlotGroups,
  TrainingGroupStaffCandidate,
  TrainingGroupsMine,
  Article,
  Banner,
  BibOffer,
  BibOfferInput,
  Survey,
  SurveyAnswers,
  SurveySummary,
  CharterAnswers,
  CharterStatus,
  Comment,
  CarpoolBoard,
  CarpoolKind,
  CarpoolOffer,
  CarpoolRole,
  CommitteeResponse,
  StaffResponse,
  EventItem,
  EventOrderItem,
  GouterPlanning,
  MarketplaceConversation,
  MarketplaceConversationSummary,
  MarketplaceListing,
  MarketplaceListingSummary,
  MarketplaceMessage,
  MenuItem,
  Paginated,
  PerfTestAllure,
  PerfTestDeclaration,
  PerfTestEntryState,
  CapRow,
  CapState,
  CapsLive,
  CheckInLive,
  CheckInSheet,
  CheckInState,
  EventAttendees,
  PerfTestsLive,
  StaffCheckInEvent,
  StaffCheckInTraining,
  StaffDirectorySeason,
  StaffMember,
  StaffPerfTestSession,
  StaffPerfTestSheet,
  PerfTestsMineResponse,
  PerfTestsResponse,
  PhotoAlbum,
  PhotoAlbumCoverResult,
  PhotoAlbumPage,
  PhotoAuthor,
  PhotoImage,
  PoolBadge,
  PushTopicSetting,
  RaceCourseInput,
  RaceProposal,
  RaceProposalInput,
  RaceTypeOption,
  RaceVote,
  StaffAbsenceReason,
  StaffPresence,
  StaffPresenceStatus,
  StaffPresenceTemplateSlot,
  StaffPresenceWeek,
  StaticPage,
  StaticPageNode,
  StaticPageSummary,
  TrainingPlan,
  TrainingRegistration,
  TrainingAttendanceSession,
  TrainingRegistrationDetail,
  StageDetail,
  StageSummary,
  TrainingSlot,
  TripDetail,
  TripSummary,
  WeeklySchedule,
} from './types';

export const articles = {
  /** `limit` : articles par page (le serveur accepte 1 à 50, 20 par défaut). */
  list: (page = 1, limit?: number) =>
    api.get<Paginated<Article>>(`/api/articles?page=${page}${limit ? `&limit=${limit}` : ''}`),
  get: (id: number) => api.get<Article>(`/api/articles/${id}`),
  comments: (id: number, page = 1) =>
    api.get<Paginated<Comment>>(`/api/articles/${id}/comments?page=${page}`),
  addComment: (id: number, content: string, parentId?: number | null) =>
    api.post<Comment>(`/api/articles/${id}/comments`, {
      content,
      ...(parentId ? { parentId } : {}),
    }),
  toggleReaction: (id: number, emoji: string) =>
    api.put<{
      action: 'added' | 'removed';
      emoji: string;
      reactionCounts: Record<string, number>;
      /** Réactions du user courant après l'opération (0 ou 1 emoji — exclusif). */
      myReactions: string[];
    }>(
      `/api/articles/${id}/reactions`,
      { emoji },
    ),
};

export const trainingPlans = {
  list: (page = 1) => api.get<Paginated<TrainingPlan>>(`/api/training-plans?page=${page}`),
  get: (id: number) => api.get<TrainingPlan>(`/api/training-plans/${id}`),
};

/** Tests chronométrés (1500 m et 2000 m course, 400 m nage, montée vélo) : temps de tous les adhérents, par saison d'entraînement. */
export const perfTests = {
  /** Mes demandes de temps déclarés (en attente, acceptées, refusées). */
  declarations: () => api.get<{ data: PerfTestDeclaration[] }>('/api/perf-tests/declarations'),
  /** Déclare un temps pris individuellement ; les entraîneurs l'acceptent ou le refusent. date = YYYY-MM-DD. */
  declare: (payload: { test: string; poolLength: number | null; date: string; time: string; comment?: string }) =>
    api.post<PerfTestDeclaration>('/api/perf-tests/declarations', payload),
  /** Annule ma demande tant qu'elle est en attente. */
  cancelDeclaration: (id: number) => api.delete<{ ok: boolean }>(`/api/perf-tests/declarations/${id}`),
  /** « Mon évolution » : tous mes temps, toutes saisons, par épreuve. */
  mine: () => api.get<PerfTestsMineResponse>('/api/perf-tests/mine'),
  /** Mes allures du club (1 à 5), une épreuve par sport (la dernière passée), d'après mes temps ; vide sans temps. */
  allures: () => api.get<{ data: PerfTestAllure[] }>('/api/perf-tests/allures'),
  /** season = année de début de la saison (2025 → saison 2025-2026) ; défaut : la plus récente avec des temps. */
  list: (season?: number) => api.get<PerfTestsResponse>(`/api/perf-tests${season ? `?season=${season}` : ''}`),
};

/** Nombre de personnes présentes aux créneaux d'entraînement — entraîneurs et encadrants. `occ` désigne le créneau. */
export const staffAttendance = {
  /** Créneaux des deux dernières semaines (commencés, non annulés), du plus récent au plus ancien. */
  list: () => api.get<{ data: TrainingAttendanceSession[]; maxCount: number; windowDays: number }>('/api/staff/training-attendance'),
  set: (occ: string, count: number, approximate: boolean) =>
    api.put<TrainingAttendanceSession>(`/api/staff/training-attendance/${occ}`, { count, approximate }),
  clear: (occ: string) => api.delete<TrainingAttendanceSession>(`/api/staff/training-attendance/${occ}`),
};

/** Émargement de la présence aux événements soumis au vote — entraîneurs et membres du CoDir. */
export const staffCheckIn = {
  events: () => api.get<{ data: StaffCheckInEvent[] }>('/api/staff/check-in/events'),
  sheet: (eventId: number) => api.get<CheckInSheet>(`/api/staff/check-in/events/${eventId}`),
  /** État en direct (émargés et votes) ; version = dernière reçue, pour ne rien renvoyer si rien n'a changé. */
  state: (eventId: number, version: string | null) =>
    api.get<LiveState<CheckInLive>>(`/api/staff/check-in/events/${eventId}/state${version ? `?v=${version}` : ''}`),
  setChecked: (eventId: number, userId: number, checked: boolean) =>
    api.put<CheckInState>(`/api/staff/check-in/events/${eventId}/members/${userId}`, { checked }),

  // ---- Entraînements sur inscription : mêmes formes que pour les événements (`occ` désigne l'occurrence du créneau) ----
  trainings: () => api.get<{ data: StaffCheckInTraining[] }>('/api/staff/check-in/trainings'),
  trainingSheet: (occ: string) => api.get<CheckInSheet>(`/api/staff/check-in/trainings/${occ}`),
  trainingState: (occ: string, version: string | null) =>
    api.get<LiveState<CheckInLive>>(`/api/staff/check-in/trainings/${occ}/state${version ? `?v=${version}` : ''}`),
  setTrainingChecked: (occ: string, userId: number, checked: boolean) =>
    api.put<CheckInState>(`/api/staff/check-in/trainings/${occ}/members/${userId}`, { checked }),
};

/** Émargement de la remise des bonnets du club — entraîneurs uniquement. */
export const staffCaps = {
  list: () => api.get<{ data: CapRow[]; total: number; received: number }>('/api/staff/caps'),
  /** État en direct (adhérents ayant reçu un bonnet). */
  state: (version: string | null) =>
    api.get<LiveState<CapsLive>>(`/api/staff/caps/state${version ? `?v=${version}` : ''}`),
  /** expectedCount = remises affichées à l'écran : si un autre est passé entre-temps, le serveur refuse (409) au lieu de compter deux bonnets. */
  give: (userId: number, expectedCount?: number) => api.post<CapState>(`/api/staff/caps/${userId}/give`, { expectedCount }),
  undo: (userId: number, expectedCount?: number) => api.post<CapState>(`/api/staff/caps/${userId}/undo`, { expectedCount }),
};

/** Saisie des temps des tests chronométrés en cours ou récents — entraîneurs uniquement. */
export const staffPerfTests = {
  list: () => api.get<{ data: StaffPerfTestSession[] }>('/api/staff/perf-tests'),
  sheet: (sessionId: number) => api.get<StaffPerfTestSheet>(`/api/staff/perf-tests/${sessionId}`),
  /** État en direct (temps saisis). */
  state: (sessionId: number, version: string | null) =>
    api.get<LiveState<PerfTestsLive>>(`/api/staff/perf-tests/${sessionId}/state${version ? `?v=${version}` : ''}`),
  /** time vide = efface le temps ; 422 « Temps illisible » si le format n'est pas reconnu. */
  saveTime: (sessionId: number, userId: number, time: string) =>
    api.put<PerfTestEntryState>(`/api/staff/perf-tests/${sessionId}/results/${userId}`, { time }),
};

/** Annuaire des adhérents (nom, prénom, téléphone) — réservé aux profils entraîneur / encadrant. */
export const staffDirectory = {
  list: () => api.get<{ data: StaffMember[]; total: number; season: StaffDirectorySeason | null }>('/api/staff/members'),
};

/**
 * Groupes d'entraînement à la volée : un encadrant / entraîneur crée son groupe avant une séance ; les adhérents ajoutés
 * le voient dans l'onglet Entraînement. `get` est un état en direct (voir useLiveSync).
 */
export const trainingGroups = {
  mine: () => api.get<TrainingGroupsMine>('/api/training-groups/mine'),
  /** `occ` : séance du groupe, pour repérer les encadrants qui ont déjà un groupe sur cette séance. */
  staffCandidates: (occ?: string | null) =>
    api.get<{ data: TrainingGroupStaffCandidate[] }>(`/api/training-groups/staff-candidates${occ ? `?occ=${encodeURIComponent(occ)}` : ''}`),
  get: (id: number, version: string | null) =>
    api.get<LiveState<TrainingGroup>>(`/api/training-groups/${id}${version ? `?v=${encodeURIComponent(version)}` : ''}`),
  create: (input: TrainingGroupInput) => api.post<TrainingGroup>('/api/training-groups', input),
  update: (id: number, input: { name?: string; info?: string; capacity?: number; paceLevel?: number | null; speed?: string }) =>
    api.patch<TrainingGroup>(`/api/training-groups/${id}`, input),
  setMembers: (id: number, memberIds: number[]) =>
    api.put<TrainingGroup>(`/api/training-groups/${id}/members`, { memberIds }),
  setCoaches: (id: number, coachIds: number[]) =>
    api.put<TrainingGroup>(`/api/training-groups/${id}/coaches`, { coachIds }),
  leave: (id: number) => api.post<{ ok: boolean }>(`/api/training-groups/${id}/leave`, {}),
  /** Les groupes d'un créneau, pour en choisir un depuis le détail du créneau. */
  forSlot: (slot: SlotRef) => {
    const p = slotRefParams(slot);
    const qs = `week=${encodeURIComponent(p.week)}${p.templateId !== undefined ? `&templateId=${p.templateId}` : `&slotId=${p.slotId}`}`;
    return api.get<SlotGroups>(`/api/training-groups/for-slot?${qs}`);
  },
  /** Je choisis ce groupe pour la séance (je quitte celui que j'avais choisi). Refus (complet, séance commencée) : ApiError 409. */
  join: (id: number) => api.put<SlotGroups>(`/api/training-groups/${id}/membership`, {}),
  /** Je quitte ce groupe. */
  leaveAsMember: (id: number) => api.delete<SlotGroups>(`/api/training-groups/${id}/membership`),
  close: (id: number) => api.post<{ ok: boolean }>(`/api/training-groups/${id}/close`, {}),
  addComment: (id: number, input: { content?: string; latitude?: number; longitude?: number }) =>
    api.post<TrainingGroupComment>(`/api/training-groups/${id}/comments`, input),
  deleteComment: (id: number, commentId: number) =>
    api.delete<{ ok: boolean }>(`/api/training-groups/${id}/comments/${commentId}`),
  /** Ajoute une trace GPX (multipart). */
  addAttachment: (id: number, file: Blob, name: string) => {
    const form = new FormData();
    form.append('file', file, name);
    return api.post<ArticleAttachment>(`/api/training-groups/${id}/attachments`, form);
  },
  deleteAttachment: (id: number, attachmentId: number) =>
    api.delete<{ ok: boolean }>(`/api/training-groups/${id}/attachments/${attachmentId}`),
  setPosition: (id: number, position: { latitude: number; longitude: number; accuracy?: number }) =>
    api.put<{ ok: boolean }>(`/api/training-groups/${id}/position`, position),
  stopPosition: (id: number) => api.delete<{ ok: boolean }>(`/api/training-groups/${id}/position`),
};

/**
 * Documents des jeunes (fiche sanitaire, autorisation de rentrer seul, et autorisation de sortie du territoire pour
 * chaque stage) : déposés par le jeune, ses parents ou le staff ; consultables par eux, le staff et les administrateurs.
 * `overview` : vue d'ensemble du staff. `stageId` : obligatoire pour l'autorisation de sortie du territoire.
 */
export const youthDocuments = {
  overview: () => api.get<{ data: StaffYouth[]; total: number }>('/api/staff/youth'),
  get: (youthId: number) => api.get<YouthDocumentsDetail>(`/api/youth-documents/${youthId}`),
  /** Dépose (ou remplace) le document d'un type. `validUntil` : AAAA-MM-JJ, facultatif. */
  upload: (youthId: number, kind: YouthDocumentKind, file: Blob, name: string, validUntil?: string | null, stageId?: number | null) => {
    const form = new FormData();
    form.append('type', kind);
    form.append('file', file, name);
    if (validUntil) form.append('validUntil', validUntil);
    if (stageId) form.append('stageId', String(stageId));
    return api.post<YouthDocument>(`/api/youth-documents/${youthId}`, form);
  },
  remove: (youthId: number, kind: YouthDocumentKind, stageId?: number | null) =>
    api.delete<{ ok: boolean }>(`/api/youth-documents/${youthId}/${kind}${stageId ? `?stageId=${stageId}` : ''}`),
};

/** Notifications push web (PWA) : configuration serveur et abonnement de ce navigateur. */
export const webPush = {
  config: () => api.get<{ enabled: boolean; publicKey: string | null }>('/api/me/push/config'),
  subscribe: (subscription: unknown) => api.post<{ ok: boolean }>('/api/me/push/subscriptions', subscription),
  unsubscribe: (endpoint: string) => api.delete<void>('/api/me/push/subscriptions', { body: { endpoint } }),
  /** Envoie tout de suite une notification de test à mes appareils abonnés. */
  test: () => api.post<{ sent: number; failed: number }>('/api/me/push/test', {}),
  /** Sujets de notification (par adhérent, valables pour tous ses appareils) et leur état. */
  topics: () => api.get<{ data: PushTopicSetting[] }>('/api/me/push/topics'),
  /** Active / désactive des sujets : { event: false, article: true… }. Renvoie la liste à jour. */
  setTopics: (topics: Record<string, boolean>) => api.put<{ data: PushTopicSetting[] }>('/api/me/push/topics', { topics }),
};

export const trainingSchedule = {
  /** week au format YYYY-MM-DD (n'importe quel jour de la semaine ciblée). */
  week: (week?: string) => {
    const qs = week ? `?week=${encodeURIComponent(week)}` : '';
    return api.get<WeeklySchedule>(`/api/training-schedule${qs}`);
  },
};

/** Entraînements sur inscription (places limitées, une seule inscription par semaine). Le créneau se désigne comme dans le planning. */
type SlotRef = Pick<TrainingSlot, 'date' | 'id' | 'templateId'>;

function slotRefParams(slot: SlotRef): { week: string; templateId?: number; slotId?: number } {
  return slot.templateId !== null ? { week: slot.date, templateId: slot.templateId } : { week: slot.date, slotId: slot.id ?? undefined };
}

export const trainingRegistrations = {
  /** État à jour du créneau (places, mon inscription…) et liste des inscrits. */
  get: (slot: SlotRef) => {
    const p = slotRefParams(slot);
    const qs = `week=${encodeURIComponent(p.week)}${p.templateId !== undefined ? `&templateId=${p.templateId}` : `&slotId=${p.slotId}`}`;
    return api.get<TrainingRegistrationDetail>(`/api/training-registrations?${qs}`);
  },
  /** Inscrit (registered=true) ou désinscrit. Refus (complet, déjà inscrit ailleurs…) : ApiError 409 portant `registration` à jour. */
  set: (slot: SlotRef, registered: boolean) =>
    api.post<{ registration: TrainingRegistration | null }>('/api/training-registrations', { ...slotRefParams(slot), registered }),
};

export const staffPresence = {
  week: (week?: string) => {
    const qs = week ? `?week=${encodeURIComponent(week)}` : '';
    return api.get<StaffPresenceWeek>(`/api/me/staff-presence${qs}`);
  },
  setForSlot: (params: {
    slotId?: number;
    templateId?: number;
    week?: string;
    status: StaffPresenceStatus;
    notes?: string;
  }) => api.post<StaffPresence>('/api/me/staff-presence/slot', params),
  createCustom: (params: {
    title: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    status?: StaffPresenceStatus;
    notes?: string;
  }) => api.post<StaffPresence>('/api/me/staff-presence/custom', params),
  update: (id: number, patch: Partial<{
    status: StaffPresenceStatus;
    notes: string | null;
    title: string;
    date: string;
    startTime: string;
    durationMinutes: number;
  }>) => api.patch<StaffPresence>(`/api/me/staff-presence/${id}`, patch),
  remove: (id: number) => api.delete<void>(`/api/me/staff-presence/${id}`),

  /** Marque le user comme non-dispo pour la semaine cible (motif obligatoire). */
  setUnavailable: (week: string, reason: StaffAbsenceReason, notes?: string) =>
    api.post<{ ok: boolean; unavailable: boolean; unavailableReason: StaffAbsenceReason; unavailableNotes: string | null }>(
      '/api/me/staff-presence/unavailable',
      { week, reason, notes },
    ),
  /** Retire le marqueur non-dispo. */
  unsetUnavailable: (week: string) =>
    api.delete<{ ok: boolean; unavailable: false }>(
      `/api/me/staff-presence/unavailable?week=${encodeURIComponent(week)}`,
    ),
  /** Marque le user comme non-dispo sur UNE journée précise (motif obligatoire). */
  setDayUnavailable: (date: string, reason: StaffAbsenceReason, notes?: string) =>
    api.post<{ ok: boolean; date: string; reason: StaffAbsenceReason; notes: string | null }>(
      '/api/me/staff-presence/day-unavailable',
      { date, reason, notes },
    ),
  /** Retire la déclaration d'absence d'une journée. */
  unsetDayUnavailable: (date: string) =>
    api.delete<{ ok: boolean; date: string }>(
      `/api/me/staff-presence/day-unavailable?date=${encodeURIComponent(date)}`,
    ),
  /**
   * Pose 'unavailable' UNIQUEMENT sur les slots où l'user n'a pas
   * encore de présence — ne marque pas la semaine entière. Sert au
   * bouton « Je ne suis pas dispo sur les créneaux manquants ».
   */
  setUnavailableMissing: (week: string) =>
    api.post<{ ok: boolean; week: string; markedCount: number }>(
      '/api/me/staff-presence/unavailable-missing',
      { week },
    ),

  // ---- Semaine de présence type (configurable une fois pour la saison) ----
  getTemplate: () => api.get<{ slots: StaffPresenceTemplateSlot[] }>('/api/me/staff-presence/template'),
  setTemplateSlot: (slotTemplateId: number, present: boolean) =>
    api.post<{ ok: boolean; slotTemplateId: number; present: boolean }>(
      '/api/me/staff-presence/template',
      { slotTemplateId, present },
    ),
  /** Positionne ma présence de la semaine cible d'après ma semaine type — écrase les choix déjà posés. */
  applyTemplate: (week: string) =>
    api.post<{ ok: boolean; week: string; scheduledCount: number; unavailableCount: number }>(
      '/api/me/staff-presence/apply-template',
      { week },
    ),
};

export const gouters = {
  planning: (from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const q = qs.toString();
    return api.get<GouterPlanning>(`/api/gouters${q ? '?' + q : ''}`);
  },
  signup: (date: string) =>
    api.post<{ id: number; date: string }>('/api/gouters', { date }),
  cancel: (id: number) => api.delete<void>(`/api/gouters/${id}`),
};

export const pages = {
  list: () => api.get<{ data: StaticPageSummary[] }>('/api/pages'),
  tree: () => api.get<{ data: StaticPageNode[] }>('/api/pages/tree'),
  get: (slug: string) => api.get<StaticPage>(`/api/pages/${slug}`),
};

export const menu = {
  list: () => api.get<{ data: MenuItem[] }>('/api/menu'),
};

/**
 * Édition d'un commentaire — endpoint transverse (indépendant de
 * l'hôte article/événement, cf. CommentController côté backend).
 * Seul l'auteur peut éditer son propre commentaire.
 */
export const comments = {
  edit: (commentId: number, content: string) =>
    api.patch<Comment>(`/api/comments/${commentId}`, { content }),
};

export const events = {
  list: (from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return api.get<{ data: EventItem[]; from: string; to: string }>(`/api/events?${qs.toString()}`);
  },
  get: (id: number) => api.get<EventItem>(`/api/events/${id}`),
  /** « Qui vient ? » : inscrits, peut-être et absents, visible de tous. */
  attendees: (id: number) => api.get<EventAttendees>(`/api/events/${id}/attendees`),
  /** status=null retire le vote (l'user redevient indéterminé). */
  setAttendance: (id: number, status: 'yes' | 'no' | 'maybe' | null) =>
    api.post<{ ok: boolean; myVote: string | null; voteCounts: { yes: number; no: number; maybe: number } | null }>(
      `/api/events/${id}/attendance`,
      { status },
    ),
  comments: (id: number) =>
    api.get<{ data: Comment[]; total: number }>(`/api/events/${id}/comments`),
  addComment: (id: number, content: string, parentId?: number | null) =>
    api.post<Comment>(`/api/events/${id}/comments`, {
      content,
      ...(parentId ? { parentId } : {}),
    }),
  /**
   * S'inscrire : crée la commande des tarifs choisis. `redirectUrl` = page de paiement HelloAsso à ouvrir ; null quand
   * la commande est déjà payée (total nul).
   */
  order: (id: number, lines: { tariffId: number; quantity: number }[]) =>
    api.post<{ order: EventOrderItem; redirectUrl: string | null }>(`/api/events/${id}/orders`, { lines }),
};

/** Inscriptions payantes (commandes) de l'adhérent connecté. */
export const eventOrders = {
  /** Statut à jour : le serveur vérifie le paiement auprès de HelloAsso quand il est en attente. */
  get: (id: number) => api.get<{ order: EventOrderItem }>(`/api/event-orders/${id}`),
  /** Reprendre un paiement en attente ; redirectUrl null = en fait déjà payée. */
  pay: (id: number) => api.post<{ order: EventOrderItem; redirectUrl: string | null }>(`/api/event-orders/${id}/pay`),
  cancel: (id: number) => api.post<{ order: EventOrderItem }>(`/api/event-orders/${id}/cancel`),
};

function carpoolPath(kind: CarpoolKind, id: number): string {
  return `/api/${kind === 'event' ? 'events' : 'races'}/${id}/carpool`;
}

export const carpool = {
  get: (kind: CarpoolKind, id: number) => api.get<CarpoolBoard>(carpoolPath(kind, id)),
  upsert: (kind: CarpoolKind, id: number, payload: {
    role: CarpoolRole;
    seatsAvailable?: number | null;
    bikeSlots?: number | null;
    isFull?: boolean;
  }) => api.post<{ ok: boolean; offer: CarpoolOffer }>(carpoolPath(kind, id), payload),
  remove: (kind: CarpoolKind, id: number) => api.delete<{ ok: boolean }>(carpoolPath(kind, id)),
};

export const banner = {
  active: () => api.get<{ data: Banner | null }>('/api/banner/active', { public: true }),
};

export const surveys = {
  /** Sondages ouverts pour l'audience du viewer. */
  list: () => api.get<{ data: SurveySummary[] }>('/api/me/surveys'),
  get: (id: number) => api.get<Survey>(`/api/me/surveys/${id}`),
  /** Soumission ou mise à jour (upsert). */
  submit: (id: number, answers: SurveyAnswers) =>
    api.post<Survey>(`/api/me/surveys/${id}/response`, { answers }),
  /** Compteur pour le badge « non répondus » (titre + onglet Contact) — hors sondages écartés. */
  unansweredCount: () => api.get<{ count: number }>('/api/me/surveys/unanswered-count'),
  /** « Pas concerné » : coche le sondage sans y répondre (il sort du compteur). */
  dismiss: (id: number) => api.put<{ dismissed: boolean }>(`/api/me/surveys/${id}/dismissal`),
  /** Annule le « pas concerné ». */
  undismiss: (id: number) => api.delete<{ dismissed: boolean }>(`/api/me/surveys/${id}/dismissal`),
};

export const notices = {
  /** Notices publiées non-expirées non-acquittées par le viewer, filtrées par audience. */
  pending: () => api.get<{ data: AdminNotice[] }>('/api/me/notices/pending'),
  acknowledge: (id: number) =>
    api.post<{ ok: boolean; acknowledgedAt: string | null; alreadyAcknowledged?: boolean }>(
      `/api/me/notices/${id}/acknowledge`,
      {},
    ),
};

export const poolBadge = {
  current: () => api.get<{ data: PoolBadge | null }>('/api/pool-badge'),
};

export const charter = {
  current: () => api.get<CharterStatus>('/api/charter/current'),
  accept: (answers?: CharterAnswers) =>
    api.post<{ ok: boolean; acceptedAt?: string }>(
      '/api/me/charter/accept',
      answers ? { answers } : undefined,
    ),
};

export const committee = {
  get: () => api.get<CommitteeResponse>('/api/committee'),
};

/**
 * Bourse aux équipements (onglet Club). Les uploads de photos suivent
 * le même idiome multipart que `auth.uploadAvatar` dans client.ts :
 * URI native RN → { uri, type, name } ; blob/data URI web → fetch+blob.
 * Champ `photos[]` (convention PHP pour que Symfony les reçoive comme
 * un tableau côté `$request->files->all('photos')`).
 */
type MarketplacePhotoInput = { uri: string; mimeType: string; name: string };

async function appendMarketplacePhoto(form: FormData, photo: MarketplacePhotoInput): Promise<void> {
  const { uri, mimeType, name } = photo;
  if (uri.startsWith('blob:') || uri.startsWith('data:')) {
    const blob = await (await fetch(uri)).blob();
    form.append('photos[]', blob, name);
  } else {
    // @ts-expect-error - React Native gère cette forme spéciale pour FormData
    form.append('photos[]', { uri, type: mimeType, name });
  }
}

/**
 * Emprunt du minibus du club (CoDir) : calendrier, demande, décision du gestionnaire, charte, états des lieux (photos
 * en multipart, même idiome `photos[]` que la bourse aux équipements).
 */
export const minibus = {
  /** Calendrier : demandes en attente et validées (et l'historique des siennes) à partir de `from` (AAAA-MM-JJ). */
  list: (from?: string) => api.get<MinibusList>(`/api/minibus/bookings${from ? `?from=${from}` : ''}`),
  get: (id: number) => api.get<MinibusBookingDetail>(`/api/minibus/bookings/${id}`),
  request: (input: MinibusRequestInput) => api.post<MinibusBookingDetail>('/api/minibus/bookings', input),
  /** Gestionnaire : valide ou refuse, avec un message facultatif à l'emprunteur. */
  decide: (id: number, decision: 'approve' | 'refuse', note?: string) =>
    api.post<MinibusBookingDetail>(`/api/minibus/bookings/${id}/decision`, { decision, note: note ?? '' }),
  cancel: (id: number) => api.post<MinibusBookingDetail>(`/api/minibus/bookings/${id}/cancel`, {}),
  acceptCharter: (id: number) => api.post<MinibusBookingDetail>(`/api/minibus/bookings/${id}/charter`, {}),
  /** État des lieux de départ ou de retour ; renvoyé une 2e fois, il complète l'existant (photos ajoutées). */
  submitCheck: async (id: number, type: MinibusCheckType, input: MinibusCheckInput, photos: MarketplacePhotoInput[]) => {
    const form = new FormData();
    form.append('comment', input.comment);
    form.append('mileage', input.mileage.trim());
    form.append('hasProblem', input.hasProblem ? '1' : '0');
    form.append('problemDescription', input.problemDescription);
    form.append('refueled', input.refueled ? '1' : '0');
    form.append('cleaned', input.cleaned ? '1' : '0');
    for (const p of photos) await appendMarketplacePhoto(form, p);
    return api.post<MinibusBookingDetail>(`/api/minibus/bookings/${id}/checks/${type}`, form);
  },
  deletePhoto: (photoId: number) => api.delete<MinibusBookingDetail>(`/api/minibus/photos/${photoId}`),
};

export const marketplace = {
  /** true si le compte courant a accès à la bourse (phase de test réservée à quelques comptes). */
  access: () => api.get<{ enabled: boolean }>('/api/marketplace/access'),
  /**
   * Annonces publiées, plus récentes d'abord, suivies de celles que j'aime et qui ne sont plus proposées au club
   * (expirées ou en pause) : je les garde tant que leur auteur ne les supprime pas.
   */
  list: () => api.get<{ data: MarketplaceListingSummary[] }>('/api/marketplace/listings'),
  /** J'aime : garde l'annonce dans ma liste, même après ses 10 jours. */
  like: (id: number) => api.put<{ liked: boolean }>(`/api/marketplace/listings/${id}/like`, {}),
  /** Retire mon J'aime (une annonce expirée ou en pause disparaît alors de ma liste). */
  unlike: (id: number) => api.delete<{ liked: boolean }>(`/api/marketplace/listings/${id}/like`),
  /** Mes annonces (publiées + en pause). */
  mine: () => api.get<{ data: MarketplaceListing[] }>('/api/marketplace/mine'),
  get: (id: number) => api.get<MarketplaceListing>(`/api/marketplace/listings/${id}`),

  /** Création (multipart) — jusqu'à 5 photos. */
  create: async (title: string, description: string, photos: MarketplacePhotoInput[], price: number | null = null) => {
    const form = new FormData();
    form.append('title', title);
    form.append('description', description);
    if (price !== null) form.append('price', String(price));
    for (const p of photos) await appendMarketplacePhoto(form, p);
    return api.post<MarketplaceListing>('/api/marketplace/listings', form);
  },

  /** Édition titre/texte seul — les photos passent par les endpoints dédiés. */
  update: (id: number, patch: { title?: string; description?: string; price?: number | null }) =>
    api.patch<MarketplaceListing>(`/api/marketplace/listings/${id}`, patch),

  addPhotos: async (id: number, photos: MarketplacePhotoInput[]) => {
    const form = new FormData();
    for (const p of photos) await appendMarketplacePhoto(form, p);
    return api.post<MarketplaceListing>(`/api/marketplace/listings/${id}/photos`, form);
  },
  removePhoto: (id: number, photoId: number) =>
    api.delete<MarketplaceListing>(`/api/marketplace/listings/${id}/photos/${photoId}`),

  pause: (id: number) => api.post<MarketplaceListing>(`/api/marketplace/listings/${id}/pause`, {}),
  publish: (id: number) => api.post<MarketplaceListing>(`/api/marketplace/listings/${id}/publish`, {}),
  remove: (id: number) => api.delete<void>(`/api/marketplace/listings/${id}`),

  // ---- Discussions (contact acheteur ↔ vendeur, dans l'app) ----
  /** Mes discussions (acheteur ou vendeur), la plus récente d'abord. */
  conversations: () => api.get<{ data: MarketplaceConversationSummary[] }>('/api/marketplace/conversations'),
  conversation: (id: number) => api.get<MarketplaceConversation>(`/api/marketplace/conversations/${id}`),
  /** Premier message au vendeur : ouvre (ou reprend) la discussion pour cette annonce. */
  startConversation: (listingId: number, content: string) =>
    api.post<MarketplaceConversation>(`/api/marketplace/listings/${listingId}/conversation`, { content }),
  sendMessage: (conversationId: number, content: string) =>
    api.post<{ ok: boolean; message: MarketplaceMessage }>(
      `/api/marketplace/conversations/${conversationId}/messages`,
      { content },
    ),
  /** Corrige un de MES messages (aucune notification renvoyée : le texte n'est jamais dans les e-mails). */
  editMessage: (conversationId: number, messageId: number, content: string) =>
    api.patch<{ ok: boolean; message: MarketplaceMessage }>(
      `/api/marketplace/conversations/${conversationId}/messages/${messageId}`,
      { content },
    ),
};

/** Photos du club : albums de la galerie Piwigo, via le backend. */
export const photos = {
  /** enabled=false tant que la galerie n'est pas configurée côté serveur. */
  albums: () => api.get<{ enabled: boolean; data: PhotoAlbum[] }>('/api/photos/albums'),
  album: (id: number, page = 0) => api.get<PhotoAlbumPage>(`/api/photos/albums/${id}?page=${page}`),
  createAlbum: (name: string, comment: string) => api.post<PhotoAlbum>('/api/photos/albums', { name, comment }),
  /** Adhérents au nom de qui publier (staff : entraîneurs, encadrants, CoDir, admins). */
  authors: () => api.get<{ data: PhotoAuthor[] }>('/api/photos/authors'),
  /**
   * Envoie UNE photo (déjà réduite) — l'appelant boucle pour la progression. `authorId` : publier au nom d'un autre
   * adhérent (staff seulement), sinon à son propre nom.
   */
  upload: async (albumId: number, photo: MarketplacePhotoInput, authorId?: number | null) => {
    const form = new FormData();
    if (authorId) form.append('authorId', String(authorId));
    const { uri, mimeType, name } = photo;
    if (uri.startsWith('blob:') || uri.startsWith('data:')) {
      form.append('photo', await (await fetch(uri)).blob(), name);
    } else {
      // @ts-expect-error - React Native gère cette forme spéciale pour FormData
      form.append('photo', { uri, type: mimeType, name });
    }
    return api.post<PhotoImage>(`/api/photos/albums/${albumId}/images`, form);
  },
  remove: (imageId: number) => api.delete<void>(`/api/photos/images/${imageId}`),
  /** Photo qui représente l'album et son cadrage (imageId null = laisser Piwigo choisir). */
  setCover: (albumId: number, imageId: number | null, focusX: number, focusY: number) =>
    api.put<PhotoAlbumCoverResult>(`/api/photos/albums/${albumId}/cover`, { imageId, focusX, focusY }),
};

/** Bourse aux dossards (même accès que la bourse aux équipements). */
export const bibs = {
  /** Offres publiées pour des courses à venir, la plus proche d'abord. */
  list: () => api.get<{ data: BibOffer[] }>('/api/bibs'),
  /** Mes offres (publiées, en pause, passées). */
  mine: () => api.get<{ data: BibOffer[] }>('/api/bibs/mine'),
  get: (id: number) => api.get<BibOffer>(`/api/bibs/${id}`),
  create: (input: BibOfferInput) => api.post<BibOffer>('/api/bibs', input),
  update: (id: number, patch: Partial<BibOfferInput>) => api.patch<BibOffer>(`/api/bibs/${id}`, patch),
  pause: (id: number) => api.post<BibOffer>(`/api/bibs/${id}/pause`, {}),
  publish: (id: number) => api.post<BibOffer>(`/api/bibs/${id}/publish`, {}),
  remove: (id: number) => api.delete<void>(`/api/bibs/${id}`),
  /** Premier message à l'auteur : ouvre (ou reprend) la discussion. */
  startConversation: (id: number, content: string) =>
    api.post<MarketplaceConversation>(`/api/bibs/${id}/conversation`, { content }),
};

/** Compétitions proposées par les adhérents (onglet Social) + votes d'intérêt + courses (épreuves). */
export const races = {
  /** Compétitions à venir ou en cours, la plus proche d'abord, + liste des types disponibles. */
  list: () => api.get<{ data: RaceProposal[]; types: RaceTypeOption[] }>('/api/races'),
  get: (id: number) => api.get<RaceProposal>(`/api/races/${id}`),
  create: (input: RaceProposalInput) => api.post<RaceProposal>('/api/races', input),
  update: (id: number, patch: Partial<RaceProposalInput>) => api.patch<RaceProposal>(`/api/races/${id}`, patch),
  remove: (id: number) => api.delete<void>(`/api/races/${id}`),
  /** null = retire le vote. */
  vote: (id: number, status: RaceVote | null) => api.post<RaceProposal>(`/api/races/${id}/vote`, { status }),
  /** Ajoute une course (épreuve) à la compétition ; renvoie la compétition à jour. */
  addCourse: (id: number, input: RaceCourseInput) => api.post<RaceProposal>(`/api/races/${id}/courses`, input),
  removeCourse: (id: number, courseId: number) => api.delete<RaceProposal>(`/api/races/${id}/courses/${courseId}`),
  /** Je fais (join) ou ne fais plus cette course ; la faire vaut présence à la compétition. */
  courseParticipation: (id: number, courseId: number, join: boolean) =>
    api.post<RaceProposal>(`/api/races/${id}/courses/${courseId}/participation`, { join }),
};

export const staff = {
  get: () => api.get<StaffResponse>('/api/staff'),
};

/** Déplacements du club : seuls leurs participants les voient (404 pour les autres). */
export const trips = {
  /** Mes déplacements publiés : à venir, en cours ou terminés depuis moins de 30 jours. */
  mine: () => api.get<{ data: TripSummary[] }>('/api/trips/mine'),
  get: (id: number) => api.get<TripDetail>(`/api/trips/${id}`),
};

/** Stages du club : seuls leurs participants les voient (404 pour les autres), avec tous leurs éléments dédiés. */
export const stages = {
  /** Mes stages publiés : à venir, en cours ou terminés depuis moins de 30 jours. */
  mine: () => api.get<{ data: StageSummary[] }>('/api/stages/mine'),
  get: (id: number) => api.get<StageDetail>(`/api/stages/${id}`),
};

/** Comité directeur : réunions et ordre du jour (membres du CoDir et administrateurs). */
export const board = {
  /** Toutes les réunions (à venir puis passées) + listes des pôles et des types de point. */
  meetings: () =>
    api.get<{
      data: BoardMeetingSummary[];
      nextId: number | null;
      /** Actions en cours de toutes les réunions, échéance la plus proche d'abord. */
      actions?: BoardOpenAction[];
      /** Dernières actions faites (clôturées), de tous les porteurs, la plus récente d'abord. */
      doneActions?: BoardOpenAction[];
      poles: BoardOption[];
      types: BoardOption[];
    }>('/api/board/meetings'),
  meeting: (id: number) => api.get<BoardMeetingDetail>(`/api/board/meetings/${id}`),
  addItem: (meetingId: number, input: BoardItemInput) =>
    api.post<BoardMeetingDetail>(`/api/board/meetings/${meetingId}/items`, input),
  updateItem: (itemId: number, input: BoardItemInput) => api.patch<BoardMeetingDetail>(`/api/board/items/${itemId}`, input),
  removeItem: (itemId: number) => api.delete<BoardMeetingDetail>(`/api/board/items/${itemId}`),
  /** Commentaire (ou réponse, pour une Question) sur un point ; `parentId` = commentaire auquel on répond. */
  addComment: (itemId: number, text: string, parentId?: number | null) =>
    api.post<BoardMeetingDetail>(`/api/board/items/${itemId}/comments`, parentId ? { text, parentId } : { text }),
  /** Modification de son propre commentaire (réunion ouverte). */
  updateComment: (commentId: number, text: string) =>
    api.patch<BoardMeetingDetail>(`/api/board/comments/${commentId}`, { text }),
  removeComment: (commentId: number) => api.delete<BoardMeetingDetail>(`/api/board/comments/${commentId}`),
  /** Acquitte (done = true) ou rouvre une action dont on est porteur ; renvoie la réunion de l'action. */
  setActionDone: (actionId: number, done: boolean) =>
    api.patch<BoardMeetingDetail>(`/api/board/actions/${actionId}`, { closed: done }),
};

/** Bénévolat d'événement (Breathman…) : fiches, candidatures, espace des responsables de pôle. */
export const volunteer = {
  /**
   * Campagne en cours (la plus proche, ou celle désignée par `campaignId`), ou null s'il n'y en a pas ; `campaigns` liste
   * tous les appels ouverts (le club peut en avoir deux en même temps).
   */
  current: (campaignId?: number) =>
    api.get<{ campaign: VolunteerCampaign | null; campaigns?: VolunteerCampaignRef[] }>(
      `/api/volunteer/current${campaignId ? `?campaign=${campaignId}` : ''}`,
    ),
  role: (id: number) => api.get<VolunteerRoleDetail>(`/api/volunteer/roles/${id}`),
  apply: (id: number, message: string | null) =>
    api.post<VolunteerRoleDetail>(`/api/volunteer/roles/${id}/application`, { message }),
  /** Retire sa candidature (seulement si elle est en attente). */
  withdraw: (id: number) => api.delete<VolunteerRoleDetail>(`/api/volunteer/roles/${id}/application`),
  /** Candidater à un pôle sans choisir d'activité (les responsables orienteront). */
  applyToPole: (poleId: number, message: string | null) =>
    api.post<VolunteerPoleForViewer>(`/api/volunteer/poles/${poleId}/application`, { message }),
  withdrawFromPole: (poleId: number) => api.delete<VolunteerPoleForViewer>(`/api/volunteer/poles/${poleId}/application`),
  mine: (campaignId: number) => api.get<{ data: VolunteerApplication[] }>(`/api/volunteer/campaigns/${campaignId}/mine`),
  /** Responsables de pôle : fiches et candidatures de leurs pôles. */
  manage: (campaignId: number) => api.get<VolunteerManageResponse>(`/api/volunteer/campaigns/${campaignId}/manage`),
  decide: (applicationId: number, status: VolunteerApplicationStatus) =>
    api.post<VolunteerApplication>(`/api/volunteer/applications/${applicationId}/decision`, { status }),
  assign: (roleId: number, userId: number) =>
    api.post<VolunteerApplication>(`/api/volunteer/roles/${roleId}/assign`, { userId }),
  members: (campaignId: number, q: string) =>
    api.get<{ data: { id: number; fullName: string }[] }>(
      `/api/volunteer/campaigns/${campaignId}/members?q=${encodeURIComponent(q)}`,
    ),
};
