/* ==========================================================================
   PiCivic Legacy — DOCUMENTS LIBRARY  (documents.js)
   --------------------------------------------------------------------------
   Documents written here appear automatically in:
   Whitepaper & Rules  ->  Project Documents Library.

   HOW TO ADD A NEW DOCUMENT (from Notepad):
   1. Copy one whole block  { id: ..., text: String.raw`...` },  below.
   2. Paste it before the closing  ];  at the bottom. Change id/title/etc.
   3. Paste your Notepad text between the two backticks of  text: String.raw`   `
   4. Save the file and redeploy. Done.

   IMPORTANT: do NOT type the backtick character ( ` ) or ${ inside text.
   ========================================================================== */

window.PICIVIC_DOCS = [

  {
    id: "executive-dossier",
    category: "Executive Dossier & Economic Whitepaper",
    title: "PiCivic Legacy — Citizen Inclusion to Finance & Generational Wealth",
    subtitle: "Replacing Sovereign Foreign Debt with Irrevocable, Citizen-Owned Civic Equity on Pi Network",
    author: "Ismaël Dusengimana (@duseismael)",
    date: "Pi Next Hackathon 2026",
    summary: "Macroeconomic thesis, Sovereign Treasury Wallet architecture, open global cross-border investment access, Irrevocable Civic Legacy principle, and anti-corruption circular economy impact.",
    text: String.raw`
| Founder & Lead Architect | Ismaël Dusengimana (Pi Pioneer: @duseismael) |
| Live Mainnet App URL | https://apppiciviclegacy0989.pinet.com |
| Testnet Hackathon Mode | https://dusengimana.github.io/?network=testnet (Pi Sandbox: true) |
| Unified Backend & GitHub | https://dusengimana-github-io.onrender.com · https://github.com/DUSENGIMANA/dusengimana.github.io |
| Evaluation Window | Pi Next Hackathon 2026 (Midpoint Verified -> Final Submission 2027) |

# 1. Executive Thesis: Ending the Sovereign Foreign Debt Trap

Across developing and emerging economies worldwide, vital public infrastructure—hydropower dams, solar mini-grids, clean water stations, mineral refineries, agro-processing hubs, and railways—is routinely financed through high-interest foreign debt. Citizens never own a stake in those public assets, yet spend generations repaying external loans through higher taxation, currency erosion, and constrained public services.

Simultaneously, over 60 million Pioneers hold Pi digital assets and seek verifiable, real-world economic productivity rather than speculative churn. **PiCivic Legacy** bridges sovereign infrastructure delivery and citizen inclusion: instead of consuming Pi on depreciating purchases, KYC-verified Pioneers commit Pi directly into KYB-verified national and cross-border public infrastructure, locking in **Irrevocable Civic Legacy Principal** that builds lasting physical capital and pays recurring monthly dividends across generations.

> **The Irrevocable Civic Legacy Principle ("Legacy Is Never Withdrawn")**
> When a Pioneer stakes Pi into a railway corridor, power grid, or water station, the physical road or dam cannot be dismantled and sold off—nor can its core equity be drained back out in short-term speculation. The committed Principal remains permanently locked as **Irrevocable Civic Legacy Equity**. Every month, commercial operations (electricity tariffs, freight tolls, metered water sales) generate net cash flow distributed directly to co-investing Pioneers as a reliable **Monthly Civic Dividend**, functioning like a lifelong household salary passed to verified heirs.

# 2. Global Open Investment Access & Cross-Border Corridors

Unlike closed national funds restricted by local borders, **PiCivic Legacy establishes open global capital participation**:

- **KYC Auto-Detection Without Border Lock:** Upon connecting via Pi Authentication, Pioneers automatically land on their verified home country pipeline first (e.g., Rwanda, Tanzania, Kenya, or the United States), while retaining one-click access to browse and co-invest in verified sovereign projects anywhere in the world.
- **Diversified Household Wealth Across Nations:** A Pioneer residing in Kigali can build diversified civic equity spanning Rwanda's rural solar mini-grids, East African cross-border rail, and large clean-energy grids in the United States—anchored in Pi Coin.
- **Shared Cross-Border Corridors:** Regional arteries like the **Uganda–Rwanda–DRC Electric Rail Freight Corridor** accept direct co-funding from citizens across every participating nation and worldwide Pioneers alike.

# 3. Direct Sovereign Treasury Settlement & KYB Verification

**PiCivic Legacy never confiscates or pools national infrastructure funds in a private developer wallet.** Through the dedicated **Government / Ministry Portal**:

1. Participating governments and ministries complete Pi **Know-Your-Business (KYB)** identity verification and register their dedicated **Sovereign Treasury Pi Wallet** (G...).
2. When citizens stake Pi into an approved project, funds settle directly toward that project's designated **Country Treasury Wallet**—enabling direct fiscal mobilization without intermediaries.
3. Ministries must disclose supervising engineering authorities, target capital, revenue recovery mechanisms, anti-monopoly investor caps, and complete workforce payroll tiers prior to public ballot opening.

# 4. Eliminating Ghost Workers & Corrupt Inflated Budgets

Traditional public procurement suffers from inflated budgets and non-existent "ghost workers" charged to taxpayers. PiCivic Legacy introduces **Full-Stack Radical Workforce Transparency**:

- Every registered project publishes its **Verified Workforce & Payroll Roster** on-chain and in the Priority Recruitment Board—visible from Lead Civil Engineers and Site Supervisors down to skilled Technicians, Masons (*Umuyede*), and Daily Laborers (*Nyakabyizi*).
- Wages (Pi/month or daily rates) tie directly to real KYC-verified Pioneer identities and verified family beneficiaries, ensuring funds reach actual workers rather than ghost payrolls.

# 5. Stakeholder Impact & Circular Pi Economy

| Stakeholder | Immediate Benefit | Generational Impact |
|---|---|---|
| Citizen Pioneers & Youth | Micro-investment access from 4–10 Pi, escrowed social broadcast rewards, and priority job placement for self or registered heirs. | Permanent ownership of revenue-generating assets paying lifelong monthly Pi dividends transferable to Digital-ID-verified heirs. |
| Sovereign Governments | Zero-debt capital formation settled directly to official Ministry Treasury Wallets, validated by transparent citizen voting. | Higher infrastructure completion, eliminated ghost-worker leakage, and citizen alignment around national development. |
| Pi Network Ecosystem | Deep long-term utility sink locking Pi into physical infrastructure, plus daily organic internet social onboarding for non-KYC youth. | Transforms Pi into the global benchmark currency for sovereign infrastructure finance and circular household wealth. |

---

**Authored by:** Ismaël Dusengimana (@duseismael) — Founder & Lead Architect, PiCivic Legacy.
`
  },

  {
    id: "system-blueprint",
    category: "System Architecture & Operational Engine",
    title: "PiCivic Legacy: Complete 6-Stage Civic Lifecycle & Escrow Rules",
    subtitle: "Technical Blueprint: Portal Role Separation, Ad-Escrow Flywheel, Inheritance Splitting & Merit Placement",
    author: "Ismaël Dusengimana (@duseismael)",
    date: "Pi Next Hackathon 2026",
    summary: "Role-separated Pioneer vs. Government Portals, 3-day budget ballots, anti-monopoly 25% caps, Ad Escrow unlock at 100% funded, and Digital-ID inheritance activation/revocation.",
    text: String.raw`
**Live Mainnet Interface:** https://apppiciviclegacy0989.pinet.com

# 1. Clean Role-Separated Experience: Pioneer Portal vs. Government Portal

Ordinary citizens opening PiCivic Legacy should not be overwhelmed by ministry administrative forms. The platform cleanly separates access through the header **Portal Switcher**:

- **Pioneer Citizen Portal (Default):** Pioneers connect with one tap ("Connect Pi Wallet"), land straight into citizen budget voting, cross-border asset investing, daily social broadcast check-ins, monthly dividend tracking, and family heritage planning.
- **Government / Ministry Portal (Dropdown Selection):** Reserved for verified state agencies to publish KYB credentials, bind official Sovereign Treasury Wallets, declare revenue recovery models, and submit projects together with their promotional broadcast campaigns.

# 2. The Six Sequential State Transitions

## Stage 1 — Sovereign Registration -> Budget Vote
Once a KYB-verified ministry publishes a project, supervising agency, target budget, min/max anti-monopoly caps, revenue model, and daily ad pool, the proposal immediately enters **Budget Vote** for its citizen voting window (default 3 days).

## Stage 2 — 1-Pioneer-1-Vote Ballot -> Citizen Approval or State Tax Return
Verified Pioneers cast one immutable vote per budget line:
- **Citizen Pi Funding:** Majority vote moves the infrastructure asset and its daily broadcast campaign directly into the **Civic Assets Marketplace** for open citizen co-funding.
- **State Tax Budget:** Non-commercial public duties (e.g., public teacher salaries, vulnerable household safety nets) return cleanly to traditional tax administration with full public record transparency.

## Stage 3 — Anti-Monopoly Asset Marketplace & Hard-Lock at 100%
- Every project enforces a strict **Anti-Monopoly Maximum Cap** (up to 25% of total target capital per citizen), ensuring broad community co-ownership across at least four or more Pioneers—and hundreds of ordinary households on national projects.
- The instant raised funds hit **100% of Target**, contributions hard-lock permanently, the project transitions from active fundraising into **100% Funded · Operational Portfolio**, and capital locks as Irrevocable Legacy.

## Stage 4 — External Social Ads & Strict Escrow Release at 100% Funded
While an approved project is still fundraising (<100%):
1. Investors and promoters run a daily **5-second Sponsored Broadcast Check-In** paired with external social & open-internet outreach links (PiNet Share), inviting non-Pi youth and citizens globally to onboard onto Pi Network and complete KYC.
2. Daily ad shares (Sponsor Daily Pool / Active Check-Ins) are calculated daily—but **held safely in Project Escrow**, NOT withdrawn daily while funding remains incomplete.
3. The exact moment the project hits **100% Funded**, the promotional ad campaign closes automatically AND **all Escrowed Ad Bonuses unlock immediately into the Pioneer's Available Balance** for withdrawal or compounding reinvestment into new projects!

## Stage 5 — Monthly Civic Dividend Cadence ("Monthly Salary") & Reinvestment
Operational infrastructure calculates continuous daily yield accrual (Principal × APY / 365) and distributes net operational returns on a **monthly payout schedule**. Pioneers can withdraw available yield to their personal Pi Wallet or click **Reinvest Available Balance** to compound directly into newly approved global assets.

## Stage 6 — Digital-ID Household Heritage Vault, Active Gifts & Revocation
Every Pioneer begins holding **100%** of their legacy ownership and can partition shares cleanly across registered beneficiaries:
- **Family Heirs & Friends:** Designate Spouse, Daughter, Son, Next of Kin, or a trusted **Friend / Legacy Gift**, capturing Skills/Qualifications, **National / Digital ID**, **Beneficiary Pi Wallet Address**, and **Legal Proof Document Ref** (e.g., *Attestation de naissance*, *Marriage Certificate*, or *Legacy Gift Deed*).
- **Activate Live Split or Revoke Anytime:** The owner can toggle **Active Monthly Transfer** so an heir's percentage routes to their wallet immediately as an active income gift, or **Revoke / Remove** a beneficiary in the event of passing or breach—automatically returning that percentage back to the owner's 100% base.

# 3. Priority Merit Recruitment & *Umuyede / Nyakabyizi* Ledger

When project capital fills, construction and operations priority goes to verified investors and their registered heirs:
- Qualified Pioneers or heirs accept open roles directly on the **Priority Citizen Recruitment Board** (displaying transparent monthly/daily Pi compensation).
- Non-technical investors seamlessly nominate a qualified family member from their Household Heritage Vault for engineering, supervisory, skilled mason (*Umuyede*), or daily labor (*Nyakabyizi*) roles—turning capital ownership into real household income across every skill level.
`
  },

  {
    id: "mainnet-compliance-evidence",
    category: "Core Team Compliance & Mainnet Evidence",
    title: "Pi Mainnet Verification, Security Model & Core Team Roadmap",
    subtitle: "Live Production Proof (TxID: 8c8f02932c...), Server Security Audit & Legal Governance",
    author: "Ismaël Dusengimana (@duseismael)",
    date: "Pi Next Hackathon 2026",
    summary: "Documented Mainnet Pi payment execution on apppiciviclegacy0989.pinet.com, token/amount verification guarantees, Demo vs. Mainnet separation, and sovereign rollout milestones.",
    text: String.raw`
| Verified Mainnet Host | https://apppiciviclegacy0989.pinet.com (piciviclegacy0989.pinet.com) |
| Hackathon Testnet URL | https://dusengimana.github.io/?network=testnet (sandbox.minepi.com compatible) |
| Unified API & Repo | https://dusengimana-github-io.onrender.com · https://dusengimana.github.io |
| Confirmed On-Chain Stake | 5.00 Pi (+ 0.01 Pi Network Fee) -> Nyamagabe Solar Mini-Grid Phase I |
| Verified Pioneer Identity | @duseismael (MAINNET · Server Verified) |
| Recorded Blockchain TxID | 8c8f02932c... (Settled directly via Pi Wallet Mainnet) |

# 1. Live Pi Mainnet Verification Milestone

PiCivic Legacy is not merely a static slide concept—it has already executed real end-to-end **Pi Mainnet authentication and blockchain settlement** inside Pi Browser:

- **Authenticated Pioneer Session:** Real Pi SDK v2.0 authentication verified @duseismael server-side via /me Bearer validation on our production origin.
- **Completed Mainnet Payment Flow:** Our server approval (/api/payments/approve) and completion (/api/payments/complete) callbacks verified project caps, approved the 5.0 Pi payment to destination address GCHL4...W63QL, received blockchain TxID 8c8f02932c..., and posted the verified entry directly into the real-time Wallet Ledger.
- **Automatic Recovery Protection:** Our onIncompletePaymentFound handler recovers interrupted transactions automatically so citizens never lose Pi due to mobile network drops.

# 2. Full Mainnet, Required Testnet App & Web Demo Isolation

To fulfill Pi Next Hackathon rules requiring active **Testnet** verification alongside Mainnet readiness from a single unified GitHub repository and Render backend:

- **Pi Mainnet (*.pinet.com / apppiciviclegacy0989.pinet.com):** Mainnet mode engages automatically (sandbox: false), waking the verification backend before Pi.createPayment() and enforcing strict server verification before updating equity balances.
- **Pi Testnet (Hackathon Sandbox · ?network=testnet / sandbox.minepi.com):** Activates Pi SDK v2.0 with sandbox: true and tags API requests with network: TESTNET, keeping Test-Pi storage and ledger records strictly isolated from Mainnet balances.
- **Standard Desktop / Mobile Browsers (Demo Fallback):** Automatically runs in clearly badged **Web Demo Mode** with pre-funded simulated Pi so Hackathon judges can walk through country switching (including US, Rwanda, Tanzania, Kenya, cross-border rail corridors), ad escrow accumulation, 100% escrow release, Digital-ID heir splitting, and merit job acceptance without touching real Pi. Zero Mainnet Pi is ever simulated or falsified.

# 3. Privacy & Sovereign Legal Compliance

1. **Zero Token Storage Abuse:** Pi access tokens stay strictly in ephemeral memory—never written to localStorage or cookies.
2. **Private Family Vaults:** Beneficiary National/Digital IDs, target wallets, and birth/legacy document references remain visible exclusively to the authenticated Pioneer session owner.
3. **Clear Yield & Employment Disclosures:** Sponsor-declared project yields (APY %) represent transparent economic projections tied to asset performance; legal enforceability of inheritance deeds follows respective national civil statutes alongside Pi ecosystem rules.

> **Final Phase Engineering Commitments (Core Team Partnership Track)**
> Ahead of full multi-country deployment, our roadmap delivers: (1) Multi-signature Sovereign Ministry Treasury Wallets audited via Pi KYB, (2) Automated App-to-User (A2U) monthly dividend & Escrowed Ad batch settlement engine with PostgreSQL ledger finality, and (3) On-chain cryptographic verification of municipal *Nyakabyizi / Umuyede* payroll rosters across initial East African pilot districts.

**Full Privacy Policy & Terms:** https://apppiciviclegacy0989.pinet.com/privacy.html
`
  }

];
