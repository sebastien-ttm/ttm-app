import type { LinkedProfile } from '@/api/client';

export type UserSummary = {
  id: number;
  fullName: string;
  prenom: string;
  nom: string;
};

export type Photo = {
  id: number;
  url: string | null;
  alt: string | null;
  position: number;
};

export type ArticleAttachment = {
  id: number;
  name: string;
  size: number;
  humanSize: string;
  mimeType: string;
  url: string;
};

export type Article = {
  id: number;
  title: string;
  /**
   * Emoji court affiché devant le titre dans le résumé mobile.
   * Null si l'auteur n'en a pas choisi.
   */
  icon: string | null;
  content: string;
  publishedAt: string | null;
  author: UserSummary;
  photos: Photo[];
  attachments: ArticleAttachment[];
  reactionCounts: Record<string, number>;
  myReactions: string[];
  commentCount: number;
  /** True si le viewer a déjà ouvert cet article (la liste le présente alors autrement). Absent des anciennes réponses. */
  read?: boolean;
  /**
   * Événements du calendrier intégrés à l'article (déjà filtrés par
   * audience). Présent uniquement sur GET /api/articles/{id}.
   */
  events?: EventItem[];
  /**
   * Créneaux d'entraînement occasionnels intégrés à l'article, au format de la liste de la semaine (avec leur
   * inscription éventuelle). Présent uniquement sur GET /api/articles/{id}.
   */
  trainingSlots?: TrainingSlot[];
  /** Déplacement auquel l'article est dédié (réservé à ses participants) ; null pour un article du fil général. */
  trip?: { id: number; title: string; icon: string | null } | null;
  /** Stage auquel l'article est dédié (réservé à ses participants) ; null pour un article du fil général. */
  stage?: { id: number; title: string; icon: string | null } | null;
};

export type Paginated<T> = {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
};

export type Comment = {
  id: number;
  /** Non-null quand le commentaire est une réponse threadée. */
  parentId: number | null;
  content: string;
  createdAt: string;
  /** Non-null si l'auteur a modifié son commentaire après publication. */
  editedAt: string | null;
  user: UserSummary;
};

export type TrainingPlan = {
  id: number;
  title: string;
  displayTitle: string;
  category: 'general' | 'longue_distance';
  categoryLabel: string;
  description: string | null;
  fileUrl: string;
  postedBy: UserSummary;
  weekStartsAt: string | null;
  weekRangeLabel: string | null;
  postedAt: string;
  publishedAt: string | null;
};

export type StaticPageSummary = { slug: string; title: string };

/** Un sujet de notification push que l'adhérent peut activer / désactiver (nouvel événement, nouvel article…). */
export type PushTopicSetting = { key: string; label: string; description: string; enabled: boolean };

export type GouterSignupSummary = {
  id: number;
  userId: number;
  fullName: string;
  isMine: boolean;
  notes: string | null;
  createdAt: string;
  byAdmin: boolean;
  /**
   * URL WhatsApp du CO-inscrit (https://wa.me/…) — exposée UNIQUEMENT
   * quand le viewer est lui-même inscrit sur ce créneau ET que la ligne
   * n'est pas la sienne. null sinon (privacy).
   */
  whatsappUrl: string | null;
};

export type GouterSlot = {
  date: string; // YYYY-MM-DD (Wednesday)
  capacity: number;
  isCancelled: boolean;
  cancellationReason: string | null;
  signups: GouterSignupSummary[];
};

export type GouterPlanning = {
  slots: GouterSlot[];
};

export type StaticPageNode = {
  slug: string;
  title: string;
  hasChildren: boolean;
  children: StaticPageNode[];
};

export type StaticPage = StaticPageSummary & {
  content: string;
  updatedAt: string;
  parentSlug: string | null;
  children: StaticPageNode[];
  /** Pièces jointes (PDF…) — même forme que celles des articles. */
  attachments: ArticleAttachment[];
};

export type MenuItem = {
  id: number;
  label: string;
  type: 'feed' | 'training' | 'calendar' | 'page' | 'external';
  target: string | null;
  icon: string | null;
  position: number;
};

export type AttendanceStatus = 'yes' | 'no' | 'maybe';

/** Un adhérent ayant voté pour un événement (liste « Qui vient ? »). */
export type EventAttendee = { id: number; prenom: string; nom: string; avatarUrl: string | null };
export type EventAttendees = Record<AttendanceStatus, EventAttendee[]>;

/**
 * Tag événement — libellé + couleur configurables côté backend
 * (entité EventTag). Renvoyés dans EventItem.tags dans l'ordre
 * d'affichage (position asc).
 */
export type EventTagSummary = {
  id: number;
  name: string;
  color: string;
};

export type EventItem = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string | null;
  /**
   * Tags dynamiques (configurables côté backend). Un événement peut
   * en porter 0..n. Le premier détermine la couleur d'affichage
   * principale (event.color).
   */
  tags: EventTagSummary[];
  color: string;
  /** True = événement « toute la journée » : ne pas afficher l'heure. */
  isAllDay: boolean;
  /** True = admin a activé le vote de présence sur cet événement. */
  voteEnabled: boolean;
  /** True = l'événement a commencé : les adhérents ne peuvent plus voter ni modifier leur vote. Absent des anciennes réponses. */
  voteLocked?: boolean;
  /** Le vote actuel du viewer, ou null s'il n'a pas voté. */
  myVote: AttendanceStatus | null;
  /** Compteurs agrégés — null si voteEnabled=false ou si le viewer n'a pas voté (réservés aux votants). */
  voteCounts: { yes: number; no: number; maybe: number } | null;
  /** True = covoiturage activé sur cet événement (page dédiée /event/{id}/carpool). */
  carpoolingEnabled: boolean;
  /**
   * URL d'inscription externe (site tiers type Njuko / klikego).
   * Quand renseignée ET que voteEnabled=true, le bouton « J'y serai »
   * devient « Je m'inscris » côté mobile — il vote « yes » ET ouvre
   * l'URL dans le navigateur externe. Null = fonctionnement standard.
   */
  externalRegistrationUrl: string | null;
  /**
   * Entraînement lié, un créneau occasionnel (détail GET /api/events/{id} uniquement), au format de la liste de la
   * semaine. Absent des listes, null si aucun lien.
   */
  trainingSlot?: TrainingSlot | null;
  /**
   * Inscription payante (détail GET /api/events/{id} uniquement) : tarifs proposés au viewer, ses inscriptions en
   * cours ou payées. Absent des listes ; null = événement sans tarif.
   */
  payment?: EventPaymentInfo | null;
};

/** Un tarif que le viewer peut choisir (déjà filtré selon son profil). `remaining` null = places illimitées. */
export type EventTariffOption = {
  id: number;
  label: string;
  description: string | null;
  amountCents: number;
  remaining: number | null;
  soldOut: boolean;
};

export type EventOrderStatus = 'pending' | 'paid' | 'abandoned' | 'canceled';

export type EventOrderItem = {
  id: number;
  eventId: number | null;
  status: EventOrderStatus;
  statusLabel: string;
  totalCents: number;
  createdAt: string;
  paidAt: string | null;
  /** Fin de la réservation des places (commande en attente). */
  expiresAt: string;
  /** En attente et dans le délai : on peut reprendre le paiement ou annuler. */
  canPay: boolean;
  lines: { label: string; unitAmountCents: number; quantity: number }[];
};

export type EventPaymentInfo = {
  /** Paiement en ligne utilisable côté serveur (les tarifs à 0 € n'en ont pas besoin). */
  configured: boolean;
  /** Bac à sable HelloAsso : aucun vrai paiement. */
  sandbox: boolean;
  /** Événement terminé : plus d'inscription. */
  closed: boolean;
  maxQuantity: number;
  tariffs: EventTariffOption[];
  /** Inscriptions du viewer à cet événement : en attente de paiement ou payées. */
  orders: EventOrderItem[];
};

export type CarpoolRole = 'driver' | 'passenger';

/** Sujet d'une page covoiturage : un événement du calendrier ou une proposition de course. */
export type CarpoolKind = 'event' | 'race';

export type CarpoolOffer = {
  id: number;
  userId: number;
  fullName: string;
  role: CarpoolRole;
  seatsAvailable: number | null;
  bikeSlots: number | null;
  isFull: boolean | null;
  /** null si l'user n'a pas de téléphone renseigné. */
  whatsappUrl: string | null;
  updatedAt: string;
};

export type CarpoolBoard = {
  drivers: CarpoolOffer[];
  passengers: CarpoolOffer[];
  /** La proposition du viewer (null s'il ne s'est pas encore positionné). */
  myOffer: CarpoolOffer | null;
};

/** Type de réponse d'une question de sondage. */
export type SurveyQuestionType = 'short_text' | 'long_text' | 'single_choice' | 'multi_choice';

/** Une question dans un sondage. */
export type SurveyQuestion = {
  id: string;
  label: string;
  type: SurveyQuestionType;
  required?: boolean;
  help?: string;
  /** Requis pour single_choice / multi_choice. */
  options?: string[];
};

/** Résumé (liste onglet Contact). */
export type SurveySummary = {
  id: number;
  title: string;
  description: string | null;
  publishedAt: string | null;
  closesAt: string | null;
  sectionCount: number;
  /** True si le viewer a déjà répondu (au moins une fois). */
  answered: boolean;
  /** True si le viewer a coché « pas concerné » sans répondre (exclu du compteur). */
  dismissed: boolean;
  /** Nombre total de réponses — renseigné uniquement si le viewer a répondu, sinon null. */
  responseCount: number | null;
  /** Sondage pas encore publié, visible de ses seuls testeurs : réponses non enregistrées. Absent des anciennes réponses. */
  test?: boolean;
};

