import type {
  BallotItem,
  CivicAsset,
  Heir,
  Portfolio,
  RegisteredCountry,
  RuntimeEnv,
  UserProfileData,
  VerifiedUser,
} from '../types/civic';
import { DAY_MS } from '../data/seedData';

export const MAINNET_HOSTS = [
  'apppiciviclegacy0989.pinet.com',
  'piciviclegacy0989.pinet.com',
  'dusengimana.github.io',
  'dusengimana-github-io.onrender.com',
  'apppiciviclegacy0618.pinet.com',
];

export const TESTNET_HOSTS = [
  'sandbox.minepi.com',
  'incomparable-cucurucho-fcbcb1.netlify.app',
];
export const MAX_CAP_SHARE = 0.25;
export const DAYS_PER_YEAR = 365;

export function r7(n: number): number {
  return Math.round(n * 1e7) / 1e7;
}

export function fmtPi(n: number): string {
  return String(r7(Number(n)));
}

export function fmtY(n: number, decimals = 5): string {
  return Number(n || 0).toFixed(decimals);
}

export function todayStr(now = new Date()): string {
  return (
    now.getFullYear() +
    '-' +
    String(now.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(now.getDate()).padStart(2, '0')
  );
}

export function dayDiff(a: string, b: string): number {
  const pa = String(a).split('-').map(Number);
  const pb = String(b).split('-').map(Number);
  return Math.round(
    (Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000
  );
}

export function isPiBrowserUA(ua = ''): boolean {
  return /PiBrowser/i.test(ua);
}

export function detectEnvironment(
  hostname: string,
  _pathname: string,
  userAgent: string,
  search = ''
): RuntimeEnv {
  const host = (hostname || '').toLowerCase();
  const params = new URLSearchParams(search || '');
  const netParam = (params.get('network') || params.get('env') || '').toLowerCase();
  const sandboxParam = (params.get('sandbox') || '').toLowerCase();

  if (netParam === 'testnet' || sandboxParam === 'true' || sandboxParam === '1') {
    return 'TESTNET';
  }
  if (netParam === 'demo') return 'DEMO';
  if (netParam === 'mainnet') return 'MAINNET';

  const isTestnetHost =
    TESTNET_HOSTS.includes(host) ||
    /\.testnet\.pinet\.com$/.test(host) ||
    /^testnet\./.test(host);

  if (isTestnetHost) return 'TESTNET';

  const isMainnetOrigin = MAINNET_HOSTS.includes(host) || /\.pinet\.com$/.test(host);
  if (isMainnetOrigin || isPiBrowserUA(userAgent)) return 'MAINNET';

  return 'DEMO';
}

export function freshPortfolio(kind: 'DEMO' | 'MAINNET' | 'TESTNET' | 'GUEST'): Portfolio {
  if (kind === 'DEMO') {
    return {
      withdrawableYield: 0.45,
      adBonuses: 0,
      lockedAdBonuses: {},
      demoWallet: 500,
      positions: [
        {
          assetId: 'a3',
          refCode: 'PCL-RW-A301',
          title: 'Kigali Innovation District Fiber Ring (Operational)',
          staked: 15.0,
          earned: 0.45,
          pending: 0,
          lastAccrual: todayStr(),
          effectiveDate: todayStr(),
          sample: true,
          demo: true,
        },
      ],
      txs: [],
    };
  }
  return {
    withdrawableYield: 0,
    adBonuses: 0,
    lockedAdBonuses: {},
    demoWallet: 0,
    positions: [],
    txs: [],
  };
}

export function getOwnerKey(user: VerifiedUser | null): string | null {
  if (!user) return null;
  return user.demo ? `demo:${user.username}` : `pi:${user.uid}`;
}

export function userStakedOnAsset(portfolio: Portfolio, assetId: string): number {
  return r7(
    portfolio.positions
      .filter((p) => p.assetId === assetId && !p.sample)
      .reduce((sum, p) => sum + p.staked, 0)
  );
}

export interface AssetAllowanceInfo {
  remaining: number;
  mine: number;
  capLeft: number;
  maxAllowed: number;
  minAllowed: number;
  isFull: boolean;
  reason: string | null;
}

export function assetInfo(asset: CivicAsset, portfolio: Portfolio): AssetAllowanceInfo {
  const remaining = r7(Math.max(0, asset.target - asset.raised));
  const mine = userStakedOnAsset(portfolio, asset.id);
  const capLeft = r7(Math.max(0, asset.maxCap - mine));
  const maxAllowed = r7(Math.min(capLeft, remaining));
  const minAllowed = r7(Math.min(asset.minStake, maxAllowed));
  const isFull = asset.status === 'OPERATIONAL' || asset.raised >= asset.target - 1e-9;

  let reason: string | null = null;
  if (isFull) reason = 'Funding complete (100%) — contributions are locked.';
  else if (capLeft <= 1e-9) reason = 'You have reached your per-citizen equity cap for this project.';
  else if (maxAllowed <= 1e-9) reason = 'No funding capacity remains for this project.';

  return { remaining, mine, capLeft, maxAllowed, minAllowed, isFull, reason };
}

export interface StakeValidationResult {
  ok: boolean;
  amount?: number;
  error?: string;
  info: AssetAllowanceInfo;
}

export function validateStakeAmount(
  asset: CivicAsset,
  portfolio: Portfolio,
  raw: string | number,
  env: RuntimeEnv
): StakeValidationResult {
  const info = assetInfo(asset, portfolio);
  if (info.reason) return { ok: false, error: info.reason, info };

  const s = String(raw ?? '').trim();
  if (!/^\d+(\.\d{1,7})?$/.test(s)) {
    return { ok: false, error: 'Enter a valid amount (up to 7 decimals).', info };
  }
  const amount = r7(Number(s));
  if (amount < info.minAllowed - 1e-9) {
    return { ok: false, error: `Minimum investment is ${fmtPi(info.minAllowed)} Pi.`, info };
  }
  if (amount > info.maxAllowed + 1e-9) {
    const why = info.capLeft <= info.remaining ? 'your equity cap' : 'the remaining funding target';
    return {
      ok: false,
      error: `Maximum you can invest now is ${fmtPi(info.maxAllowed)} Pi (limited by ${why}).`,
      info,
    };
  }
  if (env === 'DEMO' && amount > Number(portfolio.demoWallet || 0) + 1e-9) {
    return {
      ok: false,
      error: `Not enough demo wallet balance (${fmtPi(portfolio.demoWallet || 0)} Pi).`,
      info,
    };
  }
  return { ok: true, amount, info };
}

export function releaseEscrowedAdBonus(
  portfolio: Portfolio,
  assetId: string,
  assetTitle: string,
  env: RuntimeEnv,
  timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
): number {
  const escrowed = portfolio.lockedAdBonuses?.[assetId] || 0;
  if (escrowed <= 0) return 0;
  if (portfolio.lockedAdBonuses) {
    delete portfolio.lockedAdBonuses[assetId];
  }
  if (env === 'DEMO') {
    portfolio.withdrawableYield = r7(portfolio.withdrawableYield + escrowed);
    portfolio.txs.unshift({
      id: `tx_adrel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      time: timeStr,
      env: 'DEMO',
      act: `Ad Escrow Unlocked (100% Funded): ${assetTitle}`,
      amt: `+${escrowed.toFixed(3)} Pi`,
      st: 'Released to Available Balance (Demo)',
    });
  } else {
    portfolio.txs.unshift({
      id: `tx_adrel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      time: timeStr,
      env: env === 'TESTNET' ? 'TESTNET' : 'MAINNET',
      act: `Ad Escrow Matured (100% Funded): ${assetTitle}`,
      amt: `~${escrowed.toFixed(3)} Pi`,
      st:
        env === 'TESTNET'
          ? 'Eligible for Testnet A2U payout release'
          : 'Eligible for A2U payout release',
    });
  }
  return escrowed;
}

export function applyStakeToPortfolioAndAsset(
  asset: CivicAsset,
  portfolio: Portfolio,
  allPortfolios: Record<string, Portfolio>,
  amount: number,
  envOrDemo: boolean | RuntimeEnv,
  today = todayStr()
): boolean {
  const env: RuntimeEnv =
    typeof envOrDemo === 'boolean' ? (envOrDemo ? 'DEMO' : 'MAINNET') : envOrDemo;
  const isDemo = env === 'DEMO';

  asset.raised = r7(asset.raised + amount);
  const existingPos = portfolio.positions.find((p) => p.assetId === asset.id && !p.sample);
  if (existingPos) {
    existingPos.staked = r7(existingPos.staked + amount);
  } else {
    portfolio.positions.unshift({
      assetId: asset.id,
      refCode: `PCL-${asset.country.slice(0, 2).toUpperCase()}-${asset.id.toUpperCase()}`,
      title: asset.title,
      staked: amount,
      earned: 0,
      pending: 0,
      lastAccrual: null,
      effectiveDate: today,
      demo: isDemo,
    });
    asset.investors = (asset.investors || 0) + 1;
  }

  if (asset.raised >= asset.target - 1e-9) {
    asset.raised = asset.target;
    asset.status = 'OPERATIONAL';
    Object.values(allPortfolios).forEach((pStore) => {
      pStore.positions.forEach((p) => {
        if (p.assetId === asset.id && !p.lastAccrual) p.lastAccrual = today;
      });
      if (pStore !== portfolio) {
        releaseEscrowedAdBonus(pStore, asset.id, asset.title, env);
      }
    });
    portfolio.positions.forEach((p) => {
      if (p.assetId === asset.id && !p.lastAccrual) p.lastAccrual = today;
    });
    releaseEscrowedAdBonus(portfolio, asset.id, asset.title, env);
    return true;
  }
  return false;
}

export function posDaily(staked: number, apyPct: number): number {
  return (staked * apyPct) / 100 / DAYS_PER_YEAR;
}

export function posMonthly(staked: number, apyPct: number): number {
  return (staked * apyPct) / 100 / 12;
}

export function posYearly(staked: number, apyPct: number): number {
  return (staked * apyPct) / 100;
}

export function accruePortfolioYields(
  portfolio: Portfolio,
  assets: CivicAsset[],
  today = todayStr()
): void {
  portfolio.positions.forEach((p) => {
    const a = assets.find((x) => x.id === p.assetId);
    if (!a || a.status !== 'OPERATIONAL') return;
    if (!p.lastAccrual) {
      p.lastAccrual = today;
      return;
    }
    const days = Math.min(dayDiff(p.lastAccrual, today), DAYS_PER_YEAR);
    if (days > 0) {
      p.pending = r7((p.pending || 0) + posDaily(p.staked, a.apyPct) * days);
      p.lastAccrual = today;
    }
  });
}

export interface PortfolioTotals {
  principal: number;
  daily: number;
  monthly: number;
  yearly: number;
  pending: number;
  escrowedAd: number;
  operational: number;
  funding: number;
}

export function computePortfolioTotals(
  portfolio: Portfolio,
  assets: CivicAsset[]
): PortfolioTotals {
  const escrowedAd = r7(
    Object.values(portfolio.lockedAdBonuses || {}).reduce((sum, v) => sum + Number(v || 0), 0)
  );
  const t: PortfolioTotals = {
    principal: 0,
    daily: 0,
    monthly: 0,
    yearly: 0,
    pending: 0,
    escrowedAd,
    operational: 0,
    funding: 0,
  };
  portfolio.positions.forEach((p) => {
    const a = assets.find((x) => x.id === p.assetId);
    t.principal = r7(t.principal + p.staked);
    t.pending = r7(t.pending + (p.pending || 0));
    if (a && a.status === 'OPERATIONAL') {
      t.operational += 1;
      t.daily += posDaily(p.staked, a.apyPct);
      t.monthly += posMonthly(p.staked, a.apyPct);
      t.yearly += posYearly(p.staked, a.apyPct);
    } else {
      t.funding += 1;
    }
  });
  return t;
}

export function itemMatchesCountry(
  item: { country: string; sharedCorridor?: string[] },
  selectedCountry: string
): boolean {
  if (!selectedCountry || selectedCountry === 'ALL') return true;
  if (item.country === selectedCountry) return true;
  return Boolean(
    item.sharedCorridor &&
      item.sharedCorridor.some((c) => c.toLowerCase() === selectedCountry.toLowerCase())
  );
}

export function settleBallotItem(
  ballot: BallotItem,
  assets: CivicAsset[],
  force: boolean,
  now = Date.now()
): 'CITIZEN_APPROVED' | 'RETURNED_STATE' | null {
  if (ballot.status !== 'VOTING') return null;
  if (!force && now < Number(ballot.closesAt || 0)) return null;
  if (ballot.citizenVotes > ballot.stateVotes) {
    ballot.status = 'CITIZEN_APPROVED';
    if (!assets.some((a) => a.ballotId === ballot.id)) {
      assets.unshift({
        id: `a_${ballot.id}`,
        ballotId: ballot.id,
        country: ballot.country,
        sharedCorridor: ballot.sharedCorridor,
        treasuryWallet: ballot.treasuryWallet,
        sector: ballot.sector,
        title: ballot.title,
        supervisingAgency: ballot.supervisingAgency,
        description: ballot.description,
        docReference: ballot.docReference,
        revenueModel: ballot.revenueModel,
        jobRoles: ballot.jobRoles,
        apyPct: ballot.apyPct,
        minStake: ballot.minStake,
        maxCap: ballot.maxCap,
        raised: 0,
        target: ballot.targetPi,
        status: 'FUNDING',
        investors: 0,
        ad: {
          title: (ballot.ad && ballot.ad.title) || ballot.title,
          text: (ballot.ad && ballot.ad.text) || '',
          pool: (ballot.ad && ballot.ad.pool) || 0,
          users: 0,
        },
      });
    }
    return 'CITIZEN_APPROVED';
  }
  ballot.status = 'RETURNED_STATE';
  return 'RETURNED_STATE';
}

export interface RegistrationInput {
  country: string;
  ministry: string;
  treasuryWallet?: string;
  sector?: string;
  description?: string;
  docReference?: string;
  revenueModel?: string;
  jobRoles?: string;
  sharedCorridor?: string;
  title: string;
  adTitle: string;
  adText: string;
  target: number;
  minStake: number;
  maxCap: number;
  apy: number;
  pool: number;
  voteDays: number;
}

export function validateRegistrationInput(input: RegistrationInput): string | null {
  if (!input.country || !input.ministry || !input.title) {
    return 'Country KYB session and Project Title are required.';
  }
  if (!input.description || input.description.trim().length < 10) {
    return 'Please provide an official project explanation (at least 10 characters) for citizens to review.';
  }
  if (input.treasuryWallet && input.treasuryWallet.trim().length < 16) {
    return 'Government Treasury Pi Wallet address appears too short.';
  }
  if (!input.adTitle) {
    return 'Please enter the Daily Broadcast Ad headline — every project is registered together with its ad.';
  }
  if (
    input.country.length > 80 ||
    input.ministry.length > 120 ||
    input.title.length > 120 ||
    input.description.length > 600 ||
    (input.docReference && input.docReference.length > 200) ||
    input.adTitle.length > 80 ||
    input.adText.length > 200
  ) {
    return 'One of the fields is too long.';
  }
  if (!isFinite(input.target) || input.target < 10) {
    return 'Target capital must be at least 10 Pi.';
  }
  if (!isFinite(input.minStake) || input.minStake <= 0 || input.minStake > input.target) {
    return 'Minimum investment must be greater than 0 and not above the target.';
  }
  if (!isFinite(input.maxCap) || input.maxCap < input.minStake) {
    return 'Maximum equity cap must be at least the minimum investment.';
  }
  if (input.maxCap > input.target * MAX_CAP_SHARE + 1e-9) {
    return `Anti-monopoly rule: the maximum cap per citizen cannot exceed 25% of the target (${fmtPi(
      input.target * MAX_CAP_SHARE
    )} Pi).`;
  }
  if (!isFinite(input.apy) || input.apy < 0 || input.apy > 30) {
    return 'Projected yield must be between 0% and 30%.';
  }
  if (!isFinite(input.pool) || input.pool < 0 || input.pool > 1000) {
    return 'Sponsor daily pool must be between 0 and 1000 Pi.';
  }
  if (
    !isFinite(input.voteDays) ||
    input.voteDays < 1 ||
    input.voteDays > 30 ||
    Math.floor(input.voteDays) !== input.voteDays
  ) {
    return 'The public voting period must be a whole number of days between 1 and 30.';
  }
  return null;
}

export function getHeirTotal(heirs: Heir[]): number {
  return r7(heirs.reduce((sum, h) => sum + h.share, 0));
}

export function validateNewHeir(
  name: string,
  qual: string,
  share: number,
  existingHeirs: Heir[]
): string | null {
  if (!name.trim() || !qual.trim()) {
    return 'Enter beneficiary name and skills/qualification.';
  }
  if (name.trim().length > 80 || qual.trim().length > 120) {
    return 'Name or qualification is too long.';
  }
  if (!isFinite(share) || share <= 0 || share > 100) {
    return 'Inheritance share must be between 0 and 100%.';
  }
  const total = getHeirTotal(existingHeirs);
  if (r7(total + share) > 100) {
    return `Total inheritance cannot exceed 100%. Already allocated ${total}% — you can add at most ${r7(
      100 - total
    )}%.`;
  }
  return null;
}

export function calculateAdShareReward(pool: number, activeUsers: number): number {
  return +(pool / Math.max(1, activeUsers)).toFixed(3);
}

const ISO_TO_COUNTRY: Record<string, string> = {
  RW: 'Rwanda',
  TZ: 'Tanzania',
  KE: 'Kenya',
  US: 'United States',
  UG: 'Uganda',
  GH: 'Ghana',
};
const TLD_TO_COUNTRY: Record<string, string> = {
  rw: 'Rwanda',
  tz: 'Tanzania',
  ke: 'Kenya',
  us: 'United States',
  ug: 'Uganda',
  gh: 'Ghana',
};
const TZ_TO_COUNTRY: Record<string, string> = {
  'Africa/Kigali': 'Rwanda',
  'Africa/Dar_es_Salaam': 'Tanzania',
  'Africa/Nairobi': 'Kenya',
  'America/New_York': 'United States',
  'America/Chicago': 'United States',
  'Africa/Kampala': 'Uganda',
  'Africa/Accra': 'Ghana',
};

export function matchRegisteredCountry(
  name: string | null | undefined,
  countries: RegisteredCountry[]
): string | null {
  if (!name) return null;
  const n = String(name).trim().toLowerCase();
  const c = countries.find((x) => x.country.toLowerCase() === n);
  return c ? c.country : null;
}

export function countryFromEmail(email?: string): string | null {
  if (!email || !email.includes('@')) return null;
  const tld = email.split('@')[1].split('.').pop()?.toLowerCase() || '';
  return TLD_TO_COUNTRY[tld] || null;
}

export function resolveUserCountry(
  user: VerifiedUser | null,
  countries: RegisteredCountry[],
  timeZone?: string,
  language?: string
): string {
  let found: string | null = null;
  if (user) {
    found =
      matchRegisteredCountry(user.kycCountry, countries) ||
      matchRegisteredCountry(user.country, countries) ||
      matchRegisteredCountry(
        ISO_TO_COUNTRY[String(user.countryCode || '').toUpperCase()],
        countries
      ) ||
      matchRegisteredCountry(countryFromEmail(user.email), countries) ||
      matchRegisteredCountry(
        /^duseismael/i.test(String(user.username || '')) ? 'Rwanda' : null,
        countries
      );
  }
  if (!found && timeZone) {
    found = matchRegisteredCountry(TZ_TO_COUNTRY[timeZone], countries);
  }
  if (!found && language) {
    const region = (language.split('-')[1] || '').toUpperCase();
    found = matchRegisteredCountry(ISO_TO_COUNTRY[region], countries);
  }
  return found || (countries[0] ? countries[0].country : 'Rwanda');
}

export function formatCloseTime(ts: number, now = Date.now()): string {
  const t = Number(ts || 0);
  const left = t - now;
  const when = new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  if (left <= 0) return `${when} (ending now)`;
  const d = Math.floor(left / DAY_MS);
  const h = Math.floor((left % DAY_MS) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const rem = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return `${when} (${rem} left)`;
}

export function createEmptyUserProfile(): UserProfileData {
  return { votes: {}, heirs: [], checkins: {} };
}
