import type {
  BallotItem,
  CivicAsset,
  ProjectDoc,
  RegisteredCountry,
  ShortlistRecord,
} from '../types/civic';

export const DAY_MS = 86400000;

export const RWANDA_TREASURY_WALLET =
  'GCHL4IUC6JTVKMNA64RYQY3NQARHY5ANFOFEKAWYCFCGGPWTITIW63QL';
export const TANZANIA_TREASURY_WALLET =
  'GDZ7TZMINISTRYOFAGRIENERGYTREASURY88102PICIVICTZ9942A1';
export const KENYA_TREASURY_WALLET =
  'GKE9RAILWAYCOMMUTERSOVEREIGNTREASURY44019PICIVICKE7218B';
export const USA_TREASURY_WALLET =
  'GUS4DOEINFRASTRUCTURECLEANGRIDTREASURY77312PICIVICUS881C';

export const ZANZIBAR_TREASURY_WALLET =
  'GZN5REVGOVMARINEBLUEECONOMYTREASURY66214PICIVICZN519D';

export function createInitialCountries(): RegisteredCountry[] {
  return [
    {
      country: 'Rwanda',
      jurisdictionType: 'Sovereign Nation',
      ministry: 'Ministry of Infrastructure (MININFRA)',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      kybId: 'KYB-RW-MININFRA-01',
      kybVerified: true,
      status: 'Pi Core Team KYB Verified',
      announcedCount: 4,
      projects: [
        'Nyamagabe Solar Mini-Grid Phase I',
        'Southern Province Clean Water Kiosks',
        'Kigali Innovation District Fiber Ring',
        'Uganda–Rwanda–DRC Electric Rail Freight Corridor',
      ],
    },
    {
      country: 'United States',
      jurisdictionType: 'Sovereign Nation',
      ministry: 'U.S. Department of Energy — Grid Deployment Office',
      treasuryWallet: USA_TREASURY_WALLET,
      kybId: 'KYB-US-DOE-04',
      kybVerified: true,
      status: 'Pi Core Team KYB Verified',
      announcedCount: 2,
      projects: [
        'Midwest Clean Solar & HVDC Transmission Corridor',
        'Great Lakes Clean Hydrogen Electrolyzer Hub',
      ],
    },
    {
      country: 'Tanzania',
      jurisdictionType: 'Sovereign Nation',
      ministry: 'Ministry of Agriculture & Energy',
      treasuryWallet: TANZANIA_TREASURY_WALLET,
      kybId: 'KYB-TZ-MOAE-02',
      kybVerified: true,
      status: 'Pi Core Team KYB Verified',
      announcedCount: 2,
      projects: [
        'Morogoro Agro-Processing Hub',
        'Dodoma Solar Irrigation Grid',
      ],
    },
    {
      country: 'Kenya',
      jurisdictionType: 'Sovereign Nation',
      ministry: 'State Department for Transport',
      treasuryWallet: KENYA_TREASURY_WALLET,
      kybId: 'KYB-KE-SDOT-03',
      kybVerified: true,
      status: 'Pi Core Team KYB Verified',
      announcedCount: 2,
      projects: [
        'Regional Commuter Rail Feeder Hub',
        'Naivasha Geothermal Cold Chain',
      ],
    },
    {
      country: 'Zanzibar (Autonomous Island Territory)',
      jurisdictionType: 'Autonomous / Legal Territory',
      ministry: 'Revolutionary Government of Zanzibar — Blue Economy & Energy',
      treasuryWallet: ZANZIBAR_TREASURY_WALLET,
      kybId: 'KYB-ZNZ-AUTON-05',
      kybVerified: true,
      status: 'Pi Core Team KYB Verified',
      announcedCount: 1,
      projects: [
        'Pemba & Unguja Offshore Micro-Desalination & Solar Cold Port',
      ],
    },
  ];
}