/** Détail complet + éventuelle réponse existante du viewer. */
export type Survey = {
  id: number;
  title: string;
  description: string | null;
  publishedAt: string | null;
  closesAt: string | null;
  isClosed: boolean;
  /** Essai avant publication (viewer = testeur) : la réponse est validée mais jamais enregistrée. */
  test?: boolean;
  /** Nombre total de réponses — renseigné uniquement si le viewer a répondu, sinon null. */
  responseCount: number | null;
  sections: SurveyQuestion[];
  myResponse: {
    /** Indexé par question id. Valeurs : string | string[] selon le type. */
    answers: Record<string, string | string[]>;
    submittedAt: string;
    updatedAt: string | null;
  } | null;
};

/** Valeurs formulaire côté client — même forme que myResponse.answers. */
export type SurveyAnswers = Record<string, string | string[]>;

/**
 * Message ponctuel poussé par les admins en cours de saison
 * (indépendant du tunnel charte). Requiert un acquittement explicite
 * (« J'ai compris ») — s'affiche en modale plein écran à l'ouverture
 * de l'appli, et à chaque retour de background après > 10 min
 * d'inactivité, tant qu'il n'est pas acquitté.
 */
export type AdminNotice = {
  id: number;
  title: string;
  /** HTML riche (rendu via RichContent). */
  content: string;
  /** Ex : « J'ai compris », « J'accepte »… — personnalisable par notice. */
  acknowledgeLabel: string;
  publishedAt: string | null;
  expiresAt: string | null;
};

export type Banner = {
  id: number;
  imageUrl: string | null;
  title: string | null;
  linkUrl: string | null;
};

export type SportKey = 'natation' | 'velo' | 'course' | 'multi' | 'renfo' | 'autre';

export type TrainingSlotAttachment = {
  id: number;
  name: string;
  size: number;
  humanSize: string;
  mimeType: string;
};

export type TrainingSlot = {
  /** null si créneau virtuel (semaine type non encore matérialisée). */
  id: number | null;
  /** null si créneau occasionnel sans template. */
  templateId: number | null;
  /** Date YYYY-MM-DD du jour précis (lundi + dayOfWeek - 1). */
  date: string;
  dayOfWeek: number; // 1 = lundi, 7 = dimanche
  startTime: string; // "HH:MM"
  durationMinutes: number;
  sport: SportKey;
  sportLabel: string;
  sportIcon: string;
  sportColor: string;
  title: string;
  location: string;
  description: string | null;
  isCancelled: boolean;
  isOverride: boolean;
  isOccasional: boolean;
  attachments: TrainingSlotAttachment[];
  /** Créneau sur inscription : places, mon inscription… null (ou absent) si le créneau est en accès libre. */
  registration?: TrainingRegistration | null;
};

/** Inscription à un entraînement sur inscription (places limitées, une seule inscription par semaine). */
export type TrainingRegistration = {
  /** Nombre de places ; null = illimité. */
  capacity: number | null;
  /** Places prises. */
  count: number;
  full: boolean;
  /** True = je suis inscrit(e) à ce créneau. */
  mine: boolean;
  /** Inscriptions closes : créneau annulé ou déjà commencé. */
  closed: boolean;
  /** Inscriptions autorisées par adhérent cette semaine : 1, ou 2 si un entraîneur a débloqué la semaine. Absent des anciennes réponses (= 1). */
  limit?: number;
  /** Mes inscriptions de la semaine sur d'AUTRES créneaux. Absent des anciennes réponses (voir `other`). */
  others?: { title: string; date: string; startTime: string | null }[];
  /** True = la limite d'inscriptions de la semaine m'empêche de m'inscrire ici. Absent des anciennes réponses (= `other` renseigné). */
  blocked?: boolean;
  /** Anciennes réponses : mon inscription sur un autre créneau quand elle m'empêche de m'inscrire ici. */
  other?: { title: string; date: string; startTime: string | null } | null;
};

export type TrainingParticipant = {
  id: number;
  prenom: string;
  nom: string;
  avatarUrl: string | null;
};

export type TrainingRegistrationDetail = {
  registration: TrainingRegistration | null;
  /** Inscrits, dans l'ordre d'inscription. */
  participants: TrainingParticipant[];
};

export type WeeklySchedule = {
  /** YYYY-MM-DD du lundi de la semaine. */
  week: string;
  weekLabel: string;
  isoWeek: string; // ex. "2026-W22"
  slots: TrainingSlot[];
  plans: TrainingPlan[];
};

/** Un temps d'une séance de test chronométré (classement du plus rapide au plus lent). */
export type PerfTestResultRow = {
  /** Ex æquo = même rang. */
  rank: number;
  /** null pour un ancien adhérent sans compte (son nom est conservé tel quel). */
  userId: number | null;
  fullName: string;
  timeSeconds: number;
  /** « 5:42 » ou « 1:02:15 ». */
  time: string;
  /** True = c'est mon temps. */
  mine: boolean;
  /** Allure du club (1 à 5) de ce temps d'après les intervalles de la saison ; absent sur un backend antérieur. */
  level?: number | null;
};

export type PerfTestSessionView = {
  id: number;
  /** Début de la période de la prise de temps, YYYY-MM-DD. */
  date: string;
  /** Fin de la période, YYYY-MM-DD ; null = une seule journée. */
  endDate: string | null;
  notes: string | null;
  participants: number;
  results: PerfTestResultRow[];
};

/** Une épreuve (en natation : une par longueur de bassin) sur la saison choisie. */
export type PerfTestGroup = {
  key: string;
  test: string;
  label: string;
  /** Libellé court (sous-onglets) ; absent sur un backend antérieur. */
  shortLabel?: string;
  icon: string;
  poolLength: number | null;
  /** Mes temps de la saison sur cette épreuve ; null si je n'ai pas été chronométré. */
  mine: { count: number; best: { timeSeconds: number; time: string; date: string; endDate: string | null } } | null;
  sessions: PerfTestSessionView[];
};

/** Un adhérent de l'annuaire du staff (espace « Staff ») : identité et téléphone, rien d'autre. */
export type StaffMember = {
  id: number;
  nom: string;
  prenom: string;
  /** URL publique de la photo de l'adhérent (carrée) ; null s'il n'en a pas. */
  avatarUrl: string | null;
  /** null si aucun numéro n'est renseigné (ni pour l'adhérent, ni pour un parent). */
  telephone: string | null;
  /** Nom du parent quand le numéro est le sien (enfant sans téléphone) ; sinon null. */
  telephoneOf: string | null;
  /** Téléphone du contact d'urgence (colonne du CSV FFTri) ; null s'il n'est pas renseigné. */
  telephoneUrgence: string | null;
  /** Profil Jeune : fiche sanitaire et autorisation de sortie du territoire à consulter. */
  isJeune: boolean;
  /** Adhérent externe : licencié dans un autre club (compte créé depuis l'appli). */
  isExternal: boolean;
  /** Présent dans la liste des adhérents de la saison en cours (import FFTri, ou activé par l'admin pour un adhérent externe) ? */
  inCurrentSeason: boolean;
};

/** Saison en cours de l'annuaire ; memberCount = 0 → liste pas encore importée (marquage sans objet). */
export type StaffDirectorySeason = { id: number; label: string; memberCount: number };

// ---- Émargements du staff : présence aux événements et remise des bonnets ----

/** Vote de présence d'un adhérent à un événement (none = n'a pas voté). */
export type CheckInVote = 'yes' | 'maybe' | 'no' | 'none';

/** Événement soumis au vote, à émarger. */
export type StaffCheckInEvent = {
  id: number;
  title: string;
  startsAt: string;
  endsAt: string | null;
  /** Dernier jour (AAAA-MM-JJ) : différent du jour de début pour un événement sur plusieurs jours. */
  lastDay: string;
  isAllDay: boolean;
  location: string | null;
  votes: { yes: number; maybe: number; no: number };
  checkedCount: number;
};

/**
 * Entraînement sur inscription, à émarger. `occ` désigne l'occurrence du créneau (« t12.2026-10-12 » semaine type,
 * « s5 » occasionnel) ; la feuille s'ouvre avec la même forme que celle d'un événement (CheckInSheet).
 */
export type StaffCheckInTraining = {
  id: number;
  occ: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  /** Jour de l'entraînement (AAAA-MM-JJ). */
  lastDay: string;
  isAllDay: boolean;
  location: string | null;
  sportIcon: string;
  /** Nombre de places ; null = illimité. */
  capacity: number | null;
  /** Inscrits. */
  registered: number;
  checkedCount: number;
};

/** Nombre de personnes présentes à un créneau d'entraînement, saisi par un entraîneur (exact ou approximatif). */
export type TrainingAttendanceCount = {
  count: number;
  /** « environ » : le nombre n'est pas exact. */
  approximate: boolean;
  recordedBy: string | null;
  recordedAt: string;
};

