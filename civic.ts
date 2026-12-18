export type RuntimeEnv = 'MAINNET' | 'TESTNET' | 'DEMO';

export type BallotStatus = 'VOTING' | 'CITIZEN_APPROVED' | 'RETURNED_STATE';

export type AssetStatus = 'FUNDING' | 'OPERATIONAL';

export type VoteChoice = 'CITIZEN' | 'STATE';

export type TabId = 't1' | 't2' | 't3' | 't4' | 't5' | 't6' | 't7';

export interface BroadcastAd {
  title: string;
  text: string;
  pool: number;
  users?: number;
}

export interface RegisteredCountry {
  country: string;
  jurisdictionType?: 'Sovereign Nation' | 'Autonomous / Legal Territory';
  ministry: string;
  treasuryWallet: string;
  kybId?: string;
  kybVerified?: boolean;
  status: string;
  announcedCount: number;
  projects: string[];
}

export interface AuthenticatedCountrySession {
  country: string;
  jurisdictionType: 'Sovereign Nation' | 'Autonomous / Legal Territory';
  ministry: string;
  treasuryWallet: string;
  kybId: string;
  verifiedBy: 'Pi Network Core Team KYB';
  uid?: string;
  demo?: boolean;
}

export interface BallotItem {
  id: string;
  country: string;
  sharedCorridor?: string[];
  treasuryWallet?: string;
  sector: string;
  title: string;
  supervisingAgency?: string;
  description?: string;
  docReference?: string;
  revenueModel?: string;
  jobRoles?: string;
  budget: string;
  targetPi: number;
  minStake: number;
  maxCap: number;
  apyPct: number;
  status: BallotStatus;
  citizenVotes: number;
  stateVotes: number;
  closesAt: number;
  ad: BroadcastAd | null;
}

export interface CivicAsset {
  id: string;
  ballotId?: string;
  country: string;
  sharedCorridor?: string[];
  treasuryWallet?: string;
  sector: string;
  title: string;
  supervisingAgency?: string;
  description?: string;
  docReference?: string;
  revenueModel?: string;
  jobRoles?: string;
  apyPct: number;
  minStake: number;
  maxCap: number;
  raised: number;
  target: number;
  status: AssetStatus;
  investors: number;
  ad: BroadcastAd;
}

export interface ShortlistRecord {
  heirId?: string;
  owner?: string;
  name: string;
  country: string;
  project: string;
  skill: string;
  role: string;
  tier?: 'Engineer / Lead' | 'Technician / Supervisor' | 'Mason (Umuyede)' | 'Daily Labor (Nyakabyizi)';
  salaryPi?: string;
  status: string;
  accepted?: boolean;
}

export interface Position {
  assetId: string;
  refCode?: string;
  title: string;
  staked: number;
  earned: number;
  pending: number;
  lastAccrual: string | null;
  effectiveDate?: string;
  sample?: boolean;
  demo?: boolean;
}

export interface LedgerTx {
  id: string;
  time: string;
  env: RuntimeEnv;
  act: string;
  amt: string;
  st: string;
}

export interface Portfolio {
  withdrawableYield: number;
  adBonuses: number;
  lockedAdBonuses?: Record<string, number>;
  demoWallet: number;
  positions: Position[];
  txs: LedgerTx[];
}

export interface Heir {
  id: string;
  name: string;
  rel: 'Spouse' | 'Daughter' | 'Son' | 'Friend / Legacy Gift' | 'Next of Kin';
  qual: string;
  digitalId?: string;
  walletAddress?: string;
  proofDoc?: string;
  transferActive?: boolean;
  share: number;
}

export interface UserProfileData {
  votes: Record<string, VoteChoice>;
  heirs: Heir[];
  checkins: Record<string, string>;
}

export interface VerifiedUser {
  uid: string;
  username: string;
  email?: string;
  country?: string | null;
  countryCode?: string;
  kycCountry?: string;
  kybCountry?: string;
  demo?: boolean;
  serverVerified?: boolean;
}

export interface ProjectDoc {
  id?: string;
  title: string;
  category: string;
  subtitle?: string;
  summary: string;
  author: string;
  date: string;
  text: string;
}

declare global {
  interface Window {
    PICIVIC_DOCS?: ProjectDoc[];
  }
}

export interface PersistedState {
  ballots: BallotItem[];
  assets: CivicAsset[];
  registeredCountries: RegisteredCountry[];
  shortlistRecords: ShortlistRecord[];
  portfolioStore: Record<string, Portfolio>;
  userData: Record<string, UserProfileData>;
  credited: string[];
}