export function createInitialBallots(now = Date.now()): BallotItem[] {
  return [
    {
      id: 'b1',
      country: 'Rwanda',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Energy',
      title: 'Nyamagabe Mini-Hydro & Solar Grid',
      supervisingAgency: 'Rwanda Energy Group (REG) & MININFRA',
      description:
        'Expands decentralized clean micro-hydro and solar distribution to 4,200 rural households and agricultural cooperatives in Nyamagabe.',
      docReference: 'MININFRA-2026-FS-019 · Rwanda Gazette Infrastructure Prospectus',
      revenueModel: 'Prepaid household & SME electricity tariffs metered on grid',
      jobRoles: 'Electrical Grid Engineers, Solar Technicians, Site Mechanics',
      budget: '45,000 Pi',
      targetPi: 45000,
      minStake: 5,
      maxCap: 500,
      apyPct: 11.5,
      status: 'VOTING',
      citizenVotes: 1380,
      stateVotes: 119,
      closesAt: now + 3 * DAY_MS,
      ad: {
        title: 'Clean power for Nyamagabe',
        text: 'Help fund a community mini-hydro and solar grid with a permanent legacy stake.',
        pool: 10,
      },
    },
    {
      id: 'b_rail',
      country: 'Rwanda',
      sharedCorridor: ['Rwanda', 'Uganda', 'DRC', 'Kenya'],
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Transport',
      title: 'Uganda–Rwanda–DRC Electric Rail Freight Corridor',
      supervisingAgency: 'East African Joint Railway Authority',
      revenueModel: 'Cross-border cargo freight tolls & passenger ticketing',
      jobRoles: 'Civil Engineers, Track Technicians, Masons (Umuyede), Daily Labor (Nyakabyizi)',
      budget: '120,000 Pi',
      targetPi: 120000,
      minStake: 10,
      maxCap: 1200,
      apyPct: 13.0,
      status: 'VOTING',
      citizenVotes: 2450,
      stateVotes: 185,
      closesAt: now + 3 * DAY_MS,
      ad: {
        title: 'Link East & Central Africa by Clean Rail',
        text: 'Cross-border rail corridor open for co-investment by Pioneers worldwide.',
        pool: 20,
      },
    },
    {
      id: 'b_us1',
      country: 'United States',
      treasuryWallet: USA_TREASURY_WALLET,
      sector: 'Energy',
      title: 'Midwest Clean Solar & HVDC Transmission Corridor',
      supervisingAgency: 'U.S. Department of Energy — Grid Deployment Office',
      revenueModel: 'Interstate wholesale clean transmission & balancing tariffs',
      jobRoles: 'HVDC Grid Engineers, Turbine Technicians, Field Crew',
      budget: '250,000 Pi',
      targetPi: 250000,
      minStake: 10,
      maxCap: 2500,
      apyPct: 10.5,
      status: 'CITIZEN_APPROVED',
      citizenVotes: 4120,
      stateVotes: 310,
      closesAt: now - 1 * DAY_MS,
      ad: {
        title: 'Co-Own Clean U.S. Grid Infrastructure',
        text: 'Global Pioneers can co-fund interstate clean HVDC transmission capacity.',
        pool: 25,
      },
    },
    {
      id: 'b2',
      country: 'Tanzania',
      treasuryWallet: TANZANIA_TREASURY_WALLET,
      sector: 'Agriculture',
      title: 'Morogoro Agro-Processing Hub',
      supervisingAgency: 'Tanzania Agricultural Development Agency',
      revenueModel: 'Crop milling, drying & cold-storage processing fees',
      jobRoles: 'Agronomy Engineers, Cold-Chain Operators, Daily Handlers',
      budget: '60,000 Pi',
      targetPi: 60000,
      minStake: 5,
      maxCap: 600,
      apyPct: 12,
      status: 'VOTING',
      citizenVotes: 1090,
      stateVotes: 60,
      closesAt: now + 3 * DAY_MS,
      ad: {
        title: 'Add value to Morogoro harvests',
        text: 'A processing hub so farmers keep more of the value of their crops.',
        pool: 10,
      },
    },
    {
      id: 'b3',
      country: 'Rwanda',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Water',
      title: 'Southern Province Clean Water Kiosks',
      supervisingAgency: 'Water & Sanitation Corporation (WASAC)',
      revenueModel: 'Automated metered clean-water kiosk tariffs',
      jobRoles: 'Water Quality Technicians, Pipe Fitters, Station Managers',
      budget: '300 Pi',
      targetPi: 300,
      minStake: 4,
      maxCap: 40,
      apyPct: 11,
      status: 'CITIZEN_APPROVED',
      citizenVotes: 2100,
      stateVotes: 240,
      closesAt: now - 4 * DAY_MS,
      ad: {
        title: 'Clean water, close to home',
        text: 'Fund community water kiosks across the Southern Province.',
        pool: 8.5,
      },
    },
    {
      id: 'b4',
      country: 'Kenya',
      treasuryWallet: KENYA_TREASURY_WALLET,
      sector: 'Transport',
      title: 'Regional Commuter Rail Feeder Hub',
      supervisingAgency: 'Kenya Railways Commuter Authority',
      revenueModel: 'Station transit fares & commuter retail bay leases',
      jobRoles: 'Transport Coordinators, Civil Technicians, Station Dispatchers',
      budget: '85,000 Pi',
      targetPi: 85000,
      minStake: 10,
      maxCap: 850,
      apyPct: 9.5,
      status: 'CITIZEN_APPROVED',
      citizenVotes: 2900,
      stateVotes: 210,
      closesAt: now - 2 * DAY_MS,
      ad: {
        title: 'Connect your commute',
        text: 'Co-fund a feeder hub that links neighbourhoods to the commuter rail.',
        pool: 15,
      },
    },
    {
      id: 'b5',
      country: 'Rwanda',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Public Health & Education',
      title: 'Teacher, Doctor Payroll & Vulnerable Household Support',
      supervisingAgency: 'Ministry of Finance & Economic Planning',
      revenueModel: 'Non-commercial public service — routed to State Tax Budget',
      jobRoles: 'Public Civil Service',
      budget: 'State Tax',
      targetPi: 0,
      minStake: 0,
      maxCap: 0,
      apyPct: 0,
      status: 'RETURNED_STATE',
      citizenVotes: 310,
      stateVotes: 2580,
      closesAt: now - 6 * DAY_MS,
      ad: null,
    },
    {
      id: 'b_znz1',
      country: 'Zanzibar (Autonomous Island Territory)',
      sharedCorridor: ['Zanzibar (Autonomous Island Territory)', 'Tanzania'],
      treasuryWallet: ZANZIBAR_TREASURY_WALLET,
      sector: 'Water',
      title: 'Pemba & Unguja Offshore Micro-Desalination & Solar Cold Port',
      supervisingAgency: 'Revolutionary Government of Zanzibar — Blue Economy & Energy',
      description:
        'Solar-powered coastal desalination kiosks and sustainable artisanal fishing cold-storage hubs serving Pemba and Unguja island communities.',
      docReference: 'ZNZ-BLUE-2026-05 · Zanzibar Revolutionary Gov. Legal Charter',
      revenueModel: 'Metered clean freshwater distribution & harbor cold-bay tariffs',
      jobRoles: 'Marine Engineers, Solar Techs, Masons (Umuyede), Port Handlers',
      budget: '35,000 Pi',
      targetPi: 35000,
      minStake: 5,
      maxCap: 350,
      apyPct: 11.8,
      status: 'VOTING',
      citizenVotes: 940,
      stateVotes: 75,
      closesAt: now + 3 * DAY_MS,
      ad: {
        title: 'Clean Water & Blue Economy for Zanzibar',
        text: 'Co-invest in island micro-desalination & solar cold-chain ports.',
        pool: 9,
      },
    },
  ];
}