/** Un créneau d'entraînement commencé, proposé à la saisie du nombre de présents (onglet Entraînements › Effectifs). */
export type TrainingAttendanceSession = {
  /** Jeton du créneau (« t12.2026-10-12 » ou « s5 ») pour la saisie. */
  occ: string;
  title: string;
  /** Jour du créneau (AAAA-MM-JJ). */
  date: string;
  startsAt: string;
  endsAt: string;
  location: string | null;
  sport: string;
  sportLabel: string;
  sportIcon: string;
  /** Nombre saisi ; null tant que personne ne l'a renseigné. */
  present: TrainingAttendanceCount | null;
  /** Total calculé : groupes d'entraînement du créneau et adhérents (distincts) qui y sont réunis. */
  groups: { count: number; members: number };
  canRecord: boolean;
};

/** État d'émargement d'un adhérent à un événement. */
export type CheckInState = { checked: boolean; checkedAt: string | null; checkedBy: string | null };

export type CheckInRow = CheckInState & {
  id: number;
  nom: string;
  prenom: string;
  /** URL publique de la photo de l'adhérent ; null s'il n'en a pas. */
  avatarUrl: string | null;
  vote: CheckInVote;
  /** Paiement HelloAsso trouvé (true) ou non (false) ; null / absent = pas de vérification pour cet événement. */
  paid?: boolean | null;
};

export type CheckInSheet = {
  event: Omit<StaffCheckInEvent, 'votes' | 'checkedCount'>;
  checkedCount: number;
  data: CheckInRow[];
  /** Un formulaire HelloAsso est lié à l'événement et ses paiements ont pu être lus. */
  paymentsChecked?: boolean;
  /** Message si la lecture des paiements HelloAsso a échoué. */
  paymentsError?: string | null;
};

/** Remises de bonnet d'un adhérent (la dernière en date). */
export type CapState = { count: number; lastAt: string | null; lastBy: string | null };
// ---- États en direct (actualisation automatique des écrans du Staff) ----

export type CheckInLive = {
  checkedCount: number;
  checked: { id: number; checkedAt: string | null; checkedBy: string | null }[];
  /** [id adhérent, vote] pour ceux qui ont voté. */
  votes: [number, CheckInVote][];
};
/** Adhérents qui ont reçu au moins un bonnet ; les autres n'y figurent pas. */
export type CapsLive = { rows: ({ id: number } & CapState)[] };
export type PerfTestsLive = { results: ({ id: number } & PerfTestEntryState)[] };

export type CapRow = CapState & {
  id: number;
  nom: string;
  prenom: string;
  /** URL publique de la photo de l'adhérent ; null s'il n'en a pas. */
  avatarUrl: string | null;
  categorie: string | null;
};

// ---- Saisie des temps des tests chronométrés (entraîneurs) ----

/** Prise de temps en cours, à venir ou récente. */
export type StaffPerfTestSession = {
  id: number;
  /** Code de l'épreuve (run_1500, run_2000, swim_400, bike_climb_2k). */
  test: string;
  icon: string;
  /** Épreuve avec le bassin en natation (« 400 m natation — bassin 25 m »). */
  label: string;
  poolLength: number | null;
  /** Période : « 12/03/2026 » ou « du 12/03 au 14/03/2026 ». */
  datesLabel: string;
  notes: string | null;
  status: 'upcoming' | 'ongoing' | 'past';
  /** Présent dans la liste uniquement. */
  resultsCount?: number;
};

/** Temps d'un adhérent sur une prise de temps ; warning = temps hors de la fourchette plausible. */
export type PerfTestEntryState = { seconds: number | null; time: string | null; by: string | null; warning: string | null };

export type PerfTestSheetRow = PerfTestEntryState & {
  id: number;
  nom: string;
  prenom: string;
  categorie: string | null;
  /** Dernier temps sur la même épreuve avant cette prise de temps. */
  last: { time: string; date: string } | null;
  /** Meilleur temps antérieur. */
  best: string | null;
};

export type StaffPerfTestSheet = {
  session: StaffPerfTestSession;
  enteredCount: number;
  /** Temps d'anciens adhérents (sans compte), visibles dans le backend uniquement. */
  legacyCount: number;
  data: PerfTestSheetRow[];
};

export type PerfTestDeclarationStatus = 'pending' | 'accepted' | 'rejected';

/** Un temps que j'ai déclaré (prise de temps individuelle) : à valider par les entraîneurs. */
export type PerfTestDeclaration = {
  id: number;
  test: string;
  poolLength: number | null;
  label: string;
  /** Jour de la prise de temps, YYYY-MM-DD. */
  date: string;
  timeSeconds: number;
  time: string;
  comment: string | null;
  status: PerfTestDeclarationStatus;
  /** Motif donné par l'entraîneur (surtout en cas de refus). */
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
};

/** Un de mes temps (« Mon évolution »), toutes saisons confondues. */
export type PerfTestMineResult = {
  sessionId: number;
  /** Période de la prise de temps : début YYYY-MM-DD, fin (null = une seule journée). */
  date: string;
  endDate: string | null;
  /** Année de début de la saison (2025 = saison 2025-2026). */
  season: number;
  seasonLabel: string;
  timeSeconds: number;
  /** « 5:42 » ou « 1:02:15 ». */
  time: string;
  /** Mon rang dans la séance (ex æquo = même rang) et nombre de participants. */
  rank: number;
  participants: number;
  /** Écart avec mon test précédent sur la même épreuve (négatif = plus rapide) ; null pour le premier. */
  deltaSeconds: number | null;
  /** True pour mon record sur cette épreuve. */
  isBest: boolean;
};

/** Mes temps sur une épreuve (en natation : par longueur de bassin), du plus ancien au plus récent. */
export type PerfTestMineGroup = {
  key: string;
  test: string;
  label: string;
  /** Libellé court (sous-onglets) ; absent sur un backend antérieur. */
  shortLabel?: string;
  icon: string;
  poolLength: number | null;
  best: { timeSeconds: number; time: string; seasonLabel: string; date: string; endDate: string | null };
  results: PerfTestMineResult[];
};

export type PerfTestsMineResponse = {
  groups: PerfTestMineGroup[];
};

/** Un intervalle d'allure d'une épreuve : « Moins de 6:00 », « De 6:00 à 6:29 »… « 8:00 et plus ». */
export type PerfTestInterval = { level: number; label: string };

/** Séance (prise de temps) où un temps a été réalisé : période AAAA-MM-JJ (fin null = une seule journée) et notes. */
export type PerfTestRecapSession = { id: number; date: string; endDate: string | null; notes: string | null };

/** Un adhérent dans le récap d'une saison : son meilleur temps, son allure (1 à 5) et la séance. */
export type PerfTestRecapRow = {
  /** null pour un ancien adhérent sans compte. */
  userId: number | null;
  fullName: string;
  /** Allure du club : 1 à 5. */
  level: number;
  /** Temps réel (« 5:42 »). */
  time: string;
  /** Temps retenu pour l'allure : égal au temps réel, sauf natation en bassin de 50 m (moins 10 s). */
  effectiveTime: string;
  /** Natation en bassin de 50 m : le temps retenu diffère du temps réel (à mentionner). */
  adjusted: boolean;
  poolLength: number | null;
  session: PerfTestRecapSession;
  mine: boolean;
};

/** Récap d'une épreuve sur la saison affichée : un temps par adhérent, du plus rapide au plus lent. */
export type PerfTestRecap = {
  test: string;
  label: string;
  shortLabel: string;
  icon: string;
  intervals: PerfTestInterval[];
  /** Mention de la correction du bassin de 50 m (natation), null pour les autres épreuves. */
  adjustmentNote: string | null;
  rows: PerfTestRecapRow[];
  /** Mon allure sur cette épreuve cette saison, null si je n'ai pas de temps. */
  mine: { level: number; time: string; effectiveTime: string; adjusted: boolean } | null;
};

/** Mon allure sur l'épreuve que j'ai passée en dernier dans un sport (saison la plus récente où j'ai un temps). */
export type PerfTestAllure = {
  test: string;
  label: string;
  shortLabel: string;
  icon: string;
  level: number;
  seasonLabel: string;
  time: string;
  effectiveTime: string;
  adjusted: boolean;
  poolLength: number | null;
  session: PerfTestRecapSession;
  intervals: PerfTestInterval[];
  adjustmentNote: string | null;
};

export type PerfTestsResponse = {
  /** Saison affichée, par son année de début (2025 = saison 2025-2026, sept. → août). */
  season: number;
  /** Saisons disponibles, la plus récente d'abord. */
  seasons: { year: number; label: string }[];
  groups: PerfTestGroup[];
  /** Récap de la saison par épreuve (course, natation, vélo), avec l'allure de chacun. Absent des anciennes réponses. */
  recaps?: PerfTestRecap[];
};

export type StaffPresenceStatus = 'scheduled' | 'attended' | 'unavailable';

export type StaffAbsenceReason = 'maladie' | 'vacances' | 'deplacement' | 'formation' | 'recuperation';

export type StaffPresence = {
  id: number;
  /** null si c'est une tâche custom (hors créneau). */
  slotId: number | null;
  isCustom: boolean;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  weekStartsAt: string; // YYYY-MM-DD
  status: StaffPresenceStatus;
  notes: string | null;
};

/** TrainingSlot tel que renvoyé par /api/me/staff-presence avec ma présence éventuelle. */
export type StaffPresenceSlot = TrainingSlot & {
  myPresence: {
    id: number;
    status: StaffPresenceStatus;
    notes: string | null;
  } | null;
  /** Tous les staff déjà positionnés sur ce créneau (moi inclus). */
  assignedStaff: AssignedStaff[];
};

