export type SportId =
  | "football"
  | "basketball"
  | "cricket"
  | "padel"
  | "tennis"
  | "badminton"
  | "volleyball";

export type Sport = {
  id: SportId;
  name: string;
  /** Short label used on dense chips */
  short: string;
  /** Typical booking block in minutes */
  defaultDuration: number;
};

export type Amenity =
  | "parking"
  | "changing"
  | "showers"
  | "floodlights"
  | "cafe"
  | "equipment"
  | "spectator"
  | "wheelchair"
  | "ac"
  | "prayer"
  | "shaded";

/** Emirates we operate in. */
export type Emirate =
  | "Dubai"
  | "Abu Dhabi"
  | "Sharjah"
  | "Ajman"
  | "Ras Al Khaimah";

export type Court = {
  id: string;
  name: string;
  sport: SportId;
  /** e.g. "5-a-side", "Full court", "Turf net" */
  format: string;
  surface: string;
  indoor: boolean;
  /** Climate-controlled — the thing that matters most here in summer */
  airConditioned?: boolean;
  capacity: number;
  /** Whole AED, per hour */
  pricePerHour: number;
};

export type OpenHours = {
  /** Minutes from midnight */
  open: number;
  /** Minutes from midnight */
  close: number;
};

/**
 * Venue photography is drawn procedurally (see components/venue-scene.tsx) so the
 * app ships no external image hosts and no licensed third-party photos.
 */
export type SceneId =
  | "turf-night"
  | "turf-day"
  | "indoor-pitch"
  | "court-indoor"
  | "court-rooftop"
  | "padel-glass"
  | "cricket-net"
  | "beach"
  | "aerial";

export type VenueImage = {
  scene: SceneId;
  /** Real alternative text — these are illustrations of the space, not decoration */
  alt: string;
};

export type Venue = {
  id: string;
  slug: string;
  name: string;
  city: Emirate;
  area: string;
  address: string;
  /** Decorative gradient pair, also seeds the scene palette */
  hue: [string, string];
  images: VenueImage[];
  rating: number;
  reviews: number;
  sports: SportId[];
  amenities: Amenity[];
  courts: Court[];
  hours: OpenHours;
  /** Partner venues have live inventory + instant confirmation */
  partner: boolean;
  /** Featured = paid placement (monetisation surface) */
  featured: boolean;
  blurb: string;
  /** How you actually get there — metro, or parking */
  transit: string;
};

export type Slot = {
  id: string;
  venueId: string;
  courtId: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  /** Minutes from midnight */
  start: number;
  end: number;
  price: number;
  status: "open" | "held" | "booked";
  /** Peak slots cost more and go first */
  peak: boolean;
};

export type SkillLevel = "all" | "casual" | "intermediate" | "competitive";

export type DropInGame = {
  id: string;
  sport: SportId;
  venueId: string;
  courtId: string;
  date: string;
  start: number;
  end: number;
  /** Price per player */
  pricePerPlayer: number;
  capacity: number;
  joined: number;
  level: SkillLevel;
  host: string;
  title: string;
};

/* ── Accounts ─────────────────────────────────────────────────────────────── */

export type SavedCard = {
  id: string;
  brand: "visa" | "mastercard" | "amex";
  /** Only ever the last four — full numbers are never stored or transmitted */
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  /** Home emirate, used to pre-filter search */
  city?: Emirate;
  createdAt: string;
  cards: SavedCard[];
};

/* ── Payments ─────────────────────────────────────────────────────────────── */

/** How the total is divided between people. */
export type SplitMode = "full" | "even" | "custom";

/** How the organiser's own share is scheduled. */
export type PaymentPlan = "now" | "deposit" | "instalments";

export type Participant = {
  id: string;
  name: string;
  /** Whole AED owed */
  amount: number;
  status: "paid" | "pending";
  /** Organiser always pays first */
  organiser?: boolean;
};

export type Instalment = {
  id: string;
  /** ISO date the charge is scheduled for */
  dueDate: string;
  amount: number;
  status: "paid" | "scheduled";
};

export type PaymentStatus =
  | "requires_payment"
  | "authorizing"
  | "authorized"
  | "captured"
  | "failed"
  | "refunded";

export type PaymentIntent = {
  id: string;
  /** Whole AED being taken now */
  amount: number;
  currency: "AED";
  status: PaymentStatus;
  cardLast4: string;
  createdAt: string;
  /** Present once the provider settles */
  capturedAt?: string;
  failureReason?: string;
};

/* ── Venue booking push ───────────────────────────────────────────────────── */

export type VenueSyncStatus = "queued" | "sent" | "confirmed" | "failed";

export type VenueSync = {
  status: VenueSyncStatus;
  /** The reference issued by the venue's own booking system */
  venueReference?: string;
  /** Human-readable channel used to reach the venue */
  channel: "api" | "email";
  attempts: number;
  updatedAt: string;
  error?: string;
};

export type Booking = {
  id: string;
  reference: string;
  userId: string;
  kind: "venue" | "dropin";
  venueId: string;
  courtId: string;
  date: string;
  start: number;
  end: number;
  total: number;
  currency: "AED";
  createdAt: string;
  splitMode: SplitMode;
  plan: PaymentPlan;
  participants: Participant[];
  instalments: Instalment[];
  payment: PaymentIntent;
  sync: VenueSync;
  /** Drop-in games carry the game id so we can show the roster */
  gameId?: string;
  status: "confirmed" | "cancelled";
};
