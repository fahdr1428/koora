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
  | "wheelchair";

export type Court = {
  id: string;
  name: string;
  sport: SportId;
  /** e.g. "5-a-side", "Full court", "Turf net" */
  format: string;
  surface: string;
  indoor: boolean;
  capacity: number;
  /** Whole currency units, per hour */
  pricePerHour: number;
};

export type OpenHours = {
  /** Minutes from midnight */
  open: number;
  /** Minutes from midnight */
  close: number;
};

export type Venue = {
  id: string;
  slug: string;
  name: string;
  city: string;
  area: string;
  address: string;
  currency: "GBP" | "AED" | "QAR";
  /** Purely decorative gradient pair used instead of stock photography */
  hue: [string, string];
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
  /** Minutes walk from nearest transit, used for the "getting there" line */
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
  /** "Tuesday Night Lights" etc. */
  title: string;
};

export type SplitMode = "full" | "even" | "custom" | "deposit";

export type Participant = {
  id: string;
  name: string;
  /** Whole currency units owed */
  amount: number;
  status: "paid" | "pending";
  /** Organiser always pays at checkout */
  organiser?: boolean;
};

export type Booking = {
  id: string;
  reference: string;
  kind: "venue" | "dropin";
  venueId: string;
  courtId: string;
  date: string;
  start: number;
  end: number;
  total: number;
  currency: Venue["currency"];
  createdAt: string;
  splitMode: SplitMode;
  participants: Participant[];
  /** Drop-in games carry the game id so we can show the roster */
  gameId?: string;
  status: "confirmed" | "cancelled";
};