export type StaffPresenceWeek = {
  week: string;
  slots: StaffPresenceSlot[];
  customTasks: StaffPresence[];
  /** True si le user a déclaré être non-dispo cette semaine (marqueur global). */
  unavailable: boolean;
  /** Motif structuré de l'indisponibilité hebdomadaire. */
  unavailableReason: StaffAbsenceReason | null;
  /** Note libre associée à l'indisponibilité, en complément du motif. */
  unavailableNotes: string | null;
  /** Absences déclarées journée par journée pour cette semaine, indexées par date ISO (YYYY-MM-DD). */
  dayUnavailabilities: Record<string, { reason: StaffAbsenceReason | null; notes: string | null }>;
};

/**
 * Un créneau de la semaine type du club, avec mon marqueur personnel
 * « présent en temps normal » — indépendant de toute semaine précise.
 */
export type StaffPresenceTemplateSlot = {
  slotTemplateId: number;
  dayOfWeek: number; // 1 = lundi, 7 = dimanche
  startTime: string; // "HH:MM"
  durationMinutes: number;
  sport: SportKey;
  sportLabel: string;
  sportIcon: string;
  sportColor: string;
  title: string;
  location: string;
  present: boolean;
};

/** Un staff positionné sur un créneau. */
export type AssignedStaff = {
  userId: number;
  fullName: string;
  role: 'entraineur' | 'encadrant';
  status: StaffPresenceStatus;
  notes: string | null;
};

export type PoolBadge = {
  id: number;
  title: string | null;
  notes: string | null;
  imageUrl: string;
  updatedAt: string | null;
};

export type CharterFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'checkbox'
  | 'select'
  | 'radio';

/**
 * Public cible d'un engagement :
 *  - 'all' (défaut si absent) : visible par tout le monde
 *  - 'parent_jeune'           : uniquement pour les profils Parent ou Jeune
 *  - 'senior'                 : uniquement pour les profils Sénior
 *
 * (Valeur `other` acceptée en entrée comme alias rétro-compat de `senior`.)
 */
export type CharterFieldAudience = 'all' | 'parent_jeune' | 'senior' | 'other';

export type CharterField = {
  id: string;
  /** Titre optionnel affiché en tête de l'engagement (acceptation + récap). */
  title?: string;
  label: string;
  type: CharterFieldType;
  required?: boolean;
  help?: string;
  options?: string[];
  /**
   * Explication multi-ligne de l'engagement — surtout utile pour les
   * cases à cocher : le `label` est la phrase d'acceptation, la
   * `description` détaille ce à quoi l'adhérent s'engage.
   */
  description?: string;
  audience?: CharterFieldAudience;
};

export type Charter = {
  id: number;
  title: string;
  version: string;
  content: string;
  /** Message final HTML affiché juste avant le bouton « Valider mon accès ». */
  finalMessage: string | null;
  publishedAt: string;
  hasForm: boolean;
  fields: CharterField[];
};

export type CharterStatus = {
  charter: Charter | null;
  acceptanceRequired: boolean;
  /** true si l'user a déjà signé un formulaire d'acceptation (toutes chartes confondues). */
  hasEverAccepted: boolean;
};

export type CharterAnswers = Record<string, string | number | boolean | null>;

/** Rôle CoDir d'un adhérent (source enum backend BoardRole). */
export type BoardRole = 'president' | 'tresorier' | 'secretaire' | 'membre_codir';

/** Membre affiché sur la page trombinoscope Comité. */
export type CommitteeMember = {
  id: number;
  fullName: string;
  prenom: string | null;
  nom: string | null;
  avatarUrl: string | null;
  boardRole: BoardRole | null;
  boardRoleLabel: string | null;
  clubFunction: string | null;
};

export type CommitteeResponse = {
  bureau: CommitteeMember[];
  codir: CommitteeMember[];
};

export type StaffResponse = {
  coaches: CommitteeMember[];
  encadrants: CommitteeMember[];
};

export const REACTION_EMOJIS = ['👍', '❤️', '🔥', '😂', '😮', '👏'] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

/** Enfant adhérent lié à mon compte parent (Phase E). */
export type LinkedChild = {
  id: number;
  fullName: string;
  prenom: string;
  nom: string;
  numLicence: string | null;
  licenceLabel: string;
  categorieFFTri: string | null;
  profiles: string[];
  isActive: boolean;
};

export type LinkedChildrenResponse = {
  data: LinkedChild[];
  canManage: boolean;
};

/** Réponse GET /api/me/family + POST /api/me/family-link. */
export type FamilyResponse = {
  children: LinkedChild[];
  parents: LinkedChild[];
  /** Comptes liés (email/famille) pas encore déclarés comme enfant/parent. */
  assignable: LinkedChild[];
  linkedProfiles: LinkedProfile[];
};

/**
 * Types de relation posables depuis le mobile.
 * Seul le compte parent gère le lien vers ses enfants ; l'inverse
 * (« mon parent m'a déclaré ») apparaît dans la vue de l'enfant mais
 * n'est pas éditable côté enfant.
 */
export type FamilyRelation = 'child' | 'none';

/** Entraîneur sélectionnable comme destinataire de message (Phase messages). */
export type Trainer = {
  id: number;
  fullName: string;
};

/**
 * Portée d'un message :
 *  - club          : adressé au club → visible admins
 *  - trainer       : adressé à UN entraîneur nommé (recipientId renseigné)
 *  - all_trainers  : adressé à TOUS les entraîneurs actifs
 */
export type MessageScope = 'club' | 'trainer' | 'all_trainers';

/**
 * Catégorie/intention d'un message :
 *  - general      : composer libre (défaut, comportement historique)
 *  - bug          : signalement de bug appli (bouton dédié)
 *  - improvement  : idée d'amélioration appli (bouton dédié)
 *  - help_offer   : proposition d'aide au club (bouton dédié)
 */
export type MessageCategory = 'general' | 'bug' | 'improvement' | 'help_offer';

/**
 * Un tour de conversation au-delà du 2e échange verrouillé (body → reply).
 * Posté par l'une ou l'autre partie une fois `hasReply`/`canThreadReply` vrai,
 * sans limite de tours.
 */
export type ThreadEntry = {
  id: number;
  authorId: number;
  authorLabel: string;
  content: string;
  createdAt: string;
  /** Dernière modification par son auteur ; null / absent = jamais modifié. */
  editedAt?: string | null;
};

/** Message envoyé depuis l'app (côté expéditeur). */
export type UserMessage = {
  id: number;
  scope: MessageScope;
  category: MessageCategory;
  /** Libellé prêt-à-afficher (« Bug appli », « Idée d'amélioration »…). */
  categoryLabel: string;
  /** Emoji illustratif (🐞, 💡, 🤝, 💬). */
  categoryIcon: string;
  /** Renseigné uniquement pour scope='trainer'. */
  recipientId: number | null;
  /** Libellé prêt-à-afficher : « Le club », « Tous les entraîneurs » ou « Prénom Nom ». */
  recipientLabel: string;
  subject: string | null;
  body: string;
  sentAt: string;
  /** Dernière modification du message par moi ; null / absent = jamais modifié. */
  editedAt?: string | null;
  /** Réponse (text) si reçue. */
  reply: string | null;
  repliedAt: string | null;
  /** Dernière modification de la réponse par son auteur ; null / absent = jamais modifiée. */
  replyEditedAt?: string | null;
  /** Nom de l'admin/entraîneur qui a répondu. */
  repliedByLabel: string | null;
  hasReply: boolean;
  /** Horodatage d'archivage côté expéditeur (null = non archivé). */
  senderArchivedAt: string | null;
  /** Réponse reçue que je n'ai pas encore ouverte (pastille « Nouveau »). Absent = non lu inconnu. */
  unread?: boolean;
  /** Tours de conversation postés après la réponse verrouillée, dans l'ordre chronologique. */
  thread: ThreadEntry[];
  /** true dès que `hasReply` — l'expéditeur peut alors poursuivre la conversation sans limite. */
  canThreadReply: boolean;
};

/**
 * Message reçu (boîte de réception d'un entraîneur ou d'un admin).
 * L'état d'archivage `myArchivedAt` est PROPRE au viewer — chaque
 * destinataire d'un message scope=all_trainers/club archive
 * indépendamment des collègues.
 */
export type InboxMessage = {
  id: number;
  scope: MessageScope;
  /** Ex : « Pour vous seul », « Pour tous les entraîneurs », « Pour le club (admins) ». */
  scopeLabel: string;
  category: MessageCategory;
  categoryLabel: string;
  categoryIcon: string;
  senderId: number;
  senderLabel: string;
  subject: string | null;
  body: string;
  sentAt: string;
  /** Dernière modification du message par son expéditeur ; null / absent = jamais modifié. */
  editedAt?: string | null;
  reply: string | null;
  repliedAt: string | null;
  /** Dernière modification de la réponse par son auteur ; null / absent = jamais modifiée. */
  replyEditedAt?: string | null;
  repliedById: number | null;
  repliedByLabel: string | null;
  hasReply: boolean;
  /** false si un collègue a déjà répondu (verrou une-seule-réponse). */
  canReply: boolean;
  /** Horodatage d'archivage individuel du viewer (null = non archivé). */
  myArchivedAt: string | null;
  /** Message que je n'ai pas encore ouvert (ni répondu, ni archivé) : pastille « Nouveau ». */
  unread?: boolean;
  /** Tours de conversation postés après la réponse verrouillée, dans l'ordre chronologique. */
  thread: ThreadEntry[];
  /** true dès que `hasReply` — n'importe quel viewer éligible côté destinataire peut alors poursuivre la conversation sans limite. */
  canThreadReply: boolean;
};

