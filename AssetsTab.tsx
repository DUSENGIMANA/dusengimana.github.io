import React from 'react';
import { Share2, Lock } from 'lucide-react';
import type { CivicAsset, Portfolio, RuntimeEnv, UserProfileData } from '../types/civic';
import { calculateAdShareReward, itemMatchesCountry, todayStr } from '../utils/civicLogic';

interface AdsTabProps {
  activeCountry: string;
  assets: CivicAsset[];
  portfolio: Portfolio;
  userProfile: UserProfileData | null;
  runtimeEnv: RuntimeEnv;
  onStartBroadcast: (assetId: string) => void;
  onShareCampaign: (asset: CivicAsset) => void;
}

export const AdsTab: React.FC<AdsTabProps> = ({
  activeCountry,
  assets,
  portfolio,
  userProfile,
  runtimeEnv,
  onStartBroadcast,
  onShareCampaign,
}) => {
  const isDemo = runtimeEnv === 'DEMO';
  const openAssets = assets.filter(
    (a) => itemMatchesCountry(a, activeCountry) && a.status === 'FUNDING'
  );
  const today = todayStr();

  return (
    <div className="panel-enter flex flex-col gap-5">
      <div className="rounded-2xl border border-violet-300/20 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
        <div className="text-xs font-bold text-amber-300">
          Stage 3 · External Internet Outreach &amp; Ad Escrow Growth Engine
        </div>
        <h2 className="mt-1 font-display text-xl font-extrabold text-white">
          Daily 5-Second Sponsored Broadcast &amp; Escrow Rewards
        </h2>
        <p className="mt-1.5 text-sm text-violet-100/85">
          Broadcast official infrastructure campaigns across the open internet and social media to
          bring new citizens and youth into Pi KYC. Daily rewards (
          <span className="font-mono-num">Daily Pool / Active Check-Ins</span>) accumulate safely
          in <strong className="text-white">Escrow</strong> and unlock automatically to your
          Available Balance the moment a project reaches{' '}
          <strong className="text-white">100% funded</strong>—when its ad campaign closes.
        </p>
      </div>

      {openAssets.length === 0 ? (
        <p className="rounded-xl border border-violet-300/15 bg-[#150e2b] p-5 text-sm text-slate-400">
          No active ads in {activeCountry === 'ALL' ? 'Global view' : activeCountry} — ads stop
          automatically when a project reaches 100% funded.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {openAssets.map((a) => {
            const ad = a.ad || { title: a.title, text: '', pool: 0, users: 0 };
            const activeUsers = ad.users || 0;
            const estReward = calculateAdShareReward(ad.pool, activeUsers).toFixed(3);
            const doneToday = Boolean(userProfile && userProfile.checkins[a.id] === today);
            const escrowedHere = portfolio.lockedAdBonuses?.[a.id] || 0;
            const pct = Math.min(100, Math.floor((a.raised / a.target) * 100));

            return (
              <article
                key={a.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-300/20 bg-[#150e2b] p-5 transition-colors hover:border-amber-400/45"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <span className="font-semibold text-white">{a.country}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-300 tabular-nums">
                      Daily Pool: {Number(ad.pool).toFixed(1)} Pi
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={isDemo ? 'text-amber-200' : 'text-sky-300'}>
                      Funded {pct}% (Closes at 100%)
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-extrabold text-white">
                    {a.title}
                  </h3>

                  <div className="mt-3 rounded-xl border border-sky-400/30 bg-sky-950/25 p-3">
                    <div className="text-xs font-bold text-sky-300">{ad.title}</div>
                    <div className="mt-0.5 text-xs text-slate-200">{ad.text}</div>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-300 tabular-nums">
                    <p>
                      Active Promoters:{' '}
                      <strong className="text-white">{activeUsers} Pioneers</strong> · Today&apos;s
                      Est. Escrow Credit:{' '}
                      <strong className="text-emerald-300">+{estReward} Pi</strong>
                    </p>
                    <p className="flex items-center gap-1.5 text-sky-300">
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Your Escrowed Bonus on this project:{' '}
                        <strong className="text-amber-300">{escrowedHere.toFixed(3)} Pi</strong>{' '}
                        (Unlocks automatically at 100% funded)
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={doneToday}
                    onClick={() => onStartBroadcast(a.id)}
                    className={`min-h-[42px] flex-1 rounded-xl px-4 py-2 text-xs font-extrabold transition-opacity ${
                      doneToday
                        ? 'border border-emerald-500/30 bg-emerald-950/30 text-emerald-300 cursor-not-allowed'
                        : 'bg-gradient-to-br from-amber-400 to-amber-600 text-[#090614] hover:opacity-90 cursor-pointer'
                    }`}
                  >
                    {doneToday ? 'Checked In Today (Escrowed)' : 'Watch 5s Ad & Escrow Bonus'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onShareCampaign(a)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-violet-300/30 bg-white/5 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <Share2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Share on Internet
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
