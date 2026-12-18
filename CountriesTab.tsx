import React, { useState } from 'react';
import { Building2, FileText, Lock, LogOut, ShieldCheck, Wallet } from 'lucide-react';
import type {
  AuthenticatedCountrySession,
  BallotItem,
  CivicAsset,
  RegisteredCountry,
  RuntimeEnv,
  VerifiedUser,
} from '../types/civic';
import type { RegistrationInput } from '../utils/civicLogic';
import { itemMatchesCountry, validateRegistrationInput } from '../utils/civicLogic';

interface CountriesTabProps {
  runtimeEnv: RuntimeEnv;
  countrySession: AuthenticatedCountrySession | null;
  verifiedUser: VerifiedUser | null;
  countries: RegisteredCountry[];
  ballots: BallotItem[];
  assets: CivicAsset[];
  onLoginCountryMainnet: () => void;
  onLoginCountrySandbox: (countryName: string) => void;
  onLogoutCountry: () => void;
  onRegisterProject: (input: RegistrationInput) => void;
  onSwitchToPioneer: () => void;
  onSwitchRuntimeEnv: (env: RuntimeEnv) => void;
  onNotify: (msg: string, type: 'info' | 'ok' | 'err') => void;
}

export const CountriesTab: React.FC<CountriesTabProps> = ({
  runtimeEnv,
  countrySession,
  verifiedUser,
  countries,
  ballots,
  assets,
  onLoginCountryMainnet,
  onLoginCountrySandbox,
  onLogoutCountry,
  onRegisterProject,
  onSwitchToPioneer,
  onSwitchRuntimeEnv,
  onNotify,
}) => {
  const [selectedSandboxCountry, setSelectedSandboxCountry] = useState(
    countries[0]?.country || 'Rwanda'
  );
  const [sector, setSector] = useState('Energy');
  const [sharedCorridor, setSharedCorridor] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [docReference, setDocReference] = useState('');
  const [revenueModel, setRevenueModel] = useState('');
  const [jobRoles, setJobRoles] = useState('');
  const [target, setTarget] = useState('400');
  const [minStake, setMinStake] = useState('5');
  const [maxCap, setMaxCap] = useState('40');
  const [apy, setApy] = useState('10');
  const [pool, setPool] = useState('5');
  const [voteDays, setVoteDays] = useState('3');
  const [adTitle, setAdTitle] = useState('');
  const [adText, setAdText] = useState('');

  if (!countrySession) {
    return (
      <div className="panel-enter flex flex-col gap-5">
        <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Country &amp; Sovereign Territory KYB Portal · Pi Network Core Team Verified
          </div>
          <h2 className="mt-1.5 font-display text-xl font-extrabold text-white">
            Country Login (Pi Network Core Team KYB / KYC)
          </h2>
          <p className="mt-2 text-sm text-violet-100/85">
            Sovereign nations and legally recognized autonomous territories obtain{' '}
            <strong className="text-white">KYB / KYC verification and Treasury Pi Wallet credentials directly from Pi Network Core Team</strong>
            —PiCivic Legacy does not self-verify countries. Once verified in the Pi Ecosystem, a
            country signs in here with its official credentials to unlock its project publishing &amp;
            documentation dashboard.
          </p>

          <div className="mt-4 rounded-xl border border-violet-300/20 bg-[#090614]/80 p-4 text-xs text-slate-200 space-y-2">
            <div className="font-bold text-amber-300">
              Strict Pi Ecosystem KYC / KYB Access Policy:
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300">
              <li>
                <strong>Mainnet:</strong> Only Pi Network KYC/KYB-verified Citizens (Pioneer Portal)
                and Pi Core Team KYB-verified Countries (Country Portal) may join Mainnet.
              </li>
              <li>
                <strong>Not yet KYC/KYB verified?</strong> Use{' '}
                <strong>Pi Testnet (Hackathon Sandbox)</strong> or{' '}
                <strong>Web Demo (Simulated)</strong> to preview sovereign project publishing.
              </li>
            </ul>
          </div>

          {verifiedUser && !verifiedUser.demo && (
            <div className="mt-4 rounded-xl border border-sky-400/35 bg-sky-950/30 p-3.5 text-xs text-sky-100">
              Signed in via Pi SDK as <strong>@{verifiedUser.username}</strong> (Pioneer citizen
              account). Citizen accounts vote and invest in the{' '}
              <button
                type="button"
                onClick={onSwitchToPioneer}
                className="font-bold text-amber-300 underline cursor-pointer"
              >
                Pioneer Portal
              </button>
              ; only official <strong>Pi Core Team Country KYB</strong> accounts unlock the
              sovereign Ministry dashboard on Mainnet.
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onLoginCountryMainnet}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-5 py-2.5 text-xs font-extrabold text-[#090614] hover:opacity-90 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Login with Pi Country KYB (Pi Ecosystem)
            </button>

            {runtimeEnv === 'MAINNET' && (
              <button
                type="button"
                onClick={() => onSwitchRuntimeEnv('DEMO')}
                className="min-h-[42px] rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-bold text-slate-100 hover:bg-white/10 cursor-pointer"
              >
                Switch to Web Demo (Preview Ministry Dashboard)
              </button>
            )}
          </div>
        </div>

        {(runtimeEnv === 'DEMO' || runtimeEnv === 'TESTNET') && (
          <div className="rounded-2xl border border-sky-400/30 bg-[#150e2b] p-5 flex flex-col gap-3">
            <div className="text-xs font-bold text-sky-300">
              {runtimeEnv === 'TESTNET'
                ? 'Pi Testnet (Hackathon Sandbox) · Partner Country KYB Login Preview'
                : 'Web Demo (Simulated) · Partner Country KYB Login Preview'}
            </div>
            <p className="text-xs text-slate-300">
              Select a Pi Core Team KYB-verified sovereign nation or legal territory to sign into its
              locked Treasury dashboard, register projects, attach legal/technical documentation, and
              send proposals to the Citizen Budget Vote:
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1.5 flex-1 min-w-[240px]">
                <label
                  htmlFor="sandboxCountrySelect"
                  className="text-xs font-bold text-violet-100"
                >
                  Pi Core Team KYB-Verified Jurisdiction
                </label>
                <select
                  id="sandboxCountrySelect"
                  value={selectedSandboxCountry}
                  onChange={(e) => setSelectedSandboxCountry(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
                >
                  {countries.map((c) => (
                    <option key={c.country} value={c.country}>
                      {c.country} — {c.ministry} ({c.kybId || 'KYB Verified'})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => onLoginCountrySandbox(selectedSandboxCountry)}
                className="min-h-[42px] rounded-xl bg-sky-500 px-4 py-2 text-xs font-extrabold text-[#090614] hover:bg-sky-400 cursor-pointer whitespace-nowrap"
              >
                Sign In as KYB Country ({runtimeEnv})
              </button>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-violet-300/20 bg-[#150e2b] p-5">
          <h3 className="font-display text-sm font-bold text-amber-300">
            Pi Network Core Team KYB-Verified Jurisdictions (Read-Only Public Registry)
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {countries.map((c) => (
              <div
                key={c.country}
                className="rounded-xl border border-violet-300/15 bg-[#090614] p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm text-white">{c.country}</strong>
                  <span className="font-semibold text-emerald-300">
                    {c.kybId || c.status}
                  </span>
                </div>
                <div className="mt-1 text-slate-300">{c.ministry}</div>
                <div className="mt-1 font-mono-num text-[11px] text-sky-300 break-all">
                  Treasury: {c.treasuryWallet}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const cEntry = countries.find((c) => c.country === countrySession.country);
  const cBallots = ballots.filter((b) => itemMatchesCountry(b, countrySession.country));
  const cAssets = assets.filter((a) => itemMatchesCountry(a, countrySession.country));

  const nVoting = cBallots.filter((b) => b.status === 'VOTING').length;
  const nApproved = cBallots.filter((b) => b.status === 'CITIZEN_APPROVED').length;
  const nState = cBallots.filter((b) => b.status === 'RETURNED_STATE').length;
  const nFunding = cAssets.filter((a) => a.status === 'FUNDING').length;
  const nOperational = cAssets.filter((a) => a.status === 'OPERATIONAL').length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: RegistrationInput = {
      country: countrySession.country,
      ministry: countrySession.ministry,
      treasuryWallet: countrySession.treasuryWallet,
      sector,
      description: description.trim(),
      docReference: docReference.trim() || undefined,
      revenueModel: revenueModel.trim(),
      jobRoles: jobRoles.trim(),
      sharedCorridor: sharedCorridor.trim(),
      title: title.trim(),
      adTitle: adTitle.trim(),
      adText: adText.trim(),
      target: Number(target),
      minStake: Number(minStake),
      maxCap: Number(maxCap),
      apy: Number(apy),
      pool: Number(pool),
      voteDays: Number(voteDays),
    };
    const err = validateRegistrationInput(input);
    if (err) {
      onNotify(err, 'err');
      return;
    }
    onRegisterProject(input);
    setSharedCorridor('');
    setTitle('');
    setDescription('');
    setDocReference('');
    setRevenueModel('');
    setJobRoles('');
    setAdTitle('');
    setAdText('');
  };

  return (
    <div className="panel-enter flex flex-col gap-5">
      <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {countrySession.verifiedBy} · {countrySession.kybId}
            </div>
            <h2 className="mt-1 font-display text-xl font-extrabold text-white">
              {countrySession.country} — Official Ministry Dashboard
            </h2>
            <p className="mt-1 text-xs text-violet-200/90">
              {countrySession.jurisdictionType} · Implementing Authority:{' '}
              <strong className="text-white">{countrySession.ministry}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onLogoutCountry}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-violet-300/25 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Country Logout
          </button>
        </div>

        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-sky-200">
          <Wallet className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
          <span>Core-Team Verified Country Treasury Pi Wallet (Locked):</span>
          <code className="font-mono-num break-all rounded bg-[#090614] px-2 py-0.5 text-amber-300">
            {countrySession.treasuryWallet}
          </code>
        </p>

        <div className="mt-3 border-t border-violet-300/15 pt-3 text-xs text-slate-300">
          <strong className="text-slate-100">Live Pipeline for {countrySession.country}:</strong>{' '}
          <span className="tabular-nums">
            In voting: {nVoting} · Approved for citizens: {nApproved} · Returned to state tax:{' '}
            {nState} · Open citizen funding: {nFunding} · Operational: {nOperational}
          </span>
        </div>

        {cEntry && cEntry.projects.length > 0 && (
          <ul className="mt-2.5 list-disc space-y-0.5 pl-5 text-xs text-slate-200">
            {cEntry.projects.map((proj) => (
              <li key={proj}>{proj}</li>
            ))}
          </ul>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-violet-300/20 bg-[#150e2b] p-5 flex flex-col gap-4"
      >
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-amber-300">
            Register Sovereign Project, Explanations &amp; Supporting Documents
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="regProjTitle" className="text-xs font-bold text-violet-100">
              Project Title
            </label>
            <input
              id="regProjTitle"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., District Solar Cold-Storage Hub"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regSector" className="text-xs font-bold text-violet-100">
              Infrastructure Sector
            </label>
            <select
              id="regSector"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="Energy">Energy &amp; Power Grids</option>
              <option value="Transport">Transport &amp; Rail Corridors</option>
              <option value="Water">Clean Water &amp; Sanitation</option>
              <option value="Agriculture">Agriculture &amp; Agro-Industry</option>
              <option value="Digital Infra">Digital Fiber Infrastructure</option>
              <option value="Mining & Refining">Value-Added Mineral Refining</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regCorridor" className="text-xs font-bold text-violet-100">
              Cross-Border Corridor Partners (Optional)
            </label>
            <input
              id="regCorridor"
              value={sharedCorridor}
              onChange={(e) => setSharedCorridor(e.target.value)}
              placeholder="e.g., Rwanda, Uganda, DRC"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
            <label htmlFor="regDescription" className="text-xs font-bold text-violet-100">
              Official Project Explanation &amp; Public Case (Shown on Budget Ballot)
            </label>
            <textarea
              id="regDescription"
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why this project should be co-funded by citizens vs. state tax, expected public impact, and revenue sustainability..."
              className="rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
            <label
              htmlFor="regDocReference"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-100"
            >
              <FileText className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Supporting Documents / Feasibility Study &amp; Legal Gazette Reference
            </label>
            <input
              id="regDocReference"
              maxLength={200}
              value={docReference}
              onChange={(e) => setDocReference(e.target.value)}
              placeholder="e.g., Gazette-2026-044 · Environmental & Technical Feasibility Dossier URL"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regRevenueModel" className="text-xs font-bold text-violet-100">
              Revenue Recovery Model
            </label>
            <input
              id="regRevenueModel"
              value={revenueModel}
              onChange={(e) => setRevenueModel(e.target.value)}
              placeholder="e.g., Metered tariffs & freight tolls"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regJobRoles" className="text-xs font-bold text-violet-100">
              Workforce Tiers Needed (incl. Umuyede / Nyakabyizi)
            </label>
            <input
              id="regJobRoles"
              value={jobRoles}
              onChange={(e) => setJobRoles(e.target.value)}
              placeholder="Engineers, Techs, Masons (Umuyede), Daily Labor"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regTargetPi" className="text-xs font-bold text-violet-100">
              Target Capital (Pi)
            </label>
            <input
              id="regTargetPi"
              type="number"
              min="10"
              step="any"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regMinStake" className="text-xs font-bold text-violet-100">
              Minimum Investment per Citizen (Pi)
            </label>
            <input
              id="regMinStake"
              type="number"
              min="0.0000001"
              step="any"
              value={minStake}
              onChange={(e) => setMinStake(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regMaxCap" className="text-xs font-bold text-violet-100">
              Maximum Equity Cap per Citizen (Pi)
            </label>
            <input
              id="regMaxCap"
              type="number"
              min="0.0000001"
              step="any"
              value={maxCap}
              onChange={(e) => setMaxCap(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regApy" className="text-xs font-bold text-violet-100">
              Projected Yield % per year
            </label>
            <input
              id="regApy"
              type="number"
              min="0"
              max="30"
              step="any"
              value={apy}
              onChange={(e) => setApy(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regAdPool" className="text-xs font-bold text-violet-100">
              Sponsor Daily Reward Pool (Pi)
            </label>
            <input
              id="regAdPool"
              type="number"
              min="0"
              max="1000"
              step="any"
              value={pool}
              onChange={(e) => setPool(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regVoteDays" className="text-xs font-bold text-violet-100">
              Public voting period (days)
            </label>
            <input
              id="regVoteDays"
              type="number"
              min="1"
              max="30"
              step="1"
              value={voteDays}
              onChange={(e) => setVoteDays(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="regAdTitle" className="text-xs font-bold text-violet-100">
              Daily Broadcast Ad — Headline
            </label>
            <input
              id="regAdTitle"
              maxLength={80}
              value={adTitle}
              onChange={(e) => setAdTitle(e.target.value)}
              placeholder="e.g., Power your district with solar"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
            <label htmlFor="regAdText" className="text-xs font-bold text-violet-100">
              Daily Broadcast Ad — Outreach Message
            </label>
            <input
              id="regAdText"
              maxLength={200}
              value={adText}
              onChange={(e) => setAdText(e.target.value)}
              placeholder="Message shared across social media & PiNet to invite global Pioneers & local citizens"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <p className="text-xs text-indigo-200/80">
          Citizens vote on every published proposal in <strong>1. Budget Vote</strong>: majority
          approval moves it into Citizen Pi Funding (settled directly to{' '}
          <strong className="text-white">{countrySession.country}&apos;s Treasury Wallet</strong>),
          while majority rejection returns it to the State Tax Budget.
        </p>

        <div>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-5 py-2.5 text-xs font-extrabold text-[#090614] transition-opacity hover:opacity-90 cursor-pointer"
          >
            Publish Project &amp; Official Docs to Budget Ballot
          </button>
        </div>
      </form>
    </div>
  );
};
