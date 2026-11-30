export type LatLng = [number, number]; // [lng, lat], GeoJSON order

export type Person = {
  id: string;
  name: string;
  pfpUrl: string;
  isFriend: boolean;
  trusted?: boolean;
};

export type Moment = {
  id: string;
  threadId: string;
  lat: number;
  lng: number;
  at: string;
  placeName?: string;
  photoUrl?: string;
  audioUrl?: string;
  audioLang?: string;
  transcript?: string;
  story?: string;
  /** Your own captures only. */
  kind?: "photo" | "voice";
  audioMime?: string;
};

export type Visibility = "private" | "intimate" | "public";

export type Thread = {
  id: string;
  ownerId: string;
  title: string;
  neighborhood: string;
  startedAt: string;
  path: LatLng[];
  momentIds: string[];
  visibility: Visibility;
  sharedWith?: string[];
  madeForNote?: string;
};

export type TrailKind = "friend" | "creator" | "paid";

/** Stored form: references the creator by id. */
export type TrailRecord = Thread & {
  kind: TrailKind;
  hook: string;
  durationMin: number;
  audioLanguage: string;
  journeysCreated: number;
  priceInr?: number;
  creatorId: string;
};

/** API form: creator joined in. */
export type Trail = Omit<TrailRecord, "creatorId"> & { creator: Person };

export type Trace = { id: string; path: LatLng[]; sampleMomentId?: string };

export type MomentOutcome = "heard" | "skipped" | "seen";

/** A walk you did, or a free capture session. Becomes "your thread". */
export type Journey = {
  id: string;
  trailId?: string;
  startedAt: string;
  endedAt?: string;
  distanceM: number;
  path: LatLng[];
  outcomes: Record<string, MomentOutcome>; // trail momentId -> outcome
  captureIds: string[]; // your own moments
};

export type DB = {
  version: number;
  meId: string;
  people: Person[];
  trails: TrailRecord[];
  moments: Moment[];
  traces: Trace[];
  journeys: Journey[];
  /** Demo fallback: when true, home shows the seeded past thread until you make one. */
  demoPastThread: boolean;
  pastThread?: Journey;
};
