import React, { useMemo, useState } from 'react';
import type { ProjectDoc } from '../types/civic';
import { DEFAULT_PROJECT_DOCS } from '../data/seedData';
import { parseDocBlocks, parseInlineTokens } from '../utils/docParser';

interface WhitepaperTabProps {
  onGoHome: () => void;
}

const InlineFormattedText: React.FC<{ text: string }> = ({ text }) => {
  const tokens = parseInlineTokens(text);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.kind === 'bold') {
          return (
            <strong key={i} className="font-bold text-[#1b1530]">
              {tok.text}
            </strong>
          );
        }
        if (tok.kind === 'link') {
          return (
            <React.Fragment key={i}>
              <a
                href={tok.url}
                rel="noopener noreferrer"
                className="font-semibold text-[#5b21b6] underline decoration-[#5b21b6]/45 underline-offset-2 hover:text-[#2e1065]"
              >
                {tok.url}
              </a>
              {tok.trailing}
            </React.Fragment>
          );
        }
        return <React.Fragment key={i}>{tok.text}</React.Fragment>;
      })}
    </>
  );
};

export const WhitepaperTab: React.FC<WhitepaperTabProps> = ({ onGoHome }) => {
  const [selectedDocIndex, setSelectedDocIndex] = useState<number | null>(null);

  const docs: ProjectDoc[] = useMemo(() => {
    if (
      typeof window !== 'undefined' &&
      Array.isArray(window.PICIVIC_DOCS) &&
      window.PICIVIC_DOCS.length > 0
    ) {
      return window.PICIVIC_DOCS;
    }
    return DEFAULT_PROJECT_DOCS;
  }, []);

  const activeDoc = selectedDocIndex !== null ? docs[selectedDocIndex] || null : null;
  const parsedBlocks = useMemo(
    () => (activeDoc ? parseDocBlocks(activeDoc.text) : []),
    [activeDoc]
  );

  if (activeDoc && selectedDocIndex !== null) {
    const hasPrev = selectedDocIndex > 0;
    const hasNext = selectedDocIndex < docs.length - 1;

    return (
      <div className="panel-enter flex flex-col gap-4">
        <div className="mx-auto flex w-full max-w-[840px] flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDocIndex(null)}
            className="min-h-[38px] rounded-xl border border-violet-300/25 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            &larr; Back to Overview
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDocIndex(null);
              onGoHome();
            }}
            className="min-h-[38px] rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-3.5 py-1.5 text-xs font-extrabold text-[#090614] hover:opacity-90 cursor-pointer"
          >
            Back to Home Page
          </button>
          <div className="flex-1" />
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => setSelectedDocIndex(selectedDocIndex - 1)}
            className="min-h-[38px] rounded-xl border border-violet-300/25 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            Previous Doc
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => setSelectedDocIndex(selectedDocIndex + 1)}
            className="min-h-[38px] rounded-xl border border-violet-300/25 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            Next Doc
          </button>
        </div>

        <article className="mx-auto w-full max-w-[840px] rounded-md border-t-[6px] border-amber-500 bg-[#fbf8f1] px-6 py-8 text-[#1b1530] shadow-2xl sm:px-12 sm:py-11 font-serif">
          <div className="border-b border-[#e5dcc6] pb-2.5 text-[11px] font-sans font-bold tracking-wider text-[#92610a] uppercase">
            PiCivic Legacy · {activeDoc.category}
          </div>
          <h1 className="mt-4 text-2xl font-bold leading-snug text-[#2e1065] sm:text-[29px]">
            {activeDoc.title}
          </h1>
          {activeDoc.subtitle && (
            <p className="mt-1.5 text-base italic text-[#4c3a7a]">{activeDoc.subtitle}</p>
          )}
          <div className="mt-1.5 font-sans text-xs text-[#6b6280]">
            {activeDoc.author} · {activeDoc.date}
          </div>

          <div className="mt-6 space-y-3.5 text-[15.5px] leading-[1.72]">
            {parsedBlocks.map((block, idx) => {
              if (block.type === 'hr') {
                return <hr key={idx} className="my-6 border-t border-[#e5dcc6]" />;
              }
              if (block.type === 'h1') {
                return (
                  <h2
                    key={idx}
                    className="mt-7 border-b-2 border-[#f0d28a] pb-1.5 text-[21px] font-bold text-[#2e1065]"
                  >
                    <InlineFormattedText text={block.text} />
                  </h2>
                );
              }
              if (block.type === 'h2') {
                return (
                  <h3 key={idx} className="mt-5 text-[17.5px] font-bold text-[#3b0764]">
                    <InlineFormattedText text={block.text} />
                  </h3>
                );
              }
              if (block.type === 'h3') {
                return (
                  <h4 key={idx} className="mt-4 text-[16px] font-bold text-[#4c1d95]">
                    <InlineFormattedText text={block.text} />
                  </h4>
                );
              }
              if (block.type === 'blockquote') {
                return (
                  <blockquote
                    key={idx}
                    className="my-4 rounded-r-md border-l-4 border-[#f59e0b] bg-[#fff4d6] px-4 py-3 text-[15px] text-[#352a54] space-y-1.5"
                  >
                    {block.lines.map((line, lIdx) => (
                      <p key={lIdx}>
                        <InlineFormattedText text={line} />
                      </p>
                    ))}
                  </blockquote>
                );
              }
              if (block.type === 'ul') {
                return (
                  <ul key={idx} className="list-disc space-y-1.5 pl-6">
                    {block.items.map((item, lIdx) => (
                      <li key={lIdx}>
                        <InlineFormattedText text={item} />
                      </li>
                    ))}
                  </ul>
                );
              }
              if (block.type === 'ol') {
                return (
                  <ol key={idx} className="list-decimal space-y-1.5 pl-6">
                    {block.items.map((item, lIdx) => (
                      <li key={lIdx}>
                        <InlineFormattedText text={item} />
                      </li>
                    ))}
                  </ol>
                );
              }
              if (block.type === 'table') {
                return (
                  <div
                    key={idx}
                    className="my-4 overflow-x-auto rounded border border-[#e5dcc6] bg-white/70"
                  >
                    <table className="w-full border-collapse text-left font-sans text-[13.5px]">
                      {block.headers.length > 0 && (
                        <thead>
                          <tr className="border-b-2 border-[#e5dcc6] bg-[#f6ecd2] text-[#2e1065]">
                            {block.headers.map((h, hIdx) => (
                              <th key={hIdx} className="px-3.5 py-2.5 font-bold">
                                <InlineFormattedText text={h} />
                              </th>
                            ))}
                          </tr>
                        </thead>
                      )}
                      <tbody className="divide-y divide-[#ede4cf]">
                        {block.rows.map((row, rIdx) => (
                          <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-[#faf4e4]/60' : ''}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-3.5 py-2.5 align-top ${
                                  block.headers.length === 0 && cIdx === 0
                                    ? 'font-bold text-[#2e1065] whitespace-nowrap bg-[#f8f0dc]/70 w-[210px]'
                                    : 'text-[#1b1530]'
                                }`}
                              >
                                <InlineFormattedText text={cell} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              }
              return (
                <p key={idx}>
                  <InlineFormattedText text={block.text} />
                </p>
              );
            })}
          </div>

          <footer className="mt-8 border-t border-[#e5dcc6] pt-3 text-center font-sans text-xs text-[#6b6280]">
            PiCivic Legacy · Citizen Inclusion to Finance &amp; Generational Wealth · Founder:
            Ismaël Dusengimana (@duseismael)
          </footer>
        </article>
      </div>
    );
  }

  return (
    <div className="panel-enter flex flex-col gap-5">
      <div className="rounded-2xl border border-violet-300/20 bg-gradient-to-br from-[#2b105c] to-[#150e2b] p-5">
        <div className="text-xs font-bold text-amber-300">
          Concept Note, Fiscal Architecture &amp; Privacy Governance
        </div>
        <h2 className="mt-1 font-display text-xl font-extrabold text-white">
          PiCivic Legacy Whitepaper, Privacy &amp; Governance Charter
        </h2>
        <p className="mt-1.5 text-sm text-violet-100/85">
          Understand the intended economic model, Pi Authentication (1-person-1-vote), server-side
          payment security, household vault protection, and the boundaries between Mainnet and Web
          Demo.
        </p>
      </div>

      <article className="rounded-2xl border border-violet-300/20 bg-[#150e2b] p-6 flex flex-col gap-4">
        <h3 className="font-display text-base font-bold text-amber-300">
          1. Concept Note &amp; Vision
        </h3>
        <p className="text-sm text-slate-200 leading-relaxed">
          Many developing economies rely on foreign borrowing to build essential public
          infrastructure. <strong className="text-white">PiCivic Legacy</strong> explores a
          participatory alternative: suitable, revenue-generating public projects across Rwanda,
          Tanzania, and Kenya are published transparently so citizens can co-fund them with Pi. The
          intended outcome is wider citizen inclusion and reduced reliance on external high-interest
          debt.
        </p>

        <h3 className="font-display text-base font-bold text-amber-300">
          2. Core Governance, Pi Auth &amp; Payment Security
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-200">
          <li>
            <strong className="text-white">One Pioneer, One Vote:</strong> Voting requires an
            authenticated Pi session; each Pioneer can vote once per budget line.
          </li>
          <li>
            <strong className="text-white">Server-Side Payment Security:</strong> All Mainnet
            payments are verified by the backend against project targets, minimum investment rules,
            per-citizen equity caps (max 25% of target), and the 100% funding hard-lock.
          </li>
          <li>
            <strong className="text-white">Household Vault Protection:</strong> Registered heirs,
            declared skills, and inheritance shares (total up to 100%) remain private to the
            authenticated owner account.
          </li>
        </ul>

        <h3 className="font-display text-base font-bold text-amber-300">
          3. Mainnet vs. Web Demo &amp; Important Limits
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-200">
          <li>
            <strong className="text-white">Pi Mainnet (Live):</strong> Automatically activates inside
            Pi Browser on production domains with real Pi Authentication and Pi Wallet payments.
          </li>
          <li>
            <strong className="text-white">Interactive Demo Fallback:</strong> Automatically activates
            in standard web browsers so evaluators can test wallet sign-in, staking, 5-second ad
            check-ins, yield calculations, and ledger entries without errors.
          </li>
          <li>
            <strong className="text-white">No Guaranteed Returns:</strong> Yield rates are
            sponsor-declared projections, and priority shortlisting does not guarantee employment.
          </li>
        </ul>

        <div className="pt-2">
          <a
            href="privacy.html"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-5 py-2.5 text-xs font-extrabold text-[#090614] hover:opacity-90"
          >
            Read Full Privacy Policy &amp; Terms of Service &rarr;
          </a>
        </div>
      </article>

      <div className="rounded-2xl border border-amber-500/35 bg-[#150e2b] p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-amber-300">
              Project Documents Library
            </h3>
            <p className="mt-0.5 text-sm text-slate-300">
              Executive Dossier, System Blueprint, and Core Team whitepapers loaded from{' '}
              <code className="font-mono-num text-amber-200">documents.js</code>. Open any document
              in a clean PDF-style paper reader.
            </p>
          </div>
          <span className="text-xs font-semibold text-violet-200/80 tabular-nums">
            {docs.length} Document{docs.length === 1 ? '' : 's'} Available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {docs.map((doc, idx) => {
            const readMins = Math.max(1, Math.round(doc.text.split(/\s+/).length / 200));
            return (
              <div
                key={doc.id || doc.title}
                className="flex flex-col justify-between gap-4 rounded-xl border border-violet-300/20 bg-[#0d081c] p-5 transition-colors hover:border-amber-400/45"
              >
                <div>
                  <div className="text-xs text-amber-300 font-semibold">
                    {doc.category} · {readMins} min read
                  </div>
                  <h4 className="mt-1.5 font-display text-base font-extrabold text-white">
                    {doc.title}
                  </h4>
                  {doc.subtitle && (
                    <p className="mt-0.5 text-xs italic text-violet-200/80">{doc.subtitle}</p>
                  )}
                  <p className="mt-2 text-xs text-slate-300 leading-relaxed">{doc.summary}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">{doc.author}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedDocIndex(idx)}
                    className="min-h-[38px] rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#090614] hover:opacity-90 cursor-pointer"
                  >
                    Read Document
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
