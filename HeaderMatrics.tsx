import React, { useEffect, useState } from 'react';
import { Wallet, LogOut, Globe, ShieldCheck, Building2, ChevronDown } from 'lucide-react';
import type { RegisteredCountry, RuntimeEnv, TabId, VerifiedUser } from '../types/civic';
import type { PortfolioTotals } from '../utils/civicLogic';
import { fmtY } from '../utils/civicLogic';

export type PortalMode = 'pioneer' | 'government';

interface HeaderMetricsProps {
  runtimeEnv: RuntimeEnv;
  verifiedUser: VerifiedUser | null;
  portalMode: PortalMode;
  activeCountry: string;
  homeCountry: string | null;
  resolvedDefaultCountry: string;
  countries: RegisteredCountry[];
  totals: PortfolioTotals;
  withdrawableYield: number;
  escrowedAd: number;
  activeTab: TabId;
  onChangePortal: (mode: PortalMode) => void;
  onChangeRuntimeEnv: (env: RuntimeEnv) => void;
  onConnect: () => void;
  onLogout: () => void;
  onOpenDemoEmail: () => void;
  onSelectCountry: (country: string) => void;
  onSelectTab: (tab: TabId) => void;
}

const PIONEER_TABS: { id: TabId; label: string }[] = [
  { id: 't2', label: '1. Budget Vote' },
  { id: 't3', label: '2. Civic Assets' },
  { id: 't4', label: '3. Daily Ad Check-In' },
  { id: 't5', label: '4. Investments & Ledger' },
  { id: 't6', label: '5. Heritage & Jobs' },
  { id: 't7', label: '6. Whitepaper & Rules' },
];

