import React, { useEffect, useState } from 'react';
import type {
  BallotItem,
  BallotStatus,
  CivicAsset,
  RuntimeEnv,
  UserProfileData,
  VoteChoice,
} from '../types/civic';
import { fmtPi, formatCloseTime, itemMatchesCountry } from '../utils/civicLogic';

interface BallotTabProps {
  activeCountry: string;
  ballots: BallotItem[];
  assets: CivicAsset[];
  userProfile: UserProfileData | null;
  runtimeEnv: RuntimeEnv;
  onCastVote: (ballotId: string, choice: VoteChoice) => void;
  onDemoCloseVote: (ballotId: string) => void;
}

export const BallotTab: React.FC<BallotTabProps> = ({
  activeCountry,
  ballots,
  assets,
  userProfile,
  runtimeEnv,
  onCastVote,
  onDemoCloseVote,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | BallotStatus>('ALL');
  const [sectorFilter, setSectorFilter] = useState<string>('ALL');

  useEffect(() => {
    setSectorFilter('ALL');
  }, [activeCountry]);

  const countryBallots = ballots.filter((b) => itemMatchesCountry(b, activeCountry));
  const sectors = Array.from(new Set(countryBallots.map((b) => b.sector)));

  const shownBallots = countryBallots.filter((b) => {
    if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
    if (sectorFilter !== 'ALL' && b.sector !== sectorFilter) return false;
    return true;
  });

  const isDemo = runtimeEnv === 'DEMO';

  return (
    <div className="panel-enter flex flex-col gap-5">
      <div className="rounded-2xl border border-violet-300/20 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
        <div className="text-xs font-bold text-amber-300">
          Stage 1 · Participatory Fiscal Governance &amp; Budget Routing
        </div>
        <h2 className="mt-1 font-display text-xl font-extrabold text-white">
          Public Budget Ballot: Citizen Pi Funding vs. State Tax Budget
        </h2>
        <p className="mt-1.5 text-sm text-violet-100/85">
          KYC-verified Pioneers vote on whether proposed projects move into open{' '}
          <strong className="text-white">Citizen Pi Funding</strong> (settled directly to that
          country&apos;s Treasury Wallet) or return to the{' '}
          <strong className="text-white">State Tax Budget</strong>. Once approved, Pioneers anywhere
          in the world can co-fund revenue-generating infrastructure.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="filterBallotStatus" className="text-xs font-semibold text-violet-200">
            Status Filter
          </label>
          <select
            id="filterBallotStatus"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | BallotStatus)}
            className="min-h-[40px] rounded-xl border border-violet-300/35 bg-[#150e2b] px-3 py-2 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="ALL">All Budget Lines</option>
            <option value="VOTING">1. Currently In Voting</option>
            <option value="CITIZEN_APPROVED">2. Approved for Citizen Pi Funding</option>
            <option value="RETURNED_STATE">3. Returned to State Tax Budget</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filterBallotSector" className="text-xs font-semibold text-violet-200">
            Sector Filter
          </label>
          <select
            id="filterBallotSector"
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-violet-300/35 bg-[#150e2b] px-3 py-2 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="ALL">All Sectors</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>
      </div>

      {shownBallots.length === 0 ? (
        <p className="rounded-xl border border-violet-300/15 bg-[#150e2b] p-5 text-sm text-slate-400">
          No budget lines for {activeCountry === 'ALL' ? 'Global view' : activeCountry} match this
          filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shownBallots.map((b) => {
            const total = b.citizenVotes + b.stateVotes;
            const pc = total ? Math.round((b.citizenVotes / total) * 100) : 0;
            const myVote = userProfile?.votes[b.id] || null;
            const linkedAsset = assets.find((a) => a.ballotId === b.id);

            const statusLabel =
              b.status === 'CITIZEN_APPROVED'
                ? 'Approved for Citizen Pi Funding'
                : b.status === 'RETURNED_STATE'
                ? 'Returned to State Tax Budget'
                : 'In Voting';

            const statusColor =
              b.status === 'CITIZEN_APPROVED'
                ? 'text-emerald-300'
                : b.status === 'RETURNED_STATE'
                ? 'text-rose-300'
                : 'text-amber-300';

            return (
              <article
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-300/20 bg-[#150e2b] p-5 transition-colors hover:border-amber-400/45"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <span>{b.country}</span>
                    <span aria-hidden="true">·</span>
                    <span>{b.sector}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-bold ${statusColor}`}>{statusLabel}</span>
                    {b.sharedCorridor && b.sharedCorridor.length > 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-sky-300">
                          Corridor: {b.sharedCorridor.join('–')}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-base font-extrabold text-white">
                    {b.title}
                  </h3>

                  {b.supervisingAgency && (
                    <p className="mt-1 text-xs text-violet-200/80">
                      Agency: <strong className="text-slate-100">{b.supervisingAgency}</strong>
                    </p>
                  )}

                  {b.description && (
                    <p className="mt-1.5 text-xs text-slate-200/95 leading-relaxed">
                      {b.description}
                    </p>
                  )}

                  {b.docReference && (
                    <p className="mt-1 text-[11px] font-semibold text-sky-300">
                      Supporting Docs: {b.docReference}
                    </p>
                  )}

                  <p className="mt-1.5 text-xs text-slate-300 tabular-nums">
                    {b.targetPi > 0 ? (
                      <>
                        Target: <strong className="text-white">{b.budget}</strong> · Min:{' '}
                        <strong className="text-white">{fmtPi(b.minStake)} Pi</strong> · Max cap:{' '}
                        <strong className="text-white">{fmtPi(b.maxCap)} Pi</strong> · Est. yield:{' '}
                        <strong className="text-emerald-300">{Number(b.apyPct).toFixed(1)}%</strong>
                      </>
                    ) : (
                      <>
                        Allocation: <strong className="text-white">{b.budget}</strong>
                      </>
                    )}
                  </p>

                  {b.revenueModel && (
                    <p className="mt-1.5 text-xs text-slate-300">
                      <span className="font-semibold text-amber-200">Revenue Model:</span>{' '}
                      {b.revenueModel}
                    </p>
                  )}
                  {b.jobRoles && (
                    <p className="mt-1 text-xs text-slate-400">
                      <span className="font-semibold text-slate-300">Workforce:</span> {b.jobRoles}
                    </p>
                  )}

                  {b.ad && (
                    <div className="mt-3 rounded-xl border border-sky-400/30 bg-sky-950/25 p-3">
                      <div className="text-xs font-bold text-sky-300">
                        Daily Ad: {b.ad.title} ({b.ad.pool} Pi/day escrow pool)
                      </div>
                      <div className="mt-0.5 text-xs text-slate-200">{b.ad.text}</div>
                    </div>
                  )}

                  <div className="mt-3 text-xs text-slate-300 tabular-nums">
                    Citizen Pi Funding:{' '}
                    <strong className="text-emerald-300">
                      {b.citizenVotes.toLocaleString()} ({pc}%)
                    </strong>{' '}
                    · State Tax:{' '}
                    <strong className="text-rose-300">{b.stateVotes.toLocaleString()}</strong> ·{' '}
                    {b.status === 'VOTING'
                      ? `Closes ${formatCloseTime(b.closesAt)}`
                      : 'Final result'}
                  </div>

                  <div
                    className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[#090614]"
                    aria-hidden="true"
                  >
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-emerald-400"
                      style={{ width: `${pc}%` }}
                    />
                    <div
                      className="bg-gradient-to-r from-rose-500 to-rose-400"
                      style={{ width: `${total ? 100 - pc : 0}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {b.status === 'VOTING' ? (
                    <>
                      {myVote ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-[40px] rounded-xl border border-violet-300/20 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300"
                        >
                          Voted: {myVote === 'CITIZEN' ? 'Citizen Pi Funding' : 'State Tax Budget'}{' '}
                          (1 Pioneer = 1 Vote)
                        </button>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onCastVote(b.id, 'CITIZEN')}
                            className="min-h-[40px] flex-1 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-3 py-2 text-xs font-extrabold text-[#090614] hover:opacity-90 cursor-pointer whitespace-nowrap"
                          >
                            Vote: Citizen Pi Funding
                          </button>
                          <button
                            type="button"
                            onClick={() => onCastVote(b.id, 'STATE')}
                            className="min-h-[40px] flex-1 rounded-xl border border-violet-300/25 bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/10 cursor-pointer whitespace-nowrap"
                          >
                            Vote: State Tax Budget
                          </button>
                        </div>
                      )}
                      {isDemo && (
                        <button
                          type="button"
                          onClick={() => onDemoCloseVote(b.id)}
                          className="min-h-[38px] rounded-xl border border-violet-300/25 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          Demo: Close voting &amp; move to Civic Assets
                        </button>
                      )}
                    </>
                  ) : b.status === 'CITIZEN_APPROVED' ? (
                    <button
                      type="button"
                      disabled
                      className="min-h-[40px] rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-3 py-2 text-xs font-semibold text-emerald-200"
                    >
                      {linkedAsset && linkedAsset.status === 'OPERATIONAL'
                        ? '100% funded — moved to operational portfolio'
                        : 'Open for global staking in 2. Civic Assets'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="min-h-[40px] rounded-xl border border-violet-300/20 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-400"
                    >
                      Managed by State Treasury
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