export function createInitialAssets(): CivicAsset[] {
  return [
    {
      id: 'a1',
      country: 'Rwanda',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Energy',
      title: 'Nyamagabe Solar Mini-Grid Phase I',
      supervisingAgency: 'Rwanda Energy Group (REG)',
      revenueModel: 'Prepaid household & SME solar power tariffs',
      jobRoles: 'Electrical Engineers, Solar Technicians, Masons & Site Labor',
      apyPct: 12.5,
      minStake: 5,
      maxCap: 50,
      raised: 385.5,
      target: 500,
      status: 'FUNDING',
      investors: 24,
      ad: {
        title: 'Power Nyamagabe with the sun',
        text: 'Co-fund Phase I of the solar mini-grid. Ad bonuses release automatically at 100% funded.',
        pool: 12.0,
        users: 24,
      },
    },
    {
      id: 'a2',
      ballotId: 'b3',
      country: 'Rwanda',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Water',
      title: 'Southern Province Clean Water Kiosks',
      supervisingAgency: 'WASAC Clean Water Directorate',
      revenueModel: 'Automated community clean-water kiosk tariffs',
      jobRoles: 'Water Quality Analysts, Plumbing Techs, Station Attendants',
      apyPct: 11.0,
      minStake: 4,
      maxCap: 40,
      raised: 210.0,
      target: 300,
      status: 'FUNDING',
      investors: 17,
      ad: {
        title: 'Clean water, close to home',
        text: 'Fund community water kiosks across the Southern Province.',
        pool: 8.5,
        users: 17,
      },
    },
    {
      id: 'a_us1',
      ballotId: 'b_us1',
      country: 'United States',
      treasuryWallet: USA_TREASURY_WALLET,
      sector: 'Energy',
      title: 'Midwest Clean Solar & HVDC Transmission Corridor',
      supervisingAgency: 'U.S. Department of Energy — Grid Deployment Office',
      revenueModel: 'Interstate wholesale clean transmission & grid balancing tariffs',
      jobRoles: 'HVDC Grid Engineers, Turbine Technicians, Field Crew',
      apyPct: 10.5,
      minStake: 10,
      maxCap: 2500,
      raised: 18400,
      target: 250000,
      status: 'FUNDING',
      investors: 118,
      ad: {
        title: 'Co-Own Clean U.S. Grid Infrastructure',
        text: 'Open globally to verified Pioneers. Escrow releases at 100% funded.',
        pool: 25.0,
        users: 118,
      },
    },
    {
      id: 'a3',
      country: 'Rwanda',
      treasuryWallet: RWANDA_TREASURY_WALLET,
      sector: 'Digital Infra',
      title: 'Kigali Innovation District Fiber Ring',
      supervisingAgency: 'MINICT Digital Infrastructure Unit',
      revenueModel: 'Wholesale broadband & municipal fiber leasing',
      jobRoles: 'Network Architects, Fiber Splicing Technicians',
      apyPct: 14.2,
      minStake: 3,
      maxCap: 30,
      raised: 400.0,
      target: 400,
      status: 'OPERATIONAL',
      investors: 42,
      ad: {
        title: 'Fiber for Kigali innovators',
        text: 'Fully funded.',
        pool: 0,
        users: 42,
      },
    },
    {
      id: 'a4',
      ballotId: 'b4',
      country: 'Kenya',
      sharedCorridor: ['Kenya', 'Tanzania'],
      treasuryWallet: KENYA_TREASURY_WALLET,
      sector: 'Transport',
      title: 'Regional Commuter Rail Feeder Hub',
      supervisingAgency: 'Kenya Railways Commuter Authority',
      revenueModel: 'Rail transit passenger ticketing & feeder freight bays',
      jobRoles: 'Transport Planners, Electrical Signal Techs, Mechanics',
      apyPct: 9.5,
      minStake: 10,
      maxCap: 850,
      raised: 1200,
      target: 85000,
      status: 'FUNDING',
      investors: 31,
      ad: {
        title: 'Connect your commute',
        text: 'Co-fund a feeder hub that links neighbourhoods to the commuter rail.',
        pool: 15,
        users: 31,
      },
    },
  ];
}