export const HeaderMetrics: React.FC<HeaderMetricsProps> = ({
  runtimeEnv,
  verifiedUser,
  portalMode,
  activeCountry,
  homeCountry,
  resolvedDefaultCountry,
  countries,
  totals,
  withdrawableYield,
  escrowedAd,
  activeTab,
  onChangePortal,
  onChangeRuntimeEnv,
  onConnect,
  onLogout,
  onOpenDemoEmail,
  onSelectCountry,
  onSelectTab,
}) => {
  const [allCountriesOpen, setAllCountriesOpen] = useState(false);

  useEffect(() => {
    setAllCountriesOpen(false);
  }, [homeCountry, runtimeEnv]);

  const isDemo = runtimeEnv === 'DEMO';
  const isTestnet = runtimeEnv === 'TESTNET';
  const showCountryBar = portalMode === 'pioneer' && activeTab !== 't5' && activeTab !== 't7';

  const primaryCountry = homeCountry || resolvedDefaultCountry || countries[0]?.country || 'Rwanda';
  const isViewingForeignOrGlobal = activeCountry !== primaryCountry;

  const envTone =
    runtimeEnv === 'MAINNET'
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/45'
      : isTestnet
      ? 'text-sky-300 border-sky-500/40 bg-sky-950/45'
      : 'text-amber-300 border-amber-500/40 bg-amber-950/40';

  const sessionHeading = !verifiedUser
    ? isDemo
      ? 'Demo Visitor'
      : isTestnet
      ? 'Testnet Guest'
      : 'KYC Required (Mainnet)'
    : `@${verifiedUser.username}`;

  const sessionDetail = !verifiedUser
    ? runtimeEnv === 'MAINNET'
      ? `Pi KYC/KYB required · Default: ${primaryCountry}`
      : `Default view: ${primaryCountry}`
    : verifiedUser.demo
    ? `${verifiedUser.email || 'Simulated'} · KYC Home: ${homeCountry}`
    : `${isTestnet ? 'Testnet (Sandbox)' : 'Mainnet KYC'} · ${
        verifiedUser.serverVerified ? 'Verified' : 'Verifying'
      } · ${homeCountry}`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-violet-300/20 bg-[#090614]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-base sm:text-xl font-extrabold text-[#090614]"
                aria-hidden="true"
              >
                π
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-lg font-extrabold tracking-tight text-slate-50 whitespace-nowrap">
                  PiCivic Legacy
                </div>
                <div className="hidden lg:block text-xs font-medium text-amber-300/90 whitespace-nowrap">
                  Citizen Inclusion to Finance &amp; Generational Wealth
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:hidden shrink-0">
              <button
                type="button"
                onClick={onConnect}
                className="inline-flex min-h-[34px] max-w-[148px] items-center gap-1.5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-2.5 py-1 text-[11px] font-extrabold text-[#090614] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-amber-300 whitespace-nowrap cursor-pointer"
              >
                <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {verifiedUser ? `@${verifiedUser.username}` : 'Connect Pi Wallet'}
                </span>
              </button>

              {verifiedUser && (
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Logout"
                  className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-violet-300/25 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-300 shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center sm:justify-end sm:gap-2 min-w-0">
            <div className="relative flex items-center min-w-0">
              <Building2
                className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-amber-300 hidden sm:block"
                aria-hidden="true"
              />
              <label htmlFor="portalModeSelect" className="sr-only">
                Select Portal Role
              </label>
              <select
                id="portalModeSelect"
                value={portalMode}
                onChange={(e) => onChangePortal(e.target.value as PortalMode)}
                aria-label="Portal role selector"
                className="w-full sm:w-auto min-h-[34px] sm:min-h-[38px] rounded-xl border border-violet-300/30 bg-[#150e2b] pl-2.5 sm:pl-7 pr-2 py-1 text-[11px] sm:text-xs font-bold text-slate-100 focus:border-amber-400 focus:outline-none cursor-pointer truncate"
              >
                <option value="pioneer">Pioneer Portal</option>
                <option value="government">Country KYB Portal</option>
              </select>
            </div>

            <div className="relative flex items-center min-w-0">
              <ShieldCheck
                className="pointer-events-none absolute left-2 h-3.5 w-3.5 hidden sm:block"
                aria-hidden="true"
              />
              <label htmlFor="networkEnvSelect" className="sr-only">
                Select Pi Network Environment
              </label>
              <select
                id="networkEnvSelect"
                value={runtimeEnv}
                onChange={(e) => onChangeRuntimeEnv(e.target.value as RuntimeEnv)}
                aria-label="Network environment selector"
                className={`w-full sm:w-auto min-h-[34px] sm:min-h-[38px] rounded-xl border pl-2.5 sm:pl-7 pr-2 py-1 text-[11px] sm:text-xs font-bold focus:border-amber-400 focus:outline-none cursor-pointer truncate ${envTone}`}
              >
                <option value="MAINNET" className="bg-[#150e2b] text-emerald-300">
                  Pi Mainnet (0989)
                </option>
                <option value="TESTNET" className="bg-[#150e2b] text-sky-300">
                  Pi Testnet (Sandbox)
                </option>
                <option value="DEMO" className="bg-[#150e2b] text-amber-300">
                  Web Demo
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={onConnect}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-3.5 py-1 text-xs font-extrabold text-[#090614] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-amber-300 whitespace-nowrap cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[160px]">
                {verifiedUser ? `@${verifiedUser.username}` : 'Connect Pi Wallet'}
              </span>
            </button>

            {verifiedUser && (
              <button
                type="button"
                onClick={onLogout}
                aria-label="Logout"
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-violet-300/25 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-4 pt-5">
        {/* Metrics Strip */}
        <section
          aria-label="Pioneer summary metrics"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="rounded-xl border border-violet-300/20 bg-[#150e2b] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-violet-200/80 whitespace-nowrap">
                Pioneer Identity
              </div>
              {isDemo && (
                <button
                  type="button"
                  onClick={onOpenDemoEmail}
                  className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer whitespace-nowrap"
                >
                  Switch Email
                </button>
              )}
            </div>
            <div className="mt-1 font-display text-lg font-bold text-slate-50 truncate">
              {sessionHeading}
            </div>
            <div className="mt-1 text-xs text-indigo-200/80 truncate">{sessionDetail}</div>
          </div>

          <div className="rounded-xl border border-violet-300/20 bg-[#150e2b] p-4">
            <div className="text-xs font-semibold text-violet-200/80 whitespace-nowrap">
              Irrevocable Legacy Equity
            </div>
            <div className="mt-1 font-mono-num text-xl font-bold text-amber-300">
              {totals.principal.toFixed(2)} Pi
            </div>
            <div className="mt-1 text-xs text-slate-400">Permanent civic asset stake</div>
          </div>

          <div className="rounded-xl border border-violet-300/20 bg-[#150e2b] p-4">
            <div className="text-xs font-semibold text-violet-200/80 whitespace-nowrap">
              Available Yield Balance
            </div>
            <div className="mt-1 font-mono-num text-xl font-bold text-emerald-400">
              {Number(withdrawableYield || 0).toFixed(3)} Pi
            </div>
            <div className="mt-1 text-xs text-slate-400">Withdraw or reinvest</div>
          </div>

          <div className="rounded-xl border border-violet-300/20 bg-[#150e2b] p-4">
            <div className="text-xs font-semibold text-violet-200/80 whitespace-nowrap">
              Monthly Civic Dividend Rate
            </div>
            <div className="mt-1 font-mono-num text-xl font-bold text-sky-400">
              {fmtY(totals.monthly, 4)} Pi/mo
            </div>
            <div className="mt-1 text-xs text-slate-400">
              ~{fmtY(totals.daily, 5)} Pi/day accrual
            </div>
          </div>

          <div className="rounded-xl border border-violet-300/20 bg-[#150e2b] p-4">
            <div className="text-xs font-semibold text-violet-200/80 whitespace-nowrap">
              Ad Rewards in Escrow
            </div>
            <div className="mt-1 font-mono-num text-xl font-bold text-sky-300">
              {escrowedAd.toFixed(3)} Pi
            </div>
            <div className="mt-1 text-xs text-slate-400">Unlocks when asset hits 100%</div>
          </div>
        </section>

        {/* Global Marketplaces: Home KYC Country upfront + other sovereign countries/territories inside "All Countries" */}
        {showCountryBar && (
          <div className="flex flex-col gap-3 rounded-xl border border-violet-300/20 bg-[#150e2b] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                Global Marketplaces:
              </span>

              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Select country market"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectCountry(primaryCountry);
                    setAllCountriesOpen(false);
                  }}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    activeCountry === primaryCountry
                      ? 'border-amber-400 bg-gradient-to-br from-amber-400 to-amber-600 text-[#090614]'
                      : 'border-violet-300/20 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {primaryCountry}
                  {homeCountry ? ' (KYC Home)' : ''}
                </button>

                <button
                  type="button"
                  aria-expanded={allCountriesOpen}
                  aria-controls="allCountriesDrawer"
                  onClick={() => setAllCountriesOpen((prev) => !prev)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isViewingForeignOrGlobal
                      ? 'border-amber-400 bg-gradient-to-br from-amber-400 to-amber-600 text-[#090614]'
                      : 'border-violet-300/25 bg-white/5 text-slate-100 hover:bg-white/10'
                  }`}
                >
                  <span>
                    {activeCountry === 'ALL'
                      ? 'All Countries (Global)'
                      : isViewingForeignOrGlobal
                      ? `All Countries · ${activeCountry}`
                      : 'All Countries'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      allCountriesOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <span className="ml-auto text-xs text-indigo-200/75">
                {activeCountry === 'ALL'
                  ? 'Showing all Pi Core Team KYB-verified nations & territories'
                  : `Viewing ${activeCountry} + cross-border corridors`}
              </span>
            </div>

            {allCountriesOpen && (
              <div
                id="allCountriesDrawer"
                role="region"
                aria-label="Choose sovereign country or legal territory"
                className="flex flex-col gap-2 border-t border-violet-300/15 pt-2.5"
              >
                <div className="text-[11px] font-semibold text-violet-200/80">
                  Select any Pi Core Team KYB-verified sovereign nation or legally recognized autonomous territory:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCountry('ALL');
                      setAllCountriesOpen(false);
                    }}
                    className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      activeCountry === 'ALL'
                        ? 'border-amber-400 bg-amber-400 text-[#090614]'
                        : 'border-violet-300/20 bg-[#090614] text-slate-200 hover:border-amber-400/50'
                    }`}
                  >
                    All Countries (Global Feed)
                  </button>
                  {countries.map((c) => {
                    const selected = activeCountry === c.country;
                    return (
                      <button
                        key={c.country}
                        type="button"
                        onClick={() => {
                          onSelectCountry(c.country);
                          setAllCountriesOpen(false);
                        }}
                        className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'border-amber-400 bg-amber-400 text-[#090614]'
                            : 'border-violet-300/20 bg-[#090614] text-slate-200 hover:border-amber-400/50'
                        }`}
                      >
                        {c.country}
                        {c.jurisdictionType === 'Autonomous / Legal Territory' ? ' · Territory' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Role-Separated Navigation Bar */}
        {portalMode === 'government' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-400/30 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Country KYB Portal — Pi Network Core Team Verified Project Publishing
            </div>
            <button
              type="button"
              onClick={() => onChangePortal('pioneer')}
              className="min-h-[36px] rounded-xl border border-violet-300/25 bg-white/5 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
            >
              Switch to Pioneer Citizen Portal &rarr;
            </button>
          </div>
        ) : (
          <nav
            role="tablist"
            aria-label="Pioneer platform modules"
            className="flex gap-1.5 overflow-x-auto border-b border-violet-300/20 pb-3 lg:flex-wrap lg:overflow-visible"
          >
            {PIONEER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectTab(tab.id)}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-gradient-to-br from-violet-700 to-violet-950 text-amber-300'
                      : 'border-violet-300/20 bg-[#150e2b] text-slate-300 hover:border-violet-300/40 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </>
  );
};
