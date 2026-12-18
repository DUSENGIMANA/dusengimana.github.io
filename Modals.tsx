import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CivicAsset, Portfolio, RuntimeEnv, VerifiedUser } from '../types/civic';
import { assetInfo, fmtPi, validateStakeAmount } from '../utils/civicLogic';
import { getSdkState, MAINNET_APP_URL, TESTNET_APP_URL } from '../utils/piSdk';

interface PayModalProps {
  asset: CivicAsset | null;
  portfolio: Portfolio;
  runtimeEnv: RuntimeEnv;
  verifiedUser: VerifiedUser | null;
  stakeInProgress: boolean;
  stakeStatusText: string;
  onClose: () => void;
  onConnect: () => void;
  onSwitchToDemo?: () => void;
  onOpenDemoEmail?: () => void;
  onRetrySdk: () => void;
  onConfirmStake: (amountRaw: string) => void;
}

export const PayModal: React.FC<PayModalProps> = ({
  asset,
  portfolio,
  runtimeEnv,
  verifiedUser,
  stakeInProgress,
  stakeStatusText,
  onClose,
  onConnect,
  onSwitchToDemo,
  onOpenDemoEmail,
  onRetrySdk,
  onConfirmStake,
}) => {
  const [amountRaw, setAmountRaw] = useState('');

  useEffect(() => {
    if (!asset) return;
    const info = assetInfo(asset, portfolio);
    setAmountRaw(info.reason ? '' : fmtPi(info.minAllowed));
  }, [asset, portfolio]);

  useEffect(() => {
    if (!asset) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [asset, onClose]);

  if (!asset) return null;

  const isDemo = runtimeEnv === 'DEMO';
  const isTestnet = runtimeEnv === 'TESTNET';
  const info = assetInfo(asset, portfolio);
  const validation = validateStakeAmount(asset, portfolio, amountRaw, runtimeEnv);
  const sdkAvailable = getSdkState() === 'ready' || Boolean(window.Pi);

  const handleSetMin = () => {
    setAmountRaw(fmtPi(info.minAllowed));
  };

  const handleSetMax = () => {
    let maxVal = info.maxAllowed;
    if (isDemo) maxVal = Math.min(maxVal, Number(portfolio.demoWallet || 0));
    setAmountRaw(fmtPi(maxVal));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-[470px] overflow-y-auto rounded-2xl border border-amber-400 bg-[#181033] p-5 shadow-2xl flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-amber-300">
              {isDemo
                ? 'Web Demo · Simulated Investment'
                : isTestnet
                ? 'Pi Testnet · Hackathon Sandbox (Test-Pi)'
                : 'Pi Mainnet · Real Pi Payment'}
            </div>
            <h3 id="mTitle" className="mt-0.5 font-display text-lg font-extrabold text-white">
              {asset.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-slate-300">
          {asset.country} · {asset.sector} · Est. yield {Number(asset.apyPct).toFixed(1)}%
          {verifiedUser ? ` · Investing as @${verifiedUser.username}` : ''}
        </p>

        {asset.treasuryWallet && (
          <div className="rounded-xl border border-sky-400/25 bg-sky-950/25 px-3 py-2 text-[11px] text-sky-200">
            <div>
              <strong>Direct to {asset.country} Treasury Wallet:</strong>
            </div>
            <div className="mt-0.5 font-mono-num break-all text-amber-300">
              {asset.treasuryWallet}
            </div>
          </div>
        )}

        <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 px-3 py-2 text-[11px] text-amber-200">
          <strong>Irrevocable Civic Legacy:</strong> Staked Principal permanently builds this
          infrastructure asset and cannot be withdrawn. Once 100% funded, monthly Pi dividends pay
          directly to your wallet.
        </div>

        <div className="flex flex-wrap gap-2 text-xs text-slate-200 tabular-nums">
          <span>Target: {fmtPi(asset.target)} Pi</span>
          <span aria-hidden="true">·</span>
          <span>Raised: {fmtPi(asset.raised)} Pi</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-emerald-300">
            Remaining: {fmtPi(info.remaining)} Pi
          </span>
        </div>

        <div className="flex flex-col gap-1.5 text-xs">
          {isDemo ? (
            <>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-violet-300/20 bg-white/5 px-3 py-2">
                <span className="text-slate-300">Demo session email</span>
                <div className="flex items-center gap-2 min-w-0">
                  <strong className="truncate font-mono-num text-violet-100">
                    {verifiedUser?.email || 'duseismael_demo@picivic.demo'}
                  </strong>
                  {onOpenDemoEmail && (
                    <button
                      type="button"
                      onClick={onOpenDemoEmail}
                      className="text-[11px] font-bold text-amber-300 hover:underline cursor-pointer shrink-0"
                    >
                      Change
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-violet-300/20 bg-white/5 px-3 py-2">
                <span className="text-slate-300">Demo wallet balance (simulated)</span>
                <strong className="font-mono-num text-amber-300">
                  {fmtPi(portfolio.demoWallet || 0)} Pi
                </strong>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-violet-300/20 bg-white/5 px-3 py-2">
              <span className="text-slate-300">Pi Wallet status</span>
              <strong className="text-amber-300">
                {verifiedUser
                  ? `@${verifiedUser.username}${verifiedUser.serverVerified ? '' : ' (verifying...)'}`
                  : 'Not connected'}
              </strong>
            </div>
          )}
          <div className="flex items-center justify-between rounded-xl border border-violet-300/20 bg-white/5 px-3 py-2">
            <span className="text-slate-300">Available yield balance in app</span>
            <strong className="font-mono-num text-emerald-300">
              {Number(portfolio.withdrawableYield || 0).toFixed(3)} Pi
            </strong>
          </div>
        </div>

        <div className="rounded-xl border border-violet-400/30 bg-violet-950/35 p-3 text-xs text-slate-200 space-y-1 tabular-nums">
          <div>
            Minimum investment: <strong>{fmtPi(asset.minStake)} Pi</strong>
          </div>
          <div>
            Maximum equity cap per citizen: <strong>{fmtPi(asset.maxCap)} Pi</strong>
          </div>
          <div>
            Already invested by you: <strong>{fmtPi(info.mine)} Pi</strong> · Remaining cap:{' '}
            <strong>{fmtPi(info.capLeft)} Pi</strong>
          </div>
          <div>
            Allowed range:{' '}
            <strong>
              {info.reason ? 'Locked' : `${fmtPi(info.minAllowed)} to ${fmtPi(info.maxAllowed)} Pi`}
            </strong>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="piAmt" className="text-xs font-bold text-violet-100">
            Your investment amount (Pi)
          </label>
          <input
            id="piAmt"
            type="number"
            inputMode="decimal"
            step="any"
            disabled={Boolean(info.reason)}
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={Boolean(info.reason)}
              onClick={handleSetMin}
              className="min-h-[34px] rounded-lg border border-violet-300/25 bg-white/5 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
            >
              Use Minimum
            </button>
            <button
              type="button"
              disabled={Boolean(info.reason)}
              onClick={handleSetMax}
              className="min-h-[34px] rounded-lg border border-violet-300/25 bg-white/5 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
            >
              Use Maximum
            </button>
          </div>
          <div
            aria-live="polite"
            className={`min-h-[18px] text-xs ${
              validation.ok ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {info.reason
              ? info.reason
              : validation.ok && validation.amount !== undefined
              ? `${fmtPi(validation.amount)} Pi — ${(
                  (validation.amount / asset.target) *
                  100
                ).toFixed(2)}% of this project's funding target.`
              : validation.error}
          </div>
        </div>

        {/* Action Prompt & Buttons */}
        {info.reason ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] w-full rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
          >
            Close
          </button>
        ) : isDemo ? (
          !verifiedUser ? (
            <div className="flex flex-col gap-2">
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                Connect your simulated Demo Wallet (starts with 500 Pi) to test investing in this{' '}
                {asset.country} asset.
              </div>
              <button
                type="button"
                onClick={onConnect}
                className="min-h-[42px] w-full rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] hover:opacity-90 cursor-pointer"
              >
                Connect Demo Pi Wallet (+500 Pi)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] w-full rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                Web Demo Mode: simulated investment with no real Pi transfer.
              </div>
              <button
                type="button"
                disabled={!validation.ok || stakeInProgress}
                onClick={() => onConfirmStake(amountRaw)}
                className="min-h-[42px] w-full rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                Confirm Demo Investment
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] w-full rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )
        ) : !sdkAvailable ? (
          <div className="flex flex-col gap-2">
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
              {isTestnet
                ? 'Pi Testnet SDK requires Pi Browser or Pi Developer Sandbox (sandbox.minepi.com). Open this URL inside Pi Browser / Sandbox, or preview in Web Demo Mode.'
                : 'Pi SDK unavailable here. Retry loading it or open apppiciviclegacy0989.pinet.com inside Pi Browser.'}
            </div>
            <button
              type="button"
              onClick={onRetrySdk}
              className="min-h-[42px] w-full rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] cursor-pointer"
            >
              Retry Pi SDK
            </button>
            <a
              href={isTestnet ? TESTNET_APP_URL : MAINNET_APP_URL}
              className="min-h-[40px] flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-[#04130d]"
            >
              {isTestnet ? 'Open Testnet URL (?network=testnet)' : 'Open Mainnet (piciviclegacy0989)'}
            </a>
            {onSwitchToDemo && (
              <button
                type="button"
                onClick={onSwitchToDemo}
                className="min-h-[40px] w-full rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
              >
                Switch to Web Demo (Simulated)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] w-full rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : !verifiedUser ? (
          <div className="flex flex-col gap-2">
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
              Connect your Pi Wallet to continue. Your selected project and amount are preserved.
            </div>
            <button
              type="button"
              onClick={onConnect}
              className="min-h-[42px] w-full rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] cursor-pointer"
            >
              Connect Pi Wallet
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] w-full rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {!verifiedUser.serverVerified && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                Confirming your Pi identity with the backend server. Tapping pay waits
                automatically until verified.
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] w-2/5 rounded-xl border border-violet-300/25 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!validation.ok || stakeInProgress}
                onClick={() => onConfirmStake(amountRaw)}
                className="min-h-[42px] w-3/5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {stakeInProgress
                  ? stakeStatusText || 'Processing...'
                  : isTestnet
                  ? 'Confirm & Pay Test-Pi (Sandbox)'
                  : 'Confirm & Pay with Pi'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface AdBroadcastModalProps {
  asset: CivicAsset | null;
  secondsRemaining: number;
  onCancel: () => void;
}

export const AdBroadcastModal: React.FC<AdBroadcastModalProps> = ({
  asset,
  secondsRemaining,
  onCancel,
}) => {
  useEffect(() => {
    if (!asset) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [asset, onCancel]);

  if (!asset) return null;

  const ad = asset.ad || { title: asset.title, text: '', pool: 0 };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-amber-400 bg-[#181033] p-6 text-center shadow-2xl flex flex-col gap-3.5">
        <div className="text-xs font-bold text-amber-300">
          Sponsored PiNet Civic Outreach Broadcast
        </div>
        <h3 id="adModalTitle" className="font-display text-lg font-extrabold text-white">
          {ad.title || asset.title}
        </h3>
        <p className="text-sm text-slate-200">
          {ad.text ? `${ad.text} — ` : ''}Official campaign for {asset.country} inviting global
          citizens &amp; youth onto Pi Network KYC.
        </p>
        <p className="rounded-lg border border-sky-400/25 bg-sky-950/30 px-3 py-2 text-[11px] text-sky-200">
          Daily rewards accrue safely in <strong>Project Escrow</strong> and unlock to your
          Available Balance at <strong>100% funded</strong>.
        </p>
        <div className="py-2 font-mono-num text-2xl font-extrabold text-amber-300">
          {secondsRemaining}s remaining...
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] rounded-xl border border-violet-300/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

interface DemoEmailModalProps {
  open: boolean;
  currentEmail: string;
  onClose: () => void;
  onApplyEmail: (email: string) => void;
}

const DEMO_EMAIL_PRESETS = [
  { label: 'Rwanda (Default)', email: 'duseismael_demo@picivic.demo' },
  { label: 'Tanzania (.tz)', email: 'amina_tz@kilimo.tz' },
  { label: 'Kenya (.ke)', email: 'otieno_ke@nairobi.ke' },
];

export const DemoEmailModal: React.FC<DemoEmailModalProps> = ({
  open,
  currentEmail,
  onClose,
  onApplyEmail,
}) => {
  const [emailInput, setEmailInput] = useState(currentEmail);

  useEffect(() => {
    if (open) setEmailInput(currentEmail);
  }, [open, currentEmail]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const isValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailInput.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onApplyEmail(emailInput.trim().toLowerCase());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demoEmailModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[440px] rounded-2xl border border-amber-400 bg-[#181033] p-5 shadow-2xl flex flex-col gap-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-amber-300">
              Web Demo Sign-In Identity
            </div>
            <h3 id="demoEmailModalTitle" className="mt-0.5 font-display text-lg font-extrabold text-white">
              Inspect Demo Email &amp; Country
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          In Web Demo Mode, PiCivic Legacy inspects your active Demo email to derive your Pioneer
          session (<span className="font-semibold text-white">@username</span>), auto-select your
          default home country first, and attribute Demo Stake transactions.
        </p>

        <div className="flex flex-wrap gap-1.5">
          {DEMO_EMAIL_PRESETS.map((preset) => (
            <button
              key={preset.email}
              type="button"
              onClick={() => setEmailInput(preset.email)}
              className="min-h-[34px] rounded-lg border border-violet-300/25 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="demoEmailInput" className="text-xs font-bold text-violet-100">
            Demo Email Address
          </label>
          <input
            id="demoEmailInput"
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="name@example.rw"
            className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
          {!isValid && (
            <span className="text-xs text-rose-300">Enter a valid email address.</span>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] w-2/5 rounded-xl border border-violet-300/25 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid}
            className="min-h-[40px] w-3/5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            Apply Demo Email
          </button>
        </div>
      </form>
    </div>
  );
};

