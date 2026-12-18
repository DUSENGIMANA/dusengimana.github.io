import React from 'react';
import { Lock, Wallet } from 'lucide-react';
import type { CivicAsset, Portfolio, RuntimeEnv } from '../types/civic';
import { assetInfo, fmtPi, itemMatchesCountry } from '../utils/civicLogic';

interface AssetsTabProps {
  activeCountry: string;
  assets: CivicAsset[];
  portfolio: Portfolio;
  runtimeEnv: RuntimeEnv;
  onOpenPay: (assetId: string) => void;
}

export const AssetsTab: React.FC<AssetsTabProps> = ({
  activeCountry,
  assets,
  portfolio,
  runtimeEnv,
  onOpenPay,
}) => {
  const isDemo = runtimeEnv === 'DEMO';
  const countryAssets = assets.filter((a) => itemMatchesCountry(a, activeCountry));
  const openAssets = countryAssets.filter((a) => a.status === 'FUNDING');
  const operationalCount = countryAssets.filter((a) => a.status === 'OPERATIONAL').length;

  return (
    <div className="panel-enter flex flex-col gap-5">
      <div className="rounded-2xl border border-violet-300/20 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
        <div className="text-xs font-bold text-amber-300">
          Stage 2 · Open Global Infrastructure Marketplace &amp; Sovereign Treasuries
        </div>
        <h2 className="mt-1 font-display text-xl font-extrabold text-white">
          Civic Asset and Fund: Global Open Citizen Co-Investment
        </h2>
        <p className="mt-1.5 text-sm text-violet-100/85">
          Verified Pioneers worldwide can co-fund approved infrastructure in any country—use the{' '}
          <strong className="text-white">Global Marketplaces</strong> switcher above to explore
          Rwanda, the United States, Tanzania, Kenya, or All Countries. Your invested Pi goes
          directly to each country&apos;s <strong className="text-white">Treasury Wallet</strong>{' '}
          and locks as permanent <strong className="text-white">Irrevocable Legacy</strong>{' '}
          paying recurring monthly dividends for life.
        </p>
      </div>

      {openAssets.length === 0 ? (
        <p className="rounded-xl border border-violet-300/15 bg-[#150e2b] p-5 text-sm text-slate-400">
          No projects are currently raising capital in{' '}
          {activeCountry === 'ALL' ? 'Global view' : activeCountry} — switch countries above or
          approve a project in <strong className="text-slate-200">1. Budget Vote</strong>.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {openAssets.map((a) => {
            const info = assetInfo(a, portfolio);
            const pct = Math.min(100, Math.floor((a.raised / a.target) * 100));
            const escrowHere = portfolio.lockedAdBonuses?.[a.id] || 0;
            const treasuryShort = a.treasuryWallet
              ? `${a.treasuryWallet.slice(0, 6)}...${a.treasuryWallet.slice(-5)}`
              : `${a.country} Treasury`;

            return (
              <article
                key={a.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-300/20 bg-[#150e2b] p-5 transition-colors hover:border-amber-400/45"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <span className="font-semibold text-white">{a.country}</span>
                    <span aria-hidden="true">·</span>
                    <span>{a.sector}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-emerald-300 tabular-nums">
                      {Number(a.apyPct).toFixed(1)}% Est. Yearly Return
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        isDemo
                          ? 'text-amber-300'
                          : runtimeEnv === 'TESTNET'
                          ? 'text-sky-300'
                          : 'text-emerald-300'
                      }
                    >
                      {isDemo ? 'Demo' : runtimeEnv === 'TESTNET' ? 'Pi Testnet' : 'Pi Mainnet'}
                    </span>
                  </div>

                  {a.sharedCorridor && a.sharedCorridor.length > 1 && (
                    <div className="mt-1.5 text-[11px] font-bold text-sky-300">
                      Cross-Border Corridor: {a.sharedCorridor.join(' · ')}
                    </div>
                  )}

                  <h3 className="mt-2 font-display text-base font-extrabold text-white">
                    {a.title}
                  </h3>

                  {a.supervisingAgency && (
                    <p className="mt-1 text-xs text-violet-200/80">
                      Authority: <strong className="text-slate-100">{a.supervisingAgency}</strong>
                    </p>
                  )}
                  {a.revenueModel && (
                    <p className="mt-1 text-xs text-slate-300">
                      Revenue: {a.revenueModel}
                    </p>
                  )}

                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-sky-200">
                    <Wallet className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>
                      Direct to Country Treasury:{' '}
                      <code className="font-mono-num text-amber-300">{treasuryShort}</code>
                    </span>
                  </p>

                  <div className="mt-2.5 space-y-1 text-xs text-slate-300 tabular-nums">
                    <p>
                      Min stake: <strong className="text-white">{fmtPi(a.minStake)} Pi</strong> ·
                      Max citizen cap: <strong className="text-white">{fmtPi(a.maxCap)} Pi</strong>
                    </p>
                    <p>
                      Target: <strong className="text-white">{fmtPi(a.target)} Pi</strong> · Raised:{' '}
                      <strong className="text-amber-300">
                        {fmtPi(a.raised)} Pi ({pct}%)
                      </strong>{' '}
                      · Remaining:{' '}
                      <strong className="text-emerald-300">{fmtPi(info.remaining)} Pi</strong>
                    </p>
                    <p>
                      Your stake: <strong className="text-white">{fmtPi(info.mine)} Pi</strong> ·
                      Cap left: <strong className="text-white">{fmtPi(info.capLeft)} Pi</strong> ·
                      Investors: <strong className="text-white">{a.investors || 0}</strong>
                    </p>
                  </div>

                  <div
                    className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#090614]"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${a.title} funding progress`}
                  >
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-500/20 bg-amber-950/15 px-2.5 py-2 text-[11px] text-amber-200/90">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                    <span>
                      <strong>Irrevocable Legacy:</strong> Principal permanently builds this physical
                      asset and earns monthly dividends after 100% funded.
                      {escrowHere > 0
                        ? ` Your Escrowed Ad Bonus here (${escrowHere.toFixed(3)} Pi) unlocks at 100%.`
                        : ''}
                    </span>
                  </div>

                  {info.reason && (
                    <p className="mt-2 text-xs font-semibold text-amber-300">{info.reason}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPay(a.id)}
                  className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-extrabold transition-opacity cursor-pointer ${
                    info.reason
                      ? 'border border-violet-300/25 bg-white/5 text-white hover:bg-white/10'
                      : 'bg-gradient-to-br from-amber-400 to-amber-600 text-[#090614] hover:opacity-90'
                  }`}
                >
                  {info.reason
                    ? 'View Project Details'
                    : isDemo
                    ? `Stake Pi into ${a.country} Asset (from ${fmtPi(info.minAllowed)} Pi · Demo)`
                    : runtimeEnv === 'TESTNET'
                    ? `Stake Test-Pi into ${a.country} Asset (from ${fmtPi(info.minAllowed)} Pi)`
                    : `Stake Pi into ${a.country} Asset (from ${fmtPi(info.minAllowed)} Pi)`}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {operationalCount > 0 && (
        <p className="text-xs font-medium text-emerald-300/90">
          {operationalCount} fully funded project(s) reached 100% hard-lock and moved into{' '}
          <strong className="text-white">4. Investments &amp; Ledger</strong> (earning recurring
          monthly dividends).
        </p>
      )}
    </div>
  );
};