export function createInitialShortlist(): ShortlistRecord[] {
  return [
    {
      name: '@duseismael (Ismaël D.)',
      country: 'Rwanda',
      project: 'Rwanda · Nyamagabe Solar Mini-Grid',
      skill: 'ICT & Systems Engineering',
      role: 'Lead Smart-Grid Telemetry Officer',
      tier: 'Engineer / Lead',
      salaryPi: '85 Pi / month',
      status: 'Shortlisted — Active Investor',
    },
    {
      name: 'Aline Uwase (Heir)',
      country: 'Rwanda',
      project: 'Rwanda · Clean Water Kiosks',
      skill: 'Water & Environmental Tech',
      role: 'Regional Quality & Operations Supervisor',
      tier: 'Technician / Supervisor',
      salaryPi: '62 Pi / month',
      status: 'Shortlisted — Family Heir',
    },
    {
      name: 'Emmanuel Habimana (@emmahabi)',
      country: 'Rwanda',
      project: 'Rwanda · Nyamagabe Solar Mini-Grid',
      skill: 'Masonry & Civil Construction (Umuyede)',
      role: 'Concrete Inverter Foundation Mason (Umuyede)',
      tier: 'Mason (Umuyede)',
      salaryPi: '28 Pi / month',
      status: 'Active Payroll · Verified Pi Wallet',
    },
    {
      name: 'Chantal Mukamana (@cmukamana)',
      country: 'Rwanda',
      project: 'Rwanda · Southern Province Clean Water Kiosks',
      skill: 'Site Trenching & Field Support (Nyakabyizi)',
      role: 'Pipeline Trench Crew (Nyakabyizi)',
      tier: 'Daily Labor (Nyakabyizi)',
      salaryPi: '18 Pi / month (0.75 Pi/day)',
      status: 'Active Payroll · Verified Pi Wallet',
    },
    {
      name: 'Marcus Vance (@mvance_us)',
      country: 'United States',
      project: 'United States · Midwest Solar & HVDC Corridor',
      skill: 'High-Voltage Power Engineering',
      role: 'HVDC Substation Reliability Lead',
      tier: 'Engineer / Lead',
      salaryPi: '140 Pi / month',
      status: 'Shortlisted — Active Investor',
    },
    {
      name: 'Juma Mwakyusa',
      country: 'Tanzania',
      project: 'Tanzania · Morogoro Agro Hub',
      skill: 'Agribusiness & Cold Logistics',
      role: 'Facility Supply Chain Coordinator',
      tier: 'Technician / Supervisor',
      salaryPi: '70 Pi / month',
      status: 'Shortlisted — Active Investor',
    },
  ];
}