/**
 * Bourse aux équipements (onglet Club) — annonce d'occasion entre
 * adhérents. Résumé pour la liste : titre + 1re photo + prénom auteur.
 */
export type MarketplaceListingSummary = {
  id: number;
  title: string;
  /** Absent sur un backend antérieur à l'ajout du champ. */
  authorId?: number;
  authorFirstName: string;
  authorFullName: string;
  createdAt: string;
  /** Mise en ligne ou dernière réactivation (ordre de la liste). Absent des anciennes réponses. */
  publishedAt?: string;
  /** Prix en euros ; null = non renseigné. Absent des anciennes réponses. */
  price?: number | null;
  /** null si l'annonce n'a aucune photo. */
  photoUrl: string | null;
  photoCount: number;
  /** J'aime cette annonce : elle reste dans ma liste tant que son auteur ne la supprime pas, même expirée ou en pause. Absent des anciennes réponses. */
  liked?: boolean;
  /** En pause chez son auteur (n'est dans ma liste que parce que je l'aime). Absent des anciennes réponses. */
  paused?: boolean;
  /** Expirée : plus de 10 jours depuis sa mise en ligne (n'est dans ma liste que parce que je l'aime). Absent des anciennes réponses. */
  expired?: boolean;
};

export type MarketplaceListingPhoto = {
  id: number;
  url: string;
};

/** Détail complet d'une annonce. */
export type MarketplaceListing = {
  id: number;
  title: string;
  description: string;
  authorId: number;
  authorFirstName: string;
  authorFullName: string;
  createdAt: string;
  updatedAt: string | null;
  /** Mise en ligne ou dernière réactivation. Absent des anciennes réponses. */
  publishedAt?: string;
  /** Prix en euros ; null = non renseigné. Absent des anciennes réponses. */
  price?: number | null;
  paused: boolean;
  /** Expirée : plus de 10 jours depuis la mise en ligne / réactivation — masquée du club, seul l'auteur peut la réactiver. */
  expired?: boolean;
  /** Fin de visibilité (mise en ligne + 10 jours). */
  expiresAt?: string;
  photos: MarketplaceListingPhoto[];
  /**
   * Discussion déjà ouverte par le viewer avec le vendeur — renseigné
   * uniquement par GET /listings/{id} (null pour l'auteur ou s'il n'a
   * encore jamais écrit).
   */
  myConversationId?: number | null;
  /** J'aime cette annonce — renseigné uniquement par GET /listings/{id} (toujours false pour l'auteur). */
  liked?: boolean;
};

/** Ligne de la liste « Messages » de la bourse (acheteur ou vendeur). */
export type MarketplaceConversationSummary = {
  id: number;
  /** 'listing' = annonce de la bourse aux équipements, 'bib' = offre de dossards. */
  kind: 'listing' | 'bib';
  listingId: number | null;
  bibOfferId: number | null;
  /** Titre du sujet (annonce ou « Dossard <course> »). */
  listingTitle: string;
  listingPhotoUrl: string | null;
  /** true si je suis l'auteur de l'annonce (l'autre est alors un acheteur potentiel). */
  iAmSeller: boolean;
  otherFirstName: string;
  otherFullName: string;
  lastMessage: { content: string; mine: boolean; createdAt: string } | null;
  lastMessageAt: string;
};

export type MarketplaceMessage = {
  id: number;
  mine: boolean;
  authorFirstName: string;
  content: string;
  createdAt: string;
  /** Dernière modification par son auteur ; null / absent = jamais modifié. */
  editedAt?: string | null;
};

export type MarketplaceConversation = {
  id: number;
  kind: 'listing' | 'bib';
  listingId: number | null;
  bibOfferId: number | null;
  listingTitle: string;
  listingPaused: boolean;
  iAmSeller: boolean;
  otherFirstName: string;
  otherFullName: string;
  messages: MarketplaceMessage[];
};

// ---- Compétitions proposées (onglet Social) : un ou plusieurs jours, une ou plusieurs épreuves ----

export type RaceType = 'triathlon' | 'trail' | 'route' | 'cross' | 'cyclosportive' | 'eau_libre' | 'autre';
export type RaceTypeOption = { value: RaceType; label: string };
/**
 * Réponse d'un adhérent à une course proposée (pas de réponse = null) : `interested` = « Je suis inscrit(e) »
 * (« Partant(e) » quand un capitaine organise l'inscription groupée), `maybe` = « Intéressé(e) ».
 */
export type RaceVote = 'interested' | 'maybe';

/**
 * Modération d'une compétition proposée : `pending` = en attente de validation par un administrateur (visible de son
 * auteur seul), `validated` = publiée, `refused` = non retenue (visible de son auteur seul ; il peut la corriger, elle
 * repart alors en validation).
 */
export type RaceProposalStatus = 'pending' | 'validated' | 'refused';

export type RaceProposal = {
  id: number;
  name: string;
  /** Premier jour AAAA-MM-JJ */
  raceDate: string;
  /** Dernier jour AAAA-MM-JJ (compétition sur plusieurs jours) ; null = une seule journée. Absent des anciennes réponses. */
  raceEndDate?: string | null;
  url: string | null;
  /** Texte libre de présentation (distance, parcours, contexte…). Absent des anciennes réponses. */
  description?: string | null;
  /** L'auteur contacte l'organisateur et propose une inscription groupée. */
  captain: boolean;
  /** Capitaine : date limite de réponse (AAAA-MM-JJ, incluse) avant l'inscription groupée ; null = aucune. Absent des anciennes réponses. */
  registrationDeadline?: string | null;
  /** True = la date limite est dépassée : les réponses sont figées. Absent des anciennes réponses. */
  votesClosed?: boolean;
  /** Modération par un administrateur. Absent des anciennes réponses = publiée (validated). */
  status?: RaceProposalStatus;
  statusLabel?: string;
  /** Motif d'un refus (vu de l'auteur seul). */
  moderationNote?: string | null;
  /** Première publication (validation) AAAA-MM-JJ…, null tant qu'elle n'est pas publiée. */
  publishedAt?: string | null;
  /** Rang croissant de publication : repère des « nouveautés non vues » (l'id seul ne convient pas à une validation tardive). */
  publishedRank?: number | null;
  /** Covoiturage activé par l'auteur (conducteur/passager, mise en relation WhatsApp). */
  carpoolingEnabled: boolean;
  type: RaceType;
  typeLabel: string;
  authorId: number;
  authorFirstName: string;
  authorFullName: string;
  createdAt: string;
  updatedAt: string | null;
  myVote: RaceVote | null;
  interestedCount: number;
  maybeCount: number;
  interested: { id: number; fullName: string }[];
  maybe: { id: number; fullName: string }[];
  /** Courses (épreuves) de la compétition, ajoutées par les adhérents. Absent des anciennes réponses. */
  courses?: RaceCourse[];
};

/** Course d'une compétition proposée : « Triathlon M », « Trail 25 km »… */
export type RaceCourse = {
  id: number;
  name: string;
  /** AAAA-MM-JJ, dans les dates de la compétition ; null = non précisé. */
  date: string | null;
  /** Distances, horaire de départ, format… */
  details: string | null;
  authorFirstName: string | null;
  /** Je l'ai ajoutée, ou la compétition est la mienne. */
  canDelete: boolean;
  /** Adhérents qui font cette course (faire une course vaut présence à la compétition). Absent des anciennes réponses. */
  participants?: { id: number; fullName: string }[];
  /** Je fais cette course. */
  participating?: boolean;
};

export type RaceCourseInput = { name: string; date: string; details: string };

export type RaceProposalInput = {
  name: string;
  raceDate: string;
  /** Dernier jour AAAA-MM-JJ ('' = une seule journée). */
  raceEndDate: string;
  /** Création seulement : courses saisies avec la compétition. */
  courses?: RaceCourseInput[];
  url: string;
  /** Texte libre ('' = aucun). */
  description: string;
  captain: boolean;
  /** Capitaine : date limite de réponse AAAA-MM-JJ ('' = aucune). */
  registrationDeadline: string;
  carpoolingEnabled: boolean;
  type: RaceType;
};

// ---- Bourse aux dossards (onglet Social) ----

export type BibExchangeType = 'don' | 'revente';

export type BibOffer = {
  id: number;
  raceName: string;
  /** AAAA-MM-JJ */
  raceDate: string;
  quantity: number;
  exchangeType: BibExchangeType;
  /** Prix unitaire en centimes (revente uniquement), null si non fixé. */
  unitPriceCents: number | null;
  /** Revente : prix à négocier. */
  negotiable: boolean;
  description: string | null;
  authorId: number;
  authorFirstName: string;
  authorFullName: string;
  createdAt: string;
  updatedAt: string | null;
  paused: boolean;
  /** Course déjà passée (n'apparaît plus que dans « Mes dossards »). */
  past: boolean;
  /** Détail uniquement : discussion déjà ouverte avec l'auteur. */
  myConversationId?: number | null;
};

export type BibOfferInput = {
  raceName: string;
  raceDate: string;
  quantity: number;
  exchangeType: BibExchangeType;
  /** Euros, ex. « 25 » ou « 25,50 » — vide si non fixé. */
  unitPrice: string;
  negotiable: boolean;
  description: string;
};

// ---- Photos du club (galerie Piwigo, onglet Social) ----

