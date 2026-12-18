import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldCheck, Wallet } from 'lucide-react';
import type { Heir, ShortlistRecord } from '../types/civic';
import type { PortfolioTotals } from '../utils/civicLogic';
import { getHeirTotal, r7, validateNewHeir } from '../utils/civicLogic';
import { HeritageBreakdownTable } from './HeritageBreakdownTable';

interface HeritageTabProps {
  activeCountry: string;
  hasSession: boolean;
  ownerKey: string | null;
  heirs: Heir[];
  shortlistRecords: ShortlistRecord[];
  totals: PortfolioTotals;
  onAddHeir: (heir: Omit<Heir, 'id'>) => void;
  onRemoveHeir: (heirId: string) => void;
  onToggleHeirTransfer: (heirId: string) => void;
  onAcceptRole: (index: number) => void;
  onNotify: (msg: string, type: 'info' | 'ok' | 'err') => void;
}

const WORKFORCE_TIERS = [
  'ALL',
  'Engineer / Lead',
  'Technician / Supervisor',
  'Mason (Umuyede)',
  'Daily Labor (Nyakabyizi)',
] as const;

export const HeritageTab: React.FC<HeritageTabProps> = ({
  activeCountry,
  hasSession,
  ownerKey,
  heirs,
  shortlistRecords,
  totals,
  onAddHeir,
  onRemoveHeir,
  onToggleHeirTransfer,
  onAcceptRole,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [rel, setRel] = useState<Heir['rel']>('Spouse');
  const [qual, setQual] = useState('');
  const [share, setShare] = useState('50');
  const [digitalId, setDigitalId] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [proofDoc, setProofDoc] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('ALL');

  const allocated = getHeirTotal(heirs);
  const countryShortlist = shortlistRecords
    .map((r, globalIdx) => ({ r, globalIdx }))
    .filter(({ r }) => {
      const countryOk = activeCountry === 'ALL' || r.country === activeCountry;
      const ownerOk = !r.owner || r.owner === ownerKey;
      const tierOk = tierFilter === 'ALL' || (r.tier || 'Engineer / Lead') === tierFilter;
      return countryOk && ownerOk && tierOk;
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericShare = Math.round(parseFloat(share) * 100) / 100;
    const err = validateNewHeir(name, qual, numericShare, heirs);
    if (err) {
      onNotify(err, 'err');
      return;
    }
    onAddHeir({
      name: name.trim(),
      rel,
      qual: qual.trim(),
      digitalId: digitalId.trim() || undefined,
      walletAddress: walletAddress.trim() || undefined,
      proofDoc: proofDoc.trim() || undefined,
      transferActive: false,
      share: numericShare,
    });
    setName('');
    setQual('');
    setDigitalId('');
    setWalletAddress('');
    setProofDoc('');
  };

  return (
    <div className="panel-enter flex flex-col gap-5">
      <div className="rounded-2xl border border-violet-300/20 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
        <div className="text-xs font-bold text-amber-300">
          Stage 5 · Generational Legacy Vault &amp; Anti-Corruption Workforce Ledger
        </div>
        <h2 className="mt-1 font-display text-xl font-extrabold text-white">
          Digital-ID Family Heirs, Legacy Gifts &amp; Priority Workforce Roster
        </h2>
        <p className="mt-1.5 text-sm text-violet-100/85">
          As the Pioneer owner, you hold <strong className="text-white">100%</strong> of your legacy
          and can split percentages with your spouse, children, next of kin, or trusted friends
          using Digital ID, Legal Proof (e.g., <em>Attestation de naissance</em>), and Pi Wallet
          addresses. Activate live yield splits or revoke beneficiaries anytime. Below, inspect open
          project payrolls down to every mason (<em>Umuyede</em>) and daily laborer (
          <em>Nyakabyizi</em>).
        </p>
      </div>

      {/* Register Beneficiary Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-violet-300/20 bg-[#150e2b] p-5 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-amber-300">
            1. Register Heir or Legacy Gift Recipient (Share from your {r7(100 - allocated)}%)
          </h3>
          <span className="text-xs font-semibold text-emerald-300 tabular-nums">
            Owner retains: {r7(100 - allocated)}%
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bName" className="text-xs font-bold text-violet-100">
              Beneficiary Full Name
            </label>
            <input
              id="bName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Keza Ketty Mireille"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bRel" className="text-xs font-bold text-violet-100">
              Relationship / Gift Type
            </label>
            <select
              id="bRel"
              value={rel}
              onChange={(e) => setRel(e.target.value as Heir['rel'])}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="Spouse">Spouse</option>
              <option value="Daughter">Daughter</option>
              <option value="Son">Son</option>
              <option value="Friend / Legacy Gift">Friend / Legacy Gift</option>
              <option value="Next of Kin">Next of Kin</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bShare" className="text-xs font-bold text-violet-100">
              Allocated Legacy Share (%)
            </label>
            <input
              id="bShare"
              type="number"
              min="0.01"
              max="100"
              step="any"
              value={share}
              onChange={(e) => setShare(e.target.value)}
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bQual" className="text-xs font-bold text-violet-100">
              Skills / Academic Qualification
            </label>
            <input
              id="bQual"
              value={qual}
              onChange={(e) => setQual(e.target.value)}
              placeholder="e.g., Electrical Technician / Mason / ICT"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bDigitalId" className="text-xs font-bold text-violet-100">
              National / Digital ID Ref
            </label>
            <input
              id="bDigitalId"
              value={digitalId}
              onChange={(e) => setDigitalId(e.target.value)}
              placeholder="e.g., 1199880012345678 / KYC-RW"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm font-mono-num text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bProofDoc" className="text-xs font-bold text-violet-100">
              Legal Proof Document Ref
            </label>
            <input
              id="bProofDoc"
              value={proofDoc}
              onChange={(e) => setProofDoc(e.target.value)}
              placeholder="e.g., Attestation de naissance / Gift Deed"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
            <label htmlFor="bWallet" className="text-xs font-bold text-violet-100">
              Beneficiary Pi Wallet Address (For live yield gift / inheritance transfers)
            </label>
            <input
              id="bWallet"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              placeholder="Optional: Beneficiary Pi Wallet public key (G...)"
              className="min-h-[42px] rounded-xl border border-violet-300/35 bg-[#090614] px-3 py-2 text-sm font-mono-num text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-5 py-2.5 text-xs font-extrabold text-[#090614] hover:opacity-90 cursor-pointer"
          >
            Register Beneficiary, Bind Digital ID &amp; Run Skill Match
          </button>
        </div>

        <div className="border-t border-violet-300/15 pt-3 text-sm text-slate-300">
          {!hasSession ? (
            <span className="text-slate-400">
              Connect your wallet to register and manage your heirs &amp; gift designations.
            </span>
          ) : heirs.length === 0 ? (
            <span className="text-slate-400">
              No beneficiaries designated yet — you retain 100% of all Legacy yields.
            </span>
          ) : (
            <div className="flex flex-col gap-2.5">
              {heirs.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0d081c] p-3"
                >
                  <div className="space-y-1 text-xs text-slate-200">
                    <div>
                      <strong className="text-white text-sm">{h.name}</strong> ({h.rel} ·{' '}
                      <span className="font-mono-num font-bold text-amber-300">{h.share}%</span>{' '}
                      Share) — Skill: {h.qual}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                      {h.digitalId && (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Digital ID: <code className="font-mono-num">{h.digitalId}</code>
                        </span>
                      )}
                      {h.proofDoc && (
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Proof: {h.proofDoc}
                        </span>
                      )}
                      {h.walletAddress && (
                        <span className="inline-flex items-center gap-1 text-amber-200">
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          Wallet:{' '}
                          <code className="font-mono-num">
                            {h.walletAddress.slice(0, 8)}...{h.walletAddress.slice(-4)}
                          </code>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleHeirTransfer(h.id)}
                      className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer ${
                        h.transferActive
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                      }`}
                    >
                      {h.transferActive ? 'Active Monthly Split ✓' : 'Activate Monthly Split'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveHeir(h.id)}
                      aria-label={`Revoke ${h.name}`}
                      className="min-h-[34px] rounded-lg border border-rose-400/35 bg-rose-950/30 px-3 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-950/50 cursor-pointer"
                    >
                      Revoke Heir
                    </button>
                  </div>
                </div>
              ))}
              <div className="pt-1 text-xs font-bold text-emerald-300 tabular-nums">
                Allocated to Heirs/Gifts: {allocated}% · Owner Retained Share: {r7(100 - allocated)}%
              </div>
            </div>
          )}
        </div>
      </form>

      {/* Live Yield Distribution */}
      <div className="rounded-2xl border border-amber-500/35 bg-[#150e2b] p-5 flex flex-col gap-3">
        <div className="text-xs font-bold text-amber-300">
          Live Yield Distribution: Pioneer &amp; Designated Heirs
        </div>
        <HeritageBreakdownTable hasSession={hasSession} heirs={heirs} totals={totals} />
      </div>

      {/* Priority Recruitment & Anti-Corruption Workforce Board */}
      <div className="rounded-2xl border border-sky-400/35 bg-[#150e2b] p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-sky-400">
              Anti-Ghost-Worker Transparency · Engineers to Nyakabyizi &amp; Umuyede
            </div>
            <h3 className="mt-0.5 font-display text-base font-extrabold text-white">
              Priority Citizen Recruitment &amp; Verified Workforce Roster (
              {activeCountry === 'ALL' ? 'Global' : activeCountry})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="tierFilterSelect" className="sr-only">
              Workforce Tier
            </label>
            <select
              id="tierFilterSelect"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="min-h-[36px] rounded-lg border border-violet-300/30 bg-[#090614] px-2.5 py-1 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
            >
              {WORKFORCE_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier === 'ALL' ? 'All Workforce Tiers' : tier}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-violet-300/20 bg-[#0d081c]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-violet-950/50 text-amber-300">
                <th className="px-3.5 py-2.5 font-bold">Worker / Candidate</th>
                <th className="px-3.5 py-2.5 font-bold">Workforce Tier</th>
                <th className="px-3.5 py-2.5 font-bold">Project</th>
                <th className="px-3.5 py-2.5 font-bold">Verified Role</th>
                <th className="px-3.5 py-2.5 font-bold">Verified Pay</th>
                <th className="px-3.5 py-2.5 font-bold">Action / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-violet-300/15">
              {countryShortlist.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3.5 py-6 text-center text-slate-400">
                    No workforce records for{' '}
                    {activeCountry === 'ALL' ? 'this filter' : activeCountry} yet.
                  </td>
                </tr>
              ) : (
                countryShortlist.map(({ r, globalIdx }) => (
                  <tr key={`${r.name}-${globalIdx}`} className="hover:bg-white/[0.03]">
                    <td className="px-3.5 py-2.5 font-bold text-white">{r.name}</td>
                    <td className="px-3.5 py-2.5 text-sky-300 font-semibold whitespace-nowrap">
                      {r.tier || 'Technician / Supervisor'}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-300">{r.project}</td>
                    <td className="px-3.5 py-2.5 text-amber-300 font-semibold">{r.role}</td>
                    <td className="px-3.5 py-2.5 font-mono-num text-emerald-300 whitespace-nowrap">
                      {r.salaryPi || 'Merit Scale'}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {r.accepted ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {r.status}
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-slate-300">{r.status}</span>
                          <button
                            type="button"
                            onClick={() => onAcceptRole(globalIdx)}
                            className="min-h-[30px] rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 px-2.5 py-1 text-[11px] font-extrabold text-[#090614] hover:opacity-90 cursor-pointer whitespace-nowrap"
                          >
                            Accept Role
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