export const DEFAULT_PROJECT_DOCS: ProjectDoc[] = [
  {
    id: 'executive-dossier',
    category: 'Executive Dossier & Economic Whitepaper',
    title: 'PiCivic Legacy — Citizen Inclusion to Finance & Generational Wealth',
    subtitle:
      'Replacing Sovereign Foreign Debt with Irrevocable, Citizen-Owned Civic Equity on Pi Network',
    author: 'Ismaël Dusengimana (@duseismael)',
    date: 'Pi Next Hackathon 2026',
    summary:
      'Macroeconomic thesis, Sovereign Treasury Wallet architecture, open global cross-border investment access, Irrevocable Civic Legacy principle, and anti-corruption circular economy impact.',
    text: `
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

---

**Authored by:** Ismaël Dusengimana (@duseismael) — Founder & Lead Architect, PiCivic Legacy.
`,
  },
  {
    id: 'system-blueprint',
    category: 'System Architecture & Operational Engine',
    title: 'PiCivic Legacy: Complete 6-Stage Civic Lifecycle & Escrow Rules',
    subtitle:
      'Technical Blueprint: Portal Role Separation, Ad-Escrow Flywheel, Inheritance Splitting & Merit Placement',
    author: 'Ismaël Dusengimana (@duseismael)',
    date: 'Pi Next Hackathon 2026',
    summary:
      'Role-separated Pioneer vs. Government Portals, 3-day budget ballots, anti-monopoly 25% caps, Ad Escrow unlock at 100% funded, and Digital-ID inheritance activation/revocation.',
    text: `
**Live Mainnet Interface:** https://apppiciviclegacy0989.pinet.com

# 1. Clean Role-Separated Experience: Pioneer Portal vs. Government Portal

Ordinary citizens opening PiCivic Legacy should not be overwhelmed by ministry administrative forms. The platform cleanly separates access through the header **Portal Switcher**:

- **Pioneer Citizen Portal (Default):** Pioneers connect with one tap (Connect Pi Wallet), land straight into citizen budget voting, cross-border asset investing, daily social broadcast check-ins, monthly dividend tracking, and family heritage planning.
- **Government / Ministry Portal (Dropdown Selection):** Reserved for verified state agencies to publish KYB credentials, bind official Sovereign Treasury Wallets, declare revenue recovery models, and submit projects together with their promotional broadcast campaigns.

# 2. The Six Sequential State Transitions

## Stage 1 — Sovereign Registration -> Budget Vote
Once a KYB-verified ministry publishes a project, supervising agency, target budget, min/max anti-monopoly caps, revenue model, and daily ad pool, the proposal immediately enters **Budget Vote** for its citizen voting window (default 3 days).

## Stage 2 — 1-Pioneer-1-Vote Ballot -> Citizen Approval or State Tax Return
Verified Pioneers cast one immutable vote per budget line:
- **Citizen Pi Funding:** Majority vote moves the infrastructure asset and its daily broadcast campaign directly into the **Civic Assets Marketplace** for open citizen co-funding.
- **State Tax Budget:** Non-commercial public duties (e.g., public teacher salaries, vulnerable household safety nets) return cleanly to traditional tax administration with full public record transparency.

## Stage 3 — Anti-Monopoly Asset Marketplace & Hard-Lock at 100%
- Every project enforces a strict **Anti-Monopoly Maximum Cap** (up to 25% of total target capital per citizen), ensuring broad community co-ownership across households.
- The instant raised funds hit **100% of Target**, contributions hard-lock permanently, the project transitions into **100% Funded · Operational Portfolio**, and capital locks as Irrevocable Legacy.

## Stage 4 — External Social Ads & Strict Escrow Release at 100% Funded
While an approved project is still fundraising (<100%):
1. Investors and promoters run a daily **5-second Sponsored Broadcast Check-In** paired with external social & open-internet outreach links (PiNet Share), inviting non-Pi youth and citizens globally to onboard onto Pi Network and complete KYC.
2. Daily ad shares (Sponsor Daily Pool / Active Check-Ins) are calculated daily—but **held safely in Project Escrow**, NOT withdrawn daily while funding remains incomplete.
3. The exact moment the project hits **100% Funded**, the promotional ad campaign closes automatically AND **all Escrowed Ad Bonuses unlock immediately into the Pioneer's Available Balance** for withdrawal or compounding reinvestment into new projects!

## Stage 5 — Monthly Civic Dividend Cadence ("Monthly Salary") & Reinvestment
Operational infrastructure calculates continuous daily yield accrual and distributes net operational returns on a **monthly payout schedule**. Pioneers can withdraw available yield to their personal Pi Wallet or click **Reinvest Available Balance** to compound directly into newly approved global assets.

## Stage 6 — Digital-ID Household Heritage Vault, Active Gifts & Revocation
Every Pioneer begins holding **100%** of their legacy ownership and can partition shares cleanly across registered beneficiaries:
- **Family Heirs & Friends:** Designate Spouse, Daughter, Son, Next of Kin, or a trusted **Friend / Legacy Gift**, capturing Skills/Qualifications, **National / Digital ID**, **Beneficiary Pi Wallet Address**, and **Legal Proof Document Ref** (*Attestation de naissance*, *Marriage Certificate*, or *Legacy Gift Deed*).
- **Activate Live Split or Revoke Anytime:** The owner can toggle **Active Monthly Transfer** so an heir's percentage routes to their wallet immediately as an active income gift, or **Revoke / Remove** a beneficiary in the event of passing or breach—automatically returning that percentage back to the owner's 100% base.
`,
  },
  {
    id: 'mainnet-compliance-evidence',
    category: 'Core Team Compliance & Mainnet Evidence',
    title: 'Pi Mainnet Verification, Security Model & Core Team Roadmap',
    subtitle: 'Live Production Proof (TxID: 8c8f02932c...), Server Security Audit & Legal Governance',
    author: 'Ismaël Dusengimana (@duseismael)',
    date: 'Pi Next Hackathon 2026',
    summary:
      'Documented Mainnet Pi payment execution on apppiciviclegacy0989.pinet.com, token/amount verification guarantees, Demo vs. Mainnet separation, and sovereign rollout milestones.',
    text: `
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

- **Pi Mainnet (*.pinet.com / apppiciviclegacy0989.pinet.com):** Mainnet mode engages automatically (sandbox: false), waking the verification backend before Pi.createPayment() and enforcing strict server verification before updating equity balances.
- **Pi Testnet (Hackathon Sandbox · ?network=testnet / sandbox.minepi.com):** Activates Pi SDK v2.0 with sandbox: true and tags API requests with network: TESTNET, keeping Test-Pi storage and ledger records strictly isolated from Mainnet balances.
- **Standard Desktop / Mobile Browsers (Demo Fallback):** Automatically runs in clearly badged **Web Demo Mode** with pre-funded simulated Pi so Hackathon judges can walk through country switching (including US, Rwanda, Tanzania, Kenya, cross-border rail corridors), ad escrow accumulation, 100% escrow release, Digital-ID heir splitting, and merit job acceptance without touching real Pi.

**Full Privacy Policy & Terms:** https://apppiciviclegacy0989.pinet.com/privacy.html
`,
  },
];