export type PhotoAlbum = {
  id: number;
  name: string;
  comment: string | null;
  nbImages: number;
  /** Date de la dernière photo ajoutée (format Piwigo « AAAA-MM-JJ hh:mm:ss »). */
  dateLast: string | null;
  /** Photo de couverture (id Piwigo, choisie par les adhérents sinon proposée par Piwigo), null si album vide. */
  coverImageId: number | null;
  /** Cadrage de la couverture dans la vignette, en % (50 / 50 = centrée), comme `object-position`. */
  coverFocusX: number;
  coverFocusY: number;
  /** Seulement dans le détail d'un album : l'adhérent peut en choisir la couverture. */
  canEditCover?: boolean;
  /** Seulement dans le détail d'un album : le staff peut y publier des photos au nom d'un autre adhérent. */
  canPostForOthers?: boolean;
};

/** Adhérent au nom de qui le staff peut publier des photos (identité et photo seulement). */
export type PhotoAuthor = {
  id: number;
  nom: string;
  prenom: string;
  avatarUrl: string | null;
};

/** Réponse de l'enregistrement de la couverture d'un album. */
export type PhotoAlbumCoverResult = {
  coverImageId: number | null;
  coverFocusX: number;
  coverFocusY: number;
};

export type PhotoImage = {
  id: number;
  width?: number;
  height?: number;
  dateAvailable?: string | null;
  /** Auteur si la photo a été postée depuis l'appli, sinon null. */
  authorName: string | null;
  mine: boolean;
  canDelete: boolean;
};

export type PhotoAlbumPage = {
  album: PhotoAlbum;
  images: PhotoImage[];
  page: number;
  perPage: number;
  total: number;
};

// ---- Groupes d'entraînement à la volée (créés par un encadrant / entraîneur) ----

/** Séance de référence d'un groupe (planning au moment de sa création). */
export type TrainingGroupSession = { title: string; startsAt: string | null };

/** Encadrant du groupe, avec de quoi le joindre. */
export type TrainingGroupCoach = {
  id: number;
  nom: string;
  prenom: string;
  fullName: string;
  avatarUrl: string | null;
  telephone: string | null;
  isMe: boolean;
};

/**
 * Adhérent du groupe. Les encadrants du groupe reçoivent `telephone`, `telephoneOf` et `telephoneUrgence` ; les autres
 * adhérents du groupe reçoivent seulement le téléphone propre de l'adhérent (jamais celui d'un profil Jeune, ni un numéro
 * de parent ou d'urgence) ; un encadrant d'un autre groupe de la séance n'a que le nom et la photo.
 */
export type TrainingGroupMember = {
  id: number;
  nom: string;
  prenom: string;
  avatarUrl: string | null;
  /** C'est moi. */
  isMe: boolean;
  telephone?: string | null;
  /** Nom du parent quand le numéro est le sien (enfant sans téléphone). */
  telephoneOf?: string | null;
  telephoneUrgence?: string | null;
  /** Profil Jeune (fourni aux encadrants du groupe) : accès rapide à ses documents officiels. */
  isJeune?: boolean;
  /** Jeune (encadrants du groupe) : autorisation de rentrer seul, URL authentifiée (`?bearer=`) ; null = non déposée. */
  goHomeAlone?: { url: string; expired: boolean } | null;
};

/** Commentaire d'un encadrant ou d'un adhérent du groupe : un texte et / ou un point GPS. */
export type TrainingGroupComment = {
  id: number;
  authorId: number;
  authorName: string;
  authorAvatarUrl: string | null;
  content: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  canDelete: boolean;
};

/** Position partagée à sa demande par un encadrant ou un adhérent du groupe. */
export type TrainingGroupPosition = {
  userId: number;
  fullName: string;
  /** Encadrant (marqueur d'une autre couleur sur la carte) ou adhérent. */
  isCoach: boolean;
  latitude: number;
  longitude: number;
  /** Précision du GPS en mètres, null si inconnue. */
  accuracy: number | null;
  updatedAt: string;
};

/** Séance (créneau d'entraînement) à laquelle un groupe est adossé : de quoi ouvrir le détail du créneau. */
export type TrainingGroupSlotRef = {
  /** Date AAAA-MM-JJ de la semaine (lundi). */
  week: string;
  /** Date AAAA-MM-JJ de la séance. */
  date: string;
  /** Heure de début, « HH:MM ». */
  time: string;
  templateId: number | null;
  slotId: number | null;
};

/**
 * Ce qui rattache un groupe à sa séance : sport (natation, vélo, course, multi…), places, allure du club (1 à 5) et vitesse.
 * Tout est null pour un ancien groupe, créé avant l'adossement à un créneau.
 */
export type TrainingGroupFacts = {
  /** Clé de la séance (« t12:2026-10-26 » ou « s45 »), null pour un ancien groupe. */
  occ: string | null;
  slot: TrainingGroupSlotRef | null;
  sport: string | null;
  sportLabel: string | null;
  sportIcon: string | null;
  /** Nombre maximal d'adhérents ; null = sans limite choisie. */
  capacity: number | null;
  placesLeft: number | null;
  /** Allure du club : 1 à 5 ; null si non précisée. */
  paceLevel: number | null;
  /** Vitesse en texte libre (« 28 km/h », « 5'30 /km », « 1'50 /100 m »), en complément de l'allure. */
  speed: string | null;
  /** La séance a commencé (les adhérents peuvent encore choisir ou quitter le groupe tant qu'il est actif). */
  started: boolean;
};

/** Un autre groupe de la même séance, vu par un encadrant de la séance. */
export type TrainingGroupSibling = {
  id: number;
  name: string;
  paceLevel: number | null;
  speed: string | null;
  capacity: number | null;
  memberCount: number;
  /** C'est un groupe que j'encadre moi-même. */
  isMine: boolean;
  coaches: string[];
};

export type TrainingGroup = TrainingGroupFacts & {
  id: number;
  /** Nom affiché (« Groupe de Marc » par défaut). */
  name: string;
  /** Nom choisi par l'encadrant, null s'il n'en a pas donné. */
  rawName: string | null;
  info: string | null;
  createdAt: string;
  /** Fin de validité : 8 heures après le début de la séance (ou plus tôt si un encadrant supprime le groupe). */
  expiresAt: string;
  /** Je suis encadrant de ce groupe (gestion complète) ; sinon simple adhérent (consultation, commentaires, position). */
  isCoach: boolean;
  /** J'ai choisi ce groupe (ou un encadrant m'y a ajouté). */
  isMember: boolean;
  /** Lecture seule : groupe d'un autre encadrant de la même séance (je n'en suis ni encadrant ni membre). */
  isSibling: boolean;
  /** Les autres groupes de la séance, pour les encadrants de la séance (vide pour un simple adhérent). */
  siblings: TrainingGroupSibling[];
  session: TrainingGroupSession | null;
  coaches: TrainingGroupCoach[];
  members: TrainingGroupMember[];
  attachments: ArticleAttachment[];
  comments: TrainingGroupComment[];
  positions: TrainingGroupPosition[];
};

export type TrainingGroupSummary = TrainingGroupFacts & {
  id: number;
  name: string;
  expiresAt: string;
  isCoach: boolean;
  isMember: boolean;
  sessionTitle: string | null;
  sessionStartsAt: string | null;
  memberCount: number;
  coaches: { id: number; fullName: string; avatarUrl: string | null }[];
};

/** Séance (tout sport, à venir) à laquelle un encadrant peut adosser un nouveau groupe. */
export type TrainingGroupSessionOption = {
  occ: string;
  /** Date AAAA-MM-JJ du lundi de la semaine. */
  week: string;
  /** Date AAAA-MM-JJ de la séance. */
  date: string;
  templateId: number | null;
  slotId: number | null;
  startTime: string;
  startsAt: string;
  endsAt: string;
  title: string;
  location: string;
  sport: string;
  sportLabel: string;
  sportIcon: string;
  /** Groupes déjà créés pour cette séance (par d'autres encadrants). */
  groupCount: number;
};

export type TrainingGroupsMine = {
  data: TrainingGroupSummary[];
  /**
   * Groupes des autres encadrants sur les séances que j'encadre (lecture seule), pour l'espace Staff où le mien est
   * distingué. Absent d'un serveur qui n'a pas encore cette version.
   */
  others?: TrainingGroupSummary[];
  /** Encadrant / entraîneur : peut créer un groupe (un par séance). */
  canCreate: boolean;
  /** Séances proposées pour un nouveau groupe (hors celles où j'ai déjà le mien). */
  sessions: TrainingGroupSessionOption[];
};

/** Un groupe vu depuis le créneau : de quoi le choisir. */
export type SlotGroup = {
  id: number;
  name: string;
  paceLevel: number | null;
  speed: string | null;
  info: string | null;
  capacity: number | null;
  memberCount: number;
  placesLeft: number | null;
  full: boolean;
  isMember: boolean;
  isCoach: boolean;
  /** Je peux ouvrir ce groupe : le mien, celui que j'ai choisi, ou — encadrant de la séance — celui d'un autre encadrant. */
  canView: boolean;
  coaches: { id: number; fullName: string; avatarUrl: string | null }[];
};

/** Les groupes d'un créneau d'entraînement. */
export type SlotGroups = {
  groups: SlotGroup[];
  /** Les groupes de la séance sont terminés (8 heures après son début) : plus de choix. */
  closed: boolean;
  canChoose: boolean;
  /** Le groupe que j'ai choisi pour cette séance. */
  myGroupId: number | null;
};

/** Encadrant / entraîneur proposé comme co-encadrant. */
export type TrainingGroupStaffCandidate = {
  id: number;
  nom: string;
  prenom: string;
  avatarUrl: string | null;
  /** Groupe que cet encadrant gère déjà sur la séance demandée (un seul par séance) ; null sinon. */
  activeGroupId: number | null;
};

export type TrainingGroupInput = {
  name: string;
  info: string;
  memberIds: number[];
  coachIds: number[];
  /** Séance du groupe : semaine + créneau de la semaine type ou occasionnel. */
  slot: { week: string; templateId?: number; slotId?: number };
  /** Nombre maximal d'adhérents ; null = pas de limite. */
  capacity: number | null;
  /** Allure du club (1 à 5), null si non précisée. */
  paceLevel: number | null;
  speed: string;
};

// ---- Documents des jeunes : fiche sanitaire et autorisation de rentrer seul (permanentes), autorisation de sortie du
// territoire (une par stage) ----

/** Type d'un document de jeune. */
export type YouthDocumentKind = 'health_form' | 'exit_authorization' | 'go_home_alone';
/** Documents permanents (un par jeune) ; l'autorisation de sortie du territoire se dépose pour chaque stage. */
export type YouthPermanentKind = Exclude<YouthDocumentKind, 'exit_authorization'>;

export type YouthDocument = {
  id: number;
  type: YouthDocumentKind;
  typeLabel: string;
  name: string;
  size: number;
  humanSize: string;
  mimeType: string;
  uploadedAt: string;
  /** Qui a déposé le fichier (jeune, parent, staff) ; null si ce compte n'existe plus. */
  uploadedBy: string | null;
  /** Fin de validité AAAA-MM-JJ, null = sans échéance. */
  validUntil: string | null;
  /** La fin de validité est dépassée : à renouveler. */
  expired: boolean;
  /** URL authentifiée (jeton en `?bearer=`) du fichier : PDF et images s'ouvrent dans le navigateur. */
  url: string;
};

/** Un document permanent par type ; null = rien de déposé. */
export type YouthDocumentsByKind = Record<YouthPermanentKind, YouthDocument | null>;

/** Stage auquel participe le jeune, avec son autorisation de sortie du territoire pour ce stage (null = manquante). */
export type YouthStage = {
  id: number;
  title: string;
  icon: string | null;
  location: string | null;
  startsOn: string | null;
  endsOn: string | null;
  exitAuthorization: YouthDocument | null;
};

export type YouthOwner = {
  id: number;
  nom: string;
  prenom: string;
  avatarUrl: string | null;
  age: number | null;
};

export type YouthDocumentsDetail = {
  owner: YouthOwner;
  documents: YouthDocumentsByKind;
  /** Stages publiés du jeune (à venir, en cours ou terminés depuis peu). Absent des anciennes réponses. */
  stages?: YouthStage[];
  /** Modèle à télécharger par type (URL authentifiée, jeton en `?bearer=`) : Cerfa officiel ou PDF du club pré-rempli. */
  templates: Record<YouthDocumentKind, string>;
  /** Numéros pour joindre le jeune et son contact d'urgence : fournis au staff seulement. */
  contact: { telephone: string | null; telephoneOf: string | null; telephoneUrgence: string | null } | null;
};

/** Ligne de la vue d'ensemble du staff. */
export type StaffYouth = YouthOwner & { documents: YouthDocumentsByKind };

/** Déplacement du club (créé depuis le backend) : résumé affiché sur l'accueil des participants. */
export type TripSummary = {
  id: number;
  title: string;
  /** Emoji devant le titre, null si non choisi. */
  icon: string | null;
  location: string | null;
  /** Jour de départ, AAAA-MM-JJ. */
  startsOn: string | null;
  /** Dernier jour, AAAA-MM-JJ ; null = déplacement d'une seule journée. */
  endsOn: string | null;
  participantCount: number;
};

/** Participant d'un déplacement : identité et photo seulement (pas de coordonnées). */
export type TripParticipant = {
  id: number;
  fullName: string;
  prenom: string;
  nom: string;
  avatarUrl: string | null;
  /** Participant d'un stage vu par le staff : profil Jeune. */
  isJeune?: boolean;
  /** Stage, staff, jeune : autorisation de sortie du territoire pour ce stage (null = manquante). */
  exitAuthorization?: { url: string; expired: boolean } | null;
};

/** Vue de contexte d'un déplacement : infos pratiques, événements du calendrier, articles dédiés, participants. */
export type TripDetail = TripSummary & {
  /** HTML de l'éditeur riche (programme, hébergement, rendez-vous…), null si vide. */
  description: string | null;
  events: EventItem[];
  /** Articles réservés aux participants (absents du fil d'actualités), les plus récents d'abord. */
  articles: Article[];
  participants: TripParticipant[];
};

/** Stage du club (créé depuis le backend) : même résumé qu'un déplacement. */
export type StageSummary = TripSummary;

/** Sondage dédié au stage : format de la liste des sondages ouverts, clos compris. */
export type StageSurvey = SurveySummary & { isClosed: boolean };

export type StagePerfTestRow = {
  /** Rang (ex æquo = même rang), du plus rapide au plus lent. */
  rank: number;
  fullName: string;
  timeSeconds: number;
  /** Temps formaté (ex : « 5:42 »). */
  time: string;
  /** True pour mon temps. */
  mine: boolean;
};

/** Prise de temps dédiée au stage, avec son classement. */
export type StagePerfTest = {
  id: number;
  test: string;
  /** Épreuve (+ bassin en natation). */
  label: string;
  icon: string;
  poolLength: number | null;
  /** Début de la période, AAAA-MM-JJ. */
  date: string;
  /** Fin de la période ; null = une seule journée. */
  endDate: string | null;
  notes: string | null;
  participants: number;
  results: StagePerfTestRow[];
};

/**
 * Vue de contexte d'un stage : infos pratiques et éléments propres au stage — entraînements, événements, sondages,
 * prises de temps, articles — qui ne figurent nulle part ailleurs dans l'appli ; et participants.
 */
export type StageDetail = StageSummary & {
  description: string | null;
  trainingSlots: TrainingSlot[];
  events: EventItem[];
  surveys: StageSurvey[];
  perfTests: StagePerfTest[];
  articles: Article[];
  participants: TripParticipant[];
};

/* ---------- Bénévolat d'événement (Breathman…) ---------- */

export type VolunteerRoleKind = 'activity' | 'field';
export type VolunteerApplicationStatus = 'pending' | 'accepted' | 'declined';
/** Couleur d'accent d'un pôle (charte de l'événement). */
export type VolunteerPoleColor = 'teal' | 'sun' | 'coral' | 'orange' | 'navy';

export type VolunteerPoleInfo = {
  id: number;
  name: string;
  /** Présentation du pôle (« Le pôle en bref »). */
  description: string | null;
  /** Affichage libre des responsables, ex. « Pauline & Anne ». */
  managerNames: string | null;
  color: VolunteerPoleColor;
  /** Comptes des responsables de pôle, avec leur photo. */
  managers: VolunteerPerson[];
};

/** Pôle vu par l'adhérent connecté : sa candidature « au pôle » (sans activité) et les membres déjà acceptés. */
export type VolunteerPoleForViewer = VolunteerPoleInfo & {
  myStatus: VolunteerApplicationStatus | null;
  myMessage: string | null;
  applicationsOpen: boolean;
  members: VolunteerPerson[];
};

/** Personne affichée avec sa photo (avatarUrl null → initiales). */
export type VolunteerPerson = { name: string; prenom: string; nom: string; avatarUrl: string | null };

/** Fiche (activité ou poste terrain) telle qu'affichée dans les listes. */
export type VolunteerRoleSummary = {
  id: number;
  kind: VolunteerRoleKind;
  name: string;
  title: string | null;
  poleId: number;
  poleName: string;
  /** Poste terrain : activité de rattachement. */
  activityName: string | null;
  taskCount: number;
  requiredCount: number | null;
  /** Personnes en place (candidatures validées + noms saisis à la main). */
  holders: string[];
  /** Mêmes personnes, avec leur photo. */
  holderPeople: VolunteerPerson[];
  /** « Référente », « Référents », « Référent·e », « Responsables »… accordé selon les personnes en place. */
  holderLabel: string;
  filled: number;
  /** Postes encore à pourvoir (null si le nombre requis n'est pas précisé). */
  missing: number | null;
  /** Activité : une seule personne en place, un binôme est recherché. */
  needsPartner: boolean;
  myStatus: VolunteerApplicationStatus | null;
  /** Écran responsables uniquement. */
  published?: boolean;
};

/** Un appel à bénévoles ouvert (liste du sélecteur quand le club en a plusieurs en même temps). */
export type VolunteerCampaignRef = {
  id: number;
  name: string;
  startsOn: string;
  endsOn: string | null;
  /** Non publié : visible seulement par ses testeurs. */
  preview: boolean;
};

export type VolunteerCampaign = {
  id: number;
  name: string;
  startsOn: string;
  endsOn: string | null;
  location: string | null;
  applicationsDeadline: string | null;
  intro: string | null;
  applicationsOpen: boolean;
  /** Campagne non publiée, visible seulement par ses testeurs. */
  preview: boolean;
  poles: (VolunteerPoleForViewer & { activities: VolunteerRoleSummary[] })[];
  fieldRoles: VolunteerRoleSummary[];
  stats: { poles: number; activities: number; fieldRoles: number; tasks: number };
  myApplicationCount: number;
  isManager: boolean;
  pendingToReview: number;
};

export type VolunteerTask = { phase: 'A' | 'P' | 'O'; text: string; due: string; links: string };

/** Contenu rédactionnel d'une fiche (champs selon le type). */
export type VolunteerRoleContent = {
  // Activité
  missions?: string[];
  strengths?: string[];
  eco?: string;
  facts?: { value: string; label: string }[];
  gain?: string;
  tasks?: VolunteerTask[];
  phaseDates?: string[];
  // Poste terrain
  reportsTo?: string;
  location?: string;
  countNote?: string;
  team?: string;
  schedule?: { when: string; what: string }[];
  rules?: string[];
  equipment?: string[];
  prerequisites?: string[];
};

export type VolunteerRoleDetail = VolunteerRoleSummary & {
  pitch: string | null;
  content: VolunteerRoleContent;
  pole: VolunteerPoleInfo;
  activity: { id: number | null; name: string; holders: string[]; holderPeople: VolunteerPerson[]; holderLabel: string } | null;
  myMessage: string | null;
  applicationsOpen: boolean;
  campaignName: string;
};

export type VolunteerApplication = {
  id: number;
  status: VolunteerApplicationStatus;
  statusLabel: string;
  message: string | null;
  createdAt: string;
  decidedAt: string | null;
  /** Affecté directement par un responsable. */
  assigned: boolean;
  pole: { id: number; name: string };
  /** Fiche visée ; null = candidature au pôle, sans activité choisie. */
  role: { id: number; kind: VolunteerRoleKind; name: string; title: string | null; poleName: string; published: boolean } | null;
  /** Écran responsables uniquement. */
  user?: { id: number; fullName: string; telephone: string | null; email: string };
  decidedBy?: string | null;
};

export type VolunteerManageResponse = {
  poles: VolunteerPoleInfo[];
  roles: VolunteerRoleSummary[];
  applications: VolunteerApplication[];
};

/* ---------- Comité directeur : ordre du jour ---------- */

export type BoardItemType = 'information' | 'sujet' | 'question';

export type BoardMeetingSummary = {
  id: number;
  /** « CoDir du 23/09/2026 » */
  label: string;
  scheduledAt: string;
  location: string | null;
  closed: boolean;
  /** Prochaine réunion : la plus proche des réunions à venir (jamais une réunion déjà passée). */
  isNext: boolean;
  /** Passée : close, ou dont l'heure est dépassée. Absent d'un serveur pas à jour : déduit de `closed` et de la date. */
  isPast?: boolean;
  itemCount: number;
  answeredCount: number;
};

/**
 * Commentaire (Information / Sujet) ou réponse (Question) d'un membre sur un point. Les commentaires arrivent « en
 * fil » : chacun suivi de ses réponses ; `depth` (0 à 2) donne le retrait, `replyToName` l'auteur du commentaire
 * auquel on répond. (Champs absents d'un serveur pas encore à jour : tout est alors au premier niveau.)
 */
export type BoardComment = {
  id: number;
  parentId?: number | null;
  depth?: number;
  replyToName?: string | null;
  authorName: string;
  text: string;
  isMine: boolean;
  /** Mon commentaire, réunion ouverte : je peux le modifier (même s'il a reçu des réponses). Absent d'un serveur pas à jour. */
  canEdit?: boolean;
  /** Le texte a été modifié depuis sa publication. */
  edited?: boolean;
  canDelete: boolean;
  createdAt: string;
};

/** Action décidée en séance, confiée à un ou plusieurs porteurs (saisie dans le back-office). */
export type BoardAction = {
  id: number;
  text: string;
  /** Noms des porteurs (membres du CoDir ou autres adhérents). */
  assignees: string[];
  /** Échéance, AAAA-MM-JJ (facultative). */
  dueDate: string | null;
  /** Clôturée : n'est plus « en cours ». */
  closed: boolean;
  closedAt: string | null;
  /** En cours et échéance dépassée. */
  overdue: boolean;
  /** Le membre connecté en est l'un des porteurs. */
  isMine: boolean;
};

/** Action en cours, avec le contexte de sa réunion (liste de la vue Comité directeur). */
export type BoardOpenAction = BoardAction & {
  meetingId: number;
  meetingLabel: string;
  /** Point d'ordre du jour porteur de l'action : la réunion s'ouvre directement dessus. Absent d'un serveur pas à jour. */
  itemId?: number;
  /** Valeur du pôle (sert à sa couleur) ; absente des anciennes réponses. */
  pole?: string;
  poleLabel: string;
  /** Point d'ordre du jour concerné (tronqué). */
  pointText: string;
};

export type BoardAgendaItem = {
  id: number;
  pole: string;
  poleLabel: string;
  type: BoardItemType;
  typeLabel: string;
  text: string;
  /** « Qui s'exprime ? » */
  speaker: string | null;
  /** Point ajouté par moi (je peux le modifier), éventuellement pour le compte de quelqu'un d'autre. */
  isMine: boolean;
  /** L'intervenant est moi (pour afficher « (moi) »). Absent d'un serveur pas à jour : on se rabat sur isMine. */
  speakerIsMe?: boolean;
  canEdit: boolean;
  /** Saisis en séance : Qui répond ? / Réponse-Décision / Porteur action (ancien texte libre). */
  respondent: string | null;
  answer: string | null;
  actionOwner: string | null;
  answered: boolean;
  createdAt: string;
  /** Réunion ouverte : on peut commenter le point (ou y répondre, pour une Question) sans limite, et répondre aux commentaires. */
  canComment: boolean;
  comments: BoardComment[];
  actions: BoardAction[];
};

/** Présences saisies dans le back-office : présents et excusés (avec leur rôle au CoDir), invités (avec leur qualité ou organisme). */
export type BoardAttendance = {
  present: { name: string; role: string | null }[];
  excused: { name: string; role: string | null }[];
  guests: { name: string; note: string | null }[];
};

export type BoardMeetingDetail = BoardMeetingSummary & {
  /** Absent d'un serveur pas à jour. */
  attendance?: BoardAttendance;
  notes: string | null;
  canAddItems: boolean;
  items: BoardAgendaItem[];
};

export type BoardOption = { value: string; label: string };

export type BoardItemInput = { pole: string; type: BoardItemType; text: string };

// ============================================================
//  Emprunt du minibus du club (Staff › Comité directeur › Emprunt minibus)
// ============================================================

export type MinibusStatus = 'pending' | 'approved' | 'refused' | 'cancelled';
/** Étape d'un emprunt validé : charte à accepter → état des lieux de départ → de retour → terminé. */
export type MinibusStep = 'charter' | 'departure' | 'return' | 'done';
export type MinibusCheckType = 'departure' | 'return';

/** Demande d'emprunt (calendrier et listes). Dates AAAA-MM-JJ, bornes comprises. */
export type MinibusBooking = {
  id: number;
  startDate: string;
  endDate: string;
  reason: string;
  withTrailer: boolean;
  status: MinibusStatus;
  statusLabel: string;
  requesterName: string;
  isMine: boolean;
  /** Étape en cours d'un emprunt validé ; null si la demande n'est pas validée. */
  step: MinibusStep | null;
  /** Un état des lieux signale un problème. */
  hasProblem: boolean;
  /** Message du gestionnaire (visible de l'emprunteur et du gestionnaire seulement). */
  decisionNote: string | null;
};

export type MinibusList = {
  data: MinibusBooking[];
  /** Gestionnaire du minibus : peut valider / refuser les demandes. */
  canManage: boolean;
  /** Demandes en attente (gestionnaire seulement, null sinon). */
  pendingCount: number | null;
};

/** URL authentifiée : le jeton est ajouté en `?bearer=` (voir withBearer). */
export type MinibusPhoto = { id: number; url: string };

/** État des lieux de départ ou de retour. */
export type MinibusCheck = {
  type: MinibusCheckType;
  typeLabel: string;
  submittedAt: string;
  submittedByName: string;
  comment: string | null;
  hasProblem: boolean;
  problemDescription: string | null;
  mileage: number | null;
  /** Au retour : plein refait / minibus nettoyé et vidé. */
  refueled: boolean;
  cleaned: boolean;
  photos: MinibusPhoto[];
};

export type MinibusBookingDetail = MinibusBooking & {
  createdAt: string;
  decidedByName: string | null;
  decidedAt: string | null;
  charterAcceptedAt: string | null;
  /** Charte d'utilisation (HTML), présentée à l'emprunteur dès que la demande est validée. */
  charter: { title: string; content: string } | null;
  checks: { departure: MinibusCheck | null; return: MinibusCheck | null };
  /** Autres demandes (en attente ou validées) sur les mêmes jours : pour le gestionnaire. */
  conflicts: MinibusBooking[];
  can: {
    decide: boolean;
    cancel: boolean;
    acceptCharter: boolean;
    departureCheck: boolean;
    returnCheck: boolean;
    deletePhotos: boolean;
  };
};

export type MinibusRequestInput = { startDate: string; endDate: string; reason: string; withTrailer: boolean };

/** Saisie d'un état des lieux (les photos sont envoyées à part). */
export type MinibusCheckInput = {
  comment: string;
  mileage: string;
  hasProblem: boolean;
  problemDescription: string;
  refueled: boolean;
  cleaned: boolean;
};
