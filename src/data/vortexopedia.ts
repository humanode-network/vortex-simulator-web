export type VortexopediaTerm = {
  ref: number;
  id: string;
  name: string;
  category: string;
  short: string;
  long: string[];
  tags: string[];
  related: string[];
  examples: string[];
  stages: string[];
  links: { label: string; url: string }[];
  source: string;
  updated: string;
};

export const vortexopediaTerms: VortexopediaTerm[] = [
  {
    ref: 1,
    id: "vortex",
    name: "Vortex",
    category: "governance",
    short:
      "Main governing body of the Humanode network with cognitocratic egalitarian voting among human validators.",
    long: [
      "Vortex is the on-chain governing body that gradually absorbs the authority of Humanode Core and disperses it among human nodes.",
      "It is designed so that each governor has equal formal voting power, relying on cryptobiometrics to ensure that every governor is a unique living human.",
      "Vortex is implemented as a stack of proposal pools, voting chambers and the Formation executive layer.",
    ],
    tags: ["governance", "dao", "humanode", "vortex"],
    related: [
      "vortex-structure",
      "cognitocracy",
      "proposal-pools",
      "specialization-chamber",
      "general-chamber",
      "formation",
      "governor",
      "human_node",
    ],
    examples: [
      "Changing fee distribution on Humanode via a Vortex proposal voted in the relevant chamber.",
    ],
    stages: ["chamber", "pool", "formation"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
      {
        label: "App",
        url: "/vortexopedia/vortex",
      },
    ],
    source: "gitbook:vortex-1.0:synopsis",
    updated: "2025-12-04",
  },
  {
    ref: 2,
    id: "human_node",
    name: "Human node",
    category: "governance",
    short:
      "A uniquely biometric-verified person who runs a validator node, participates in consensus, and earns fees, but may or may not participate in governance.",
    long: [
      "Defined as a person who has undergone cryptobiometric processing and runs a node in the Humanode network.",
      "Receives network transaction fees as a validator.",
      "Does not necessarily participate in governance (non-governing by default).",
      "Can become a Governor by meeting governance participation requirements.",
    ],
    tags: ["role", "humanode", "validator", "sybil_resistance"],
    related: [
      "governor",
      "delegator",
      "proof_of_time_pot",
      "proof_of_human_existence",
      "tier1_nominee",
    ],
    examples: [
      "In the app you can treat “human node” as the base identity type; every governor profile is a specialized human node.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0/basis-of-vortex",
      },
    ],
    source: "Basis of Vortex – Vortex Roles",
    updated: "2025-12-04",
  },
  {
    ref: 3,
    id: "cognitocracy",
    name: "Cognitocracy",
    category: "governance",
    short:
      "Legislative model where only those who can bring constructive, deployable innovation get voting rights (cognitocrats/governors).",
    long: [
      "Grants voting rights only to those who have proven professional, creative merit in a specialization.",
      "Cognitocrat and governor are interchangeable; one cannot be a governor without being a cognitocrat.",
    ],
    tags: ["principle", "governance", "voting_rights", "specialization"],
    related: ["meritocracy", "governor", "human_node", "vortex"],
    examples: [
      "Only cognitocrats can vote on matters of their specialization.",
    ],
    stages: ["global", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 4,
    id: "meritocracy",
    name: "Meritocracy",
    category: "governance",
    short:
      "Concentrates power in those with proof of proficiency; Vortex evaluates innovation merit separately from functional work.",
    long: [
      "Aims to concentrate decision-making in hands of those with proven proficiency.",
      "Vortex uses PoT and PoD to emancipate governors from Nominee to Citizen.",
    ],
    tags: ["principle", "governance", "merit"],
    related: ["cognitocracy", "proof_of_time_pot", "proof_of_devotion_pod"],
    examples: [
      "Governors progress tiers via PoT/PoD merit rather than popularity.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 5,
    id: "local_determinism",
    name: "Local determinism",
    category: "governance",
    short:
      "Rejects ideology; values solutions that work efficiently regardless of political spectrum.",
    long: [
      "Denies ideology as a means for power; focuses on field-specific, workable solutions.",
      "As long as a solution works efficiently, its ideological alignment is irrelevant.",
    ],
    tags: ["principle", "governance", "pragmatism"],
    related: ["cognitocracy", "meritocracy"],
    examples: [
      "Chambers choose the most efficient fix, not an ideologically pure one.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 6,
    id: "constant_deterrence",
    name: "Constant deterrence",
    category: "governance",
    short:
      "Active, transparent guarding against centralization; emphasizes direct participation and active quorum.",
    long: [
      "Governors must actively seek and mitigate centralization threats and avoid excessive delegation.",
      "Requires transparent state visibility and active quorum: only active governors counted.",
    ],
    tags: ["principle", "governance", "deterrence", "decentralization"],
    related: ["active_quorum", "delegation", "cognitocracy"],
    examples: [
      "Governors monitor system state and vote directly to deter collusion.",
    ],
    stages: ["global", "chamber", "pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 7,
    id: "power_detachment_resilience",
    name: "Power detachment resilience",
    category: "governance",
    short:
      "Minimizes gap between validation power and governance by ensuring one-human-one-node and maximizing validator participation.",
    long: [
      "Addresses power concentration common in capital-based protocols.",
      "Ensures each node is an individual with equal validation power; governors are validators; seeks high validator governance participation.",
    ],
    tags: ["principle", "governance", "decentralization", "equality"],
    related: ["human_node", "governor", "active_quorum"],
    examples: [
      "Validators are individual humans; governance aims to reflect that base.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 8,
    id: "vortex_structure",
    name: "Vortex structure",
    category: "governance",
    short:
      "Three-part stack: proposal pools and voting chambers (legislative), Formation (executive).",
    long: [
      "Vortex consists of proposal pools and voting chambers in the legislative branch, and Formation in the executive branch.",
    ],
    tags: ["structure", "governance", "legislative", "executive"],
    related: ["proposal_pools", "voting_chambers", "formation"],
    examples: ["Proposal pools filter; chambers vote; Formation executes."],
    stages: ["pool", "chamber", "formation"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Structure",
    updated: "2025-12-04",
  },
  {
    ref: 9,
    id: "governor",
    name: "Governor (cognitocrat)",
    category: "governance",
    short:
      "A Governor can participate in governance. Active status determines who counts toward quorum thresholds.",
    long: [
      "The simulator tracks your Governor role separately from your Active status.",
      "An inactive Governor can still cast eligible votes and qualify again for the next era. Other voting restrictions still apply.",
    ],
    tags: ["role", "governor", "voting"],
    related: ["human_node", "delegator", "cognitocracy"],
    examples: [
      "Missing your Pool target makes you inactive next era even if you meet the Chamber target.",
    ],
    stages: ["chamber", "pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0/basis-of-vortex",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 10,
    id: "delegator",
    name: "Delegator",
    category: "governance",
    short: "Governor who delegates voting power to another governor.",
    long: [
      "A governor who decides to delegate their voting power to another governor.",
    ],
    tags: ["role", "delegation", "governor"],
    related: ["governor", "delegation"],
    examples: [
      "Governors may delegate votes in chamber stage but not in proposal pools.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0/basis-of-vortex",
      },
    ],
    source: "Basis of Vortex – Roles",
    updated: "2025-12-04",
  },
  {
    ref: 11,
    id: "proposal_pools",
    name: "Proposal pools",
    category: "governance",
    short:
      "Proposals gather attention and support in Pool. Meeting both thresholds starts a 24-hour grace period.",
    long: [
      "The attention quorum counts upvotes and downvotes. Only upvotes count toward the upvote floor.",
      "Eligible Governors can vote or change their vote during grace. A change in support leaves the deadline in place.",
      "At the deadline, voting pauses for a final check. If both thresholds still hold, the proposal advances to Chamber. Otherwise ordinary Pool voting resumes and meeting both thresholds again starts a fresh 24 hours.",
    ],
    tags: ["pool", "governance", "attention"],
    related: ["vortex_structure", "voting_chambers", "formation"],
    examples: [
      "If both thresholds are first met at noon on Tuesday, Governors have until noon on Wednesday to vote or change their vote.",
    ],
    stages: ["pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 12,
    id: "formation",
    name: "Formation",
    category: "formation",
    short:
      "Executive branch for executing approved proposals, managing milestones, budget, and teams.",
    long: [
      "Formation belongs to the executive branch and handles execution of approved proposals.",
      "Covers milestones, budget usage, and team assembly.",
    ],
    tags: ["formation", "executive", "milestones", "budget", "team"],
    related: ["vortex_structure", "proposal_pools", "voting_chambers"],
    examples: [
      "An approved chamber proposal becomes a Formation project for delivery.",
    ],
    stages: ["formation"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Structure",
    updated: "2025-12-04",
  },
  {
    ref: 13,
    id: "technocracy",
    name: "Technocracy",
    category: "governance",
    short:
      "Decision-makers selected by technological knowledge; cognitocracy inherits innovation focus but rejects plutocratic traits.",
    long: [
      "Centers decision-making on technological expertise and innovation.",
      "Criticized for elitism via capital control; cognitocracy keeps innovation focus but discards plutocratic concentration.",
    ],
    tags: ["principle", "governance", "technology", "innovation"],
    related: ["cognitocracy", "meritocracy"],
    examples: [
      "Cognitocracy borrows the innovation drive of technocracy without the plutocratic tilt.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 14,
    id: "intellectual_barrier",
    name: "Intellectual barrier for voting rights",
    category: "governance",
    short:
      "Voting rights granted through demonstrated expertise and deployable proposals, not formal diplomas.",
    long: [
      "Introduces on-the-spot proof of expertise via proposals instead of third-party credentials.",
      "Aims to separate power from popularity and formal degrees.",
    ],
    tags: ["principle", "governance", "qualification", "expertise"],
    related: ["cognitocracy", "meritocracy"],
    examples: [
      "Governors earn voting rights by proving deployable innovation in their field.",
    ],
    stages: ["global", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 15,
    id: "direct_democracy",
    name: "Direct democracy",
    category: "governance",
    short:
      "Cognitocrats vote directly on issues without intermediaries to keep decisions aligned with active participants.",
    long: [
      "Relies on direct participation of cognitocrats for decisions.",
      "Keeps power with active governors rather than intermediaries.",
    ],
    tags: ["principle", "governance", "democracy", "delegation"],
    related: ["representative_democracy", "liquid_democracy", "cognitocracy"],
    examples: [
      "Cognitocrats vote directly in chambers to reflect active will.",
    ],
    stages: ["global", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 16,
    id: "representative_democracy",
    name: "Representative democracy",
    category: "governance",
    short:
      "Delegation to representatives for flexibility; in cognitocracy, only cognitocrats may delegate to other cognitocrats.",
    long: [
      "Allows targeted delegation when direct participation is not feasible.",
      "Seeks reduced polarization via issue-specific representation.",
    ],
    tags: ["principle", "governance", "democracy", "delegation"],
    related: [
      "direct_democracy",
      "liquid_democracy",
      "cognitocracy",
      "delegator",
    ],
    examples: ["Cognitocrats may delegate votes per issue to stay responsive."],
    stages: ["global", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 17,
    id: "liquid_democracy",
    name: "Liquid democracy (cognitocracy)",
    category: "governance",
    short:
      "Vote delegation among cognitocrats only, retractable at any time; no elections, voice stays dynamic.",
    long: [
      "Cognitocrats delegate only to other cognitocrats; delegation is retractable.",
      "Reduces polarization by enabling issue-specific support; adapts to changing preferences.",
    ],
    tags: ["principle", "governance", "delegation", "liquid_democracy"],
    related: [
      "direct_democracy",
      "representative_democracy",
      "cognitocracy",
      "delegator",
    ],
    examples: [
      "Delegated votes can be reclaimed at any moment, keeping representation aligned.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Principles",
    updated: "2025-12-04",
  },
  {
    ref: 18,
    id: "specialization_chamber",
    name: "Specialization Chamber (SC)",
    category: "governance",
    short:
      "Chamber for a specific field; only specialists with accepted proposals in that field vote on related matters.",
    long: [
      "Admits governors who proved creative merit in the chamber’s field.",
      "Shards legislation to maintain professionalism and efficiency.",
      "Invariant: 1 governor-cognitocrat = 1 vote.",
    ],
    tags: ["chamber", "specialization", "governance"],
    related: ["general_chamber", "vortex_structure"],
    examples: [
      "Programming chamber admits engineers whose proposals were accepted.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Chambers",
    updated: "2025-12-04",
  },
  {
    ref: 19,
    id: "general_chamber",
    name: "General Chamber (GC)",
    category: "governance",
    short:
      "Chamber comprising all cognitocrats; its rulings supersede SCs and can force admittance of proposals.",
    long: [
      "Includes all cognitocrat-governors regardless of specialization.",
      "Acts on system-wide proposals; can enforce acceptance of proposals declined in SCs.",
      "Harder to reach quorum than SCs.",
    ],
    tags: ["chamber", "general", "governance"],
    related: ["specialization_chamber"],
    examples: [
      "GC can override an SC by accepting a repeatedly declined proposal.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Chambers",
    updated: "2025-12-04",
  },
  {
    ref: 20,
    id: "chamber_inception",
    name: "Chamber inception",
    category: "governance",
    short:
      "Process to create a Specialization Chamber: proposed and voted by existing cognitocrats; initial members nominated; CM approach chosen.",
    long: [
      "Only an established governor-cognitocrat can propose forming an SC.",
      "Initial cognitocrats are nominated; Cognitocratic Measure approach is chosen at creation.",
    ],
    tags: ["process", "chamber", "governance"],
    related: ["specialization_chamber", "cognitocratic_measure"],
    examples: [
      "Formation of a new SC requires a proposal, vote, nominations, and CM setup.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Chambers",
    updated: "2025-12-04",
  },
  {
    ref: 21,
    id: "chamber_dissolution",
    name: "Chamber dissolution",
    category: "governance",
    short:
      "Ending an SC via SC or GC proposal; GC censure excludes targeted SC members from quorum.",
    long: [
      "Can be proposed inside the SC or in the GC.",
      "GC vote of censure excludes members of the targeted SC from quorum and voting.",
      "Penalties are contextual to the dissolution cause.",
    ],
    tags: ["process", "chamber", "governance"],
    related: ["specialization_chamber", "general_chamber"],
    examples: [
      "GC censure dissolves a corrupt SC; targeted members don’t count toward quorum.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Basis of Vortex – Chambers",
    updated: "2025-12-04",
  },
  {
    ref: 22,
    id: "quorum_of_attention",
    name: "Quorum of attention",
    category: "governance",
    short:
      "Pool needs participation equal to at least 22% of its Active Governor count, plus a separate upvote floor.",
    long: [
      "Each Governor’s direct vote counts once toward attention. Upvotes and downvotes both count. Delegated votes do not count in Pool.",
      "The simulator rounds the required count up. Once attention and upvote requirements are met, Pool voting continues for 24 hours. Both must still hold at the deadline.",
    ],
    tags: ["quorum", "pool", "governance", "attention"],
    related: ["proposal_pools", "quorum_of_vote", "delegation_policy"],
    examples: [
      "For a Pool with 100 Active Governors, 10 upvotes and 12 downvotes start the grace period.",
    ],
    stages: ["pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 22.1,
    id: "upvote_floor",
    name: "Upvote floor",
    category: "governance",
    short:
      "A Pool needs upvotes equal to at least 10% of its Active Governor count, rounded up.",
    long: [
      "The upvote floor and attention quorum use the same Governor count captured when Pool opens.",
      "Downvotes count toward attention only. If upvotes fall below the floor during grace, voting continues until the scheduled check.",
    ],
    tags: ["pool", "quorum", "upvote", "governance"],
    related: ["quorum_of_attention", "proposal_pools"],
    examples: [
      "With 100 Active Governors, 9 upvotes at the deadline keep the proposal in Pool even if 22 Governors voted.",
    ],
    stages: ["pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 23,
    id: "quorum_of_vote",
    name: "Quorum of vote",
    category: "governance",
    short:
      "Chamber quorum: 33% participation; passing rule 66.6% + 1 yes within the quorum (≈22% of all active governors).",
    long: [
      "Chamber quorum is reached at 33% of active governors voting.",
      "Passing rule: 66.6% + 1 yes within the quorum (≈22% of active governors).",
      "Non-governing human nodes are not counted in quorum.",
      "Pulled-from-pool proposals get one week to be voted in chamber.",
    ],
    tags: ["quorum", "chamber", "governance", "voting"],
    related: ["quorum_of_attention", "delegation_policy", "veto_rights"],
    examples: [
      "A chamber vote with 35% turnout passes if 67% yes within that turnout.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 24,
    id: "delegation_policy",
    name: "Delegation and quorum policy",
    category: "governance",
    short:
      "The Active Governor count sets quorum thresholds. Delegation applies in Chamber voting only.",
    long: [
      "The simulator sets quorum thresholds from the Active Governor count captured when a stage opens.",
      "A Governor who is inactive can still vote directly when eligible. Each eligible Pool ballot contributes to attention.",
    ],
    tags: ["delegation", "quorum", "governance"],
    related: ["quorum_of_vote", "quorum_of_attention", "liquid_democracy"],
    examples: [
      "If a Governor delegates in a Chamber, they still need to cast their own Pool votes.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 25,
    id: "veto_rights",
    name: "Veto rights",
    category: "governance",
    short:
      "Temporary, breakable veto held by top-LCM cognitocrats per chamber; 66.6% + 1 veto sends a proposal back for two weeks (max twice).",
    long: [
      "Veto power is distributed to cognitocrats with highest LCM per chamber.",
      "If 66.6% + 1 veto, the proposal returns for 2 weeks; can be vetoed twice; third approval cannot be vetoed.",
      "Acts as deterrence against majority mistakes or attacks.",
    ],
    tags: ["veto", "governance", "deterrence", "lcm"],
    related: ["quorum_of_vote", "constant_deterrence"],
    examples: [
      "If vetoed twice, a third approval is final with no further veto allowed.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 26,
    id: "cognitocratic_measure",
    name: "Cognitocratic Measure (CM)",
    category: "governance",
    short:
      "A subjective contribution score awarded when a chamber accepts a proposal; voters rate it (e.g., 1–10) and the average becomes the CM.",
    long: [
      "Cognitocratic Measure (CM) is an attempt to objectify contribution of each cognitocrat to the system as a whole.",
      "A cognitocrat receives CM each time a proposition is accepted by a chamber.",
      "Instead of only voting “Yes”, voters also input a number (for example, on a 1–10 scale). The average rating becomes the CM received by the proposer.",
      "CM is still subjective and should not directly empower the mandate of any particular cognitocrat.",
      "Instead, it signals to others the perceived magnitude of a cognitocrat’s contribution: the larger the CM, the larger the perceived contribution.",
    ],
    tags: ["cm", "score", "contribution", "governance"],
    related: ["cognitocratic_measure_multiplier", "lcm", "mcm", "acm"],
    examples: [
      "A proposal is accepted with an average rating of 8 → proposer receives CM=8.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 27,
    id: "cognitocratic_measure_multiplier",
    name: "Cognitocratic Measure multiplier",
    category: "governance",
    short:
      "A chamber-specific weight used to compare CM/LCM across specializations by defining proportional “value” between chambers.",
    long: [
      "A cognitocratic system contains multiple specialization chambers, so CM/LCM from different chambers cannot be treated as equal by default.",
      "A CM of 5 in one chamber can be meaningfully different from a CM of 5 in another depending on what the system values at that time.",
      "The chamber multiplier defines these proportions between chambers so contributions can be normalized for aggregation.",
      "The multiplier is set collectively by cognitocrats who have not received LCM in that chamber (average of their inputs).",
    ],
    tags: ["cm", "multiplier", "chamber", "weighting"],
    related: ["cognitocratic_measure", "lcm", "mcm", "acm"],
    examples: [
      "Philosophy multiplier 3 vs Finance multiplier 5: the same LCM produces different MCM after weighting.",
    ],
    stages: ["cm"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 28,
    id: "lcm",
    name: "Local Cognitocratic Measure (LCM)",
    category: "governance",
    short:
      "A per-chamber contribution signal: CM accrued within a specific chamber before applying that chamber’s multiplier.",
    long: [
      "Local Cognitocratic Measure (LCM) subjectively demonstrates the amount of contribution from a cognitocrat in a specific chamber.",
      "LCM is the input to calculate MCM (after applying the chamber multiplier) and ACM (sum across chambers).",
    ],
    tags: ["cm", "lcm", "chamber"],
    related: ["mcm", "acm", "cognitocratic_measure_multiplier"],
    examples: ["Bob has 5 LCM in Philosophy and 10 LCM in Finance."],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 29,
    id: "mcm",
    name: "Multiplied Cognitocratic Measure (MCM)",
    category: "governance",
    short: "LCM multiplied by its chamber multiplier.",
    long: [
      "Multiplied Cognitocratic Measure (MCM) is LCM multiplied by the chamber multiplier.",
      "This adjusts LCM to reflect the specialization value defined by the multiplier, and feeds into ACM.",
    ],
    tags: ["cm", "mcm", "chamber", "multiplier"],
    related: ["lcm", "acm", "cognitocratic_measure_multiplier"],
    examples: ["LCM 5 in Philosophy × multiplier 3 = 15 MCM."],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 30,
    id: "acm",
    name: "Absolute Cognitocratic Measure (ACM)",
    category: "governance",
    short:
      "Sum of all MCMs across chambers: ACM = Σ(LCM_chamber(i) × M_chamber(i)).",
    long: [
      "Absolute Cognitocratic Measure (ACM) represents the sum of all MCMs received by a cognitocrat across chambers.",
      "Formula: ACM = Σ_{i=1..n} (LCM_chamber(i) × M_chamber(i)), where i is a chamber and M is that chamber’s multiplier.",
      "Example: Bob has 5 LCM in Philosophy (multiplier 3) and 10 LCM in Finance (multiplier 5). ACM = (5×3) + (10×5) = 65.",
    ],
    tags: ["cm", "acm", "aggregate", "governance"],
    related: ["lcm", "mcm", "cognitocratic_measure_multiplier"],
    examples: ["Bob: (5×3) + (10×5) = 65 ACM."],
    stages: ["cm", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 31,
    id: "multiplier_setting",
    name: "Multiplier setting process",
    category: "governance",
    short:
      "Cognitocrats set a 1–100 multiplier for chambers where they have no LCM; the average becomes the chamber multiplier.",
    long: [
      "Each cognitocrat can vote a multiplier (1–100) for chambers in which they hold no LCM.",
      "Average of submissions becomes the chamber’s multiplier.",
      "If a cognitocrat holds LCM in multiple chambers, they are locked out from setting multipliers in those chambers.",
    ],
    tags: ["process", "cm", "multiplier", "chamber"],
    related: ["cognitocratic_measure_multiplier", "lcm", "acm"],
    examples: [
      "A cognitocrat without LCM in Finance submits 70; combined with others sets the chamber multiplier.",
    ],
    stages: ["cm"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Voting, Delegation and Quorum",
    updated: "2025-12-04",
  },
  {
    ref: 32,
    id: "meritocratic_measure",
    name: "Meritocratic Measure (MM)",
    category: "formation",
    short:
      "Score awarded for participation and delivery in Formation projects; governors rate milestones and contributors.",
    long: [
      "Earned through contribution to Formation project milestones.",
      "Rated by governors when milestones are delivered.",
      "Signals execution merit separate from chamber governance CM.",
    ],
    tags: ["mm", "formation", "merit", "milestones", "rating"],
    related: ["formation", "formation_project", "cognitocratic_measure"],
    examples: [
      "A contributor receives MM based on governor ratings after a milestone delivery.",
    ],
    stages: ["formation"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Formation – Meritocratic Measure",
    updated: "2025-12-04",
  },
  {
    ref: 33,
    id: "proposition_rights",
    name: "Proposition rights",
    category: "governance",
    short:
      "Tier-based rights to make/promote proposals; tiers derive from PoT, PoD, PoG and do not change voting power.",
    long: [
      "Tiers are based on Proof-of-Time, Proof-of-Devotion, and Proof-of-Governance.",
      "Higher tiers unlock additional proposal types but do not add voting power.",
    ],
    tags: ["proposals", "tiers", "rights", "governance"],
    related: [
      "proof_of_time_pot",
      "proof_of_devotion_pod",
      "proof_of_governance_pog",
      "tier1_nominee",
      "tier2_ecclesiast",
      "tier3_legate",
      "tier4_consul",
      "tier5_citizen",
    ],
    examples: [
      "Tier progression unlocks proposal types without changing vote weight.",
    ],
    stages: ["chamber", "pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights",
    updated: "2025-12-04",
  },
  {
    ref: 34,
    id: "governing_era",
    name: "Governing era",
    category: "governance",
    short:
      "A period in which Governors earn Active status for the following era. The simulator defaults to 28 days.",
    long: [
      "The simulator assesses Governors on the era roster against separate Pool and Chamber targets at the end of each era.",
      "In My Governance, expand the previous era’s result to see why you are Active or Inactive. The projection for next era assumes pending stages qualify and nothing else changes.",
      "A stage can raise targets only in the era it opens. Your first eligible vote can earn credit in the era you cast it, even if voting opened earlier. Changing your vote earns no extra credit.",
    ],
    tags: ["era", "quorum", "activity", "governance"],
    related: ["governor", "governing_threshold", "proof_of_governance_pog"],
    examples: [
      "A Chamber vote opens in era 8 and meets the exposure requirement. If you first vote in era 9, you earn one Chamber credit in era 9. The era 8 result stays unchanged.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 99",
    updated: "2026-12-25",
  },
  {
    ref: 35,
    id: "proof_of_time_pot",
    name: "Proof-of-Time (PoT)",
    category: "governance",
    short:
      "Longevity of being a human node and a governor; contributes to tier progression.",
    long: [
      "Tracks how long a human node and governor have been active.",
      "Used for tier progression and proposal rights.",
    ],
    tags: ["proof", "time", "longevity", "tier"],
    related: ["proof_of_devotion_pod", "proof_of_governance_pog"],
    examples: ["Longer node/governor uptime supports higher tiers."],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Proof types",
    updated: "2025-12-04",
  },
  {
    ref: 36,
    id: "proof_of_devotion_pod",
    name: "Proof-of-Devotion (PoD)",
    category: "governance",
    short:
      "Contribution via proposal approval in Vortex and participation in Formation projects.",
    long: [
      "Counts accepted proposals in Vortex.",
      "Counts participation in Formation projects.",
    ],
    tags: ["proof", "devotion", "proposals", "formation", "tier"],
    related: ["proof_of_time_pot", "proof_of_governance_pog"],
    examples: ["Accepted proposal + Formation participation advance PoD."],
    stages: ["global", "formation"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Proof types",
    updated: "2025-12-04",
  },
  {
    ref: 37,
    id: "proof_of_governance_pog",
    name: "Proof-of-Governance (PoG)",
    category: "governance",
    short:
      "Measures active governing streak and era actions to stay counted in quorums.",
    long: [
      "Longevity of being an active governor.",
      "Maintaining active governing status through required actions.",
    ],
    tags: ["proof", "governance", "quorum", "tier"],
    related: ["proof_of_time_pot", "proof_of_devotion_pod", "governing_era"],
    examples: [
      "Complete era action thresholds to retain active governor status.",
    ],
    stages: ["global", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Proof types",
    updated: "2025-12-04",
  },
  {
    ref: 38,
    id: "tier1_nominee",
    name: "Tier 1 · Nominee",
    category: "governance",
    short:
      "Entry tier: human node seeking voting rights; can join Formation and propose most items except restricted categories.",
    long: [
      "Requirements: Run a node.",
      "New actions: Make any proposal excluding fee distribution, monetary system, core infrastructure, administrative, DAO core; participate in Formation; start earning longevity as governor.",
    ],
    tags: ["tier", "nominee", "governance"],
    related: ["proof_of_time_pot", "proof_of_devotion_pod"],
    examples: [
      "Nominee can propose general items and join Formation but has no vote yet.",
    ],
    stages: ["pool", "formation"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Tiers",
    updated: "2025-12-04",
  },
  {
    ref: 39,
    id: "tier2_ecclesiast",
    name: "Tier 2 · Ecclesiast",
    category: "governance",
    short:
      "Unlocked when a nominee’s proposal is accepted; enables fee distribution and monetary modification proposals.",
    long: [
      "Requirements: Run a node; have a proposal accepted in Vortex.",
      "New available proposal types: Fee distribution; Monetary modification.",
    ],
    tags: ["tier", "ecclesiast", "governance"],
    related: ["proof_of_time_pot", "proof_of_devotion_pod"],
    examples: [
      "Ecclesiast can propose fee splits or monetary changes after first accepted proposal.",
    ],
    stages: ["chamber", "pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Tiers",
    updated: "2025-12-04",
  },
  {
    ref: 40,
    id: "tier3_legate",
    name: "Tier 3 · Legate",
    category: "governance",
    short:
      "Requires 1 year node + active governor, accepted proposal, and Formation participation; unlocks core infrastructure changes.",
    long: [
      "Requirements: Run a node for 1 year; be an active governor for 1 year; have a proposal accepted; participate in Formation.",
      "New available proposal types: Core infrastructure changes (e.g., cryptobiometrics, CVM control, delegation mechanics).",
    ],
    tags: ["tier", "legate", "governance"],
    related: [
      "proof_of_time_pot",
      "proof_of_devotion_pod",
      "proof_of_governance_pog",
    ],
    examples: [
      "Legate can propose core infrastructure changes after sustained activity and Formation work.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Tiers",
    updated: "2025-12-04",
  },
  {
    ref: 41,
    id: "tier4_consul",
    name: "Tier 4 · Consul",
    category: "governance",
    short:
      "Requires 2 years node + active governor, accepted proposal, Formation participation; unlocks administrative proposals.",
    long: [
      "Requirements: Run a node for 2 years; be an active governor for 2 years; have a proposal accepted; participate in Formation.",
      "New available proposal types: Administrative (e.g., human node types, governor tiers, Formation procedures).",
    ],
    tags: ["tier", "consul", "governance"],
    related: [
      "proof_of_time_pot",
      "proof_of_devotion_pod",
      "proof_of_governance_pog",
    ],
    examples: [
      "Consul can propose administrative changes after 2-year tenure and Formation work.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Tiers",
    updated: "2025-12-04",
  },
  {
    ref: 42,
    id: "tier5_citizen",
    name: "Tier 5 · Citizen",
    category: "governance",
    short:
      "Highest tier with unrestricted proposition rights (DAO core); requires long tenure and active governance.",
    long: [
      "Requirements: Run a node for 4 years; be a governor for 4 years; be an active governor for 3 years; have a proposal accepted; participate in Formation.",
      "New available proposal types: DAO core (e.g., proposal system values, voting protocol, human node/governor types).",
    ],
    tags: ["tier", "citizen", "governance"],
    related: [
      "proof_of_time_pot",
      "proof_of_devotion_pod",
      "proof_of_governance_pog",
    ],
    examples: [
      "Citizen tier can propose DAO core changes after long-term tenure and activity.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Proposition rights – Tiers",
    updated: "2025-12-04",
  },
  {
    ref: 43,
    id: "gradual_decentralization",
    name: "Gradual decentralization",
    category: "governance",
    short:
      "Humanode core bootstraps Vortex/Formation while aiming for transparent, decentralized governance driven by active governors.",
    long: [
      "Core promotes transparency, builds decentralized governing processes, participates in community, and drafts proposals.",
      "Governance stack combines proposal pools, chambers, and Formation with PoT/PoD/PoH safeguards.",
    ],
    tags: ["decentralization", "governance", "transparency"],
    related: ["voter_apathy"],
    examples: [
      "Core designs the stack but expects governors to drive decisions as decentralization grows.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Discussion",
    updated: "2025-12-04",
  },
  {
    ref: 43.1,
    id: "invision_band",
    name: "Invision band",
    category: "governance",
    short:
      "A readable health label for an Invision score, grouping the raw percentage into a low, medium, or high condition.",
    long: [
      "Invision engines calculate raw scores for system dimensions such as decentralization and stability.",
      "The band translates that percentage into a quick status label so a user can scan the system without interpreting every component immediately.",
      "The band does not replace the score. The score is the numerical result; the band is the human-readable bucket for that result.",
    ],
    tags: ["invision", "system_health", "score", "status", "band"],
    related: [
      "gradual_decentralization",
      "constant_deterrence",
      "legitimacy_referendum",
    ],
    examples: [
      "A stability score of 28% can sit in a low band, while a score near 80% can sit in a high band.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision system health",
    updated: "2026-06-19",
  },
  {
    ref: 44,
    id: "voter_apathy",
    name: "Voter apathy",
    category: "governance",
    short:
      "Low participation can delay decisions and reduce the Active Governor count next era.",
    long: [
      "The simulator uses the Active Governor count when setting quorum thresholds.",
      "Governors who miss either participation target at era close can regain Active status by meeting both targets in a later era.",
    ],
    tags: ["apathy", "quorum", "governance"],
    related: ["gradual_decentralization", "quorum_of_vote"],
    examples: [
      "An inactive Governor can still help a proposal reach attention quorum by voting when eligible.",
    ],
    stages: ["chamber", "pool"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 45,
    id: "iron_law_of_oligarchy",
    name: "Iron law of oligarchy",
    category: "governance",
    short:
      "Any organization tends toward elite control; Vortex counters via equal vote power, intellectual barriers, and delegation transparency.",
    long: [
      "Acknowledges inevitability of leadership classes; seeks balance between efficiency and democratic involvement.",
      "Combines equal voting power, intellectual barriers, and active quorum/delegation to limit oligarchic capture.",
    ],
    tags: ["oligarchy", "governance", "deterrence"],
    related: ["plutocracy_risk", "cognitocratic_populism"],
    examples: [
      "Equal votes plus tiers/intellectual barriers aim to temper oligarchic drift.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Discussion",
    updated: "2025-12-04",
  },
  {
    ref: 46,
    id: "plutocracy_risk",
    name: "Plutocracy risk",
    category: "governance",
    short:
      "Risk of capital holders influencing decisions; mitigated by no elections, equal vote power, and proposal merit barriers.",
    long: [
      "No elections or variable vote weights; all governors have equal vote power.",
      "Proposals must be accepted on merit, reducing impact of pure capital/media influence.",
    ],
    tags: ["plutocracy", "governance", "risk"],
    related: ["iron_law_of_oligarchy"],
    examples: [
      "Capital alone cannot buy vote weight; proposals need specialist acceptance.",
    ],
    stages: ["global", "chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Discussion",
    updated: "2025-12-04",
  },
  {
    ref: 47,
    id: "cognitocratic_populism",
    name: "Cognitocratic populism",
    category: "governance",
    short:
      "Populist influence is dampened by specialist voting and proof barriers; liquid delegation still allows crowd support.",
    long: [
      "Specialist-only voting and proposal acceptance reduce mass populist sway.",
      "Delegation remains liquid, so popular governors can accumulate delegations.",
    ],
    tags: ["populism", "governance", "delegation"],
    related: ["proof_of_devotion_pod"],
    examples: [
      "Populists must appeal to cognitocrats, not the mass public, to gain delegations.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Discussion",
    updated: "2025-12-04",
  },
  {
    ref: 48,
    id: "cognitocratic_drain",
    name: "Cognitocratic drain",
    category: "governance",
    short:
      "Chamber stagnation where innovation slows, risking lowered admission barriers, impractical proposals, or cartelization.",
    long: [
      "Too much implemented innovation can raise barriers to new creative proposals.",
      "Risks: lowered standards, non-practical proposals, or chamber cartelization.",
      "Mitigation: dissolve or merge chambers if innovation throughput drops.",
    ],
    tags: ["drain", "chamber", "innovation", "governance"],
    related: ["specialization_chamber", "chamber_dissolution"],
    examples: [
      "Merge or dissolve an SC if it stagnates and lowers its admission quality.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Discussion",
    updated: "2025-12-04",
  },
  {
    ref: 49,
    id: "chamber_vote",
    name: "Chamber vote",
    category: "governance",
    short:
      "Governors cast binding votes once both Pool thresholds hold at the end of the 24-hour grace period.",
    long: [
      "Chamber voting counts delegations and requires a voting quorum, typically 33% of Active Governors.",
      "Passing typically needs 66.6% plus one Yes vote within quorum.",
    ],
    tags: ["vote", "chamber", "quorum", "governance"],
    related: [
      "proposal_pools",
      "quorum_of_vote",
      "quorum_of_attention",
      "delegation_policy",
    ],
    examples: [
      "A proposal that passes its final Pool check opens for a separate Chamber vote.",
    ],
    stages: ["chamber"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 50,
    id: "governing_threshold",
    name: "Governing threshold",
    category: "governance",
    short:
      "Meet separate Pool and Chamber participation targets to earn or keep Active status for the next era.",
    long: [
      "For each category, count the stages that opened this era and gave you enough time to vote. Divide by three and round up. Zero qualifying stages means zero required votes in that category.",
      "Your first eligible vote on an older stage can also count if it meets the exposure requirement. Each stage earns at most one credit. Extra Chamber votes cannot cover a Pool shortfall, or vice versa.",
      "For Governors on the era roster, meeting both targets by era close earns Active status next era. Missing either leaves you inactive. You can still vote when eligible and qualify again.",
    ],
    tags: ["threshold", "quorum", "activity", "governor"],
    related: [
      "governing_era",
      "governor_opportunity_exposure",
      "governor",
      "quorum_of_vote",
      "quorum_of_attention",
    ],
    examples: [
      "With two qualifying Pools and four qualifying Chamber votes, you need one Pool vote and two Chamber votes.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 99",
    updated: "2026-12-25",
  },
  {
    ref: 51,
    id: "governing_status_ahead",
    name: "Ahead",
    category: "governance",
    short:
      "You have met both current targets and earned at least one extra credit.",
    long: [
      "The simulator checks the Pool and Chamber targets separately before counting extra credits.",
      "New qualifying stages can raise the targets. Only the result at era close determines Active status for the next era.",
    ],
    tags: ["status", "governance", "threshold", "governor", "activity"],
    related: [
      "governing_threshold",
      "governing_era",
      "proof_of_governance_pog",
      "governing_status_stable",
      "governing_status_falling_behind",
      "governing_status_at_risk",
      "governing_status_losing_status",
    ],
    examples: [
      "With one credit required in each category, one Pool and two Chamber credits put you Ahead.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 52,
    id: "governing_status_stable",
    name: "Stable",
    category: "governance",
    short:
      "You have met both current targets exactly, including when both targets are zero.",
    long: [
      "My Governance shows “On track to retain” for Active Governors and “On track to regain” for inactive Governors. A first assessment uses “On track to qualify”. When both targets are zero, it shows “No requirements yet”.",
      "Your progress can change as more stages qualify. Meeting both targets at era close earns Active status for the next era.",
    ],
    tags: ["status", "governance", "threshold", "governor", "activity"],
    related: [
      "governing_threshold",
      "governing_era",
      "proof_of_governance_pog",
      "governing_status_ahead",
      "governing_status_falling_behind",
      "governing_status_at_risk",
      "governing_status_losing_status",
    ],
    examples: [
      "If you need one Pool and two Chamber credits, earning exactly those three makes you Stable.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 99",
    updated: "2026-12-25",
  },
  {
    ref: 53,
    id: "governing_status_falling_behind",
    name: "Falling behind",
    category: "governance",
    short:
      "You have completed at least 75% of the current requirements and still need credits in one or both categories.",
    long: [
      "Progress counts credits up to each category’s target. Extra votes in a completed category cannot cover a missing vote in the other.",
      "Check My Governance for voting opportunities in the category you still need.",
    ],
    tags: ["status", "governance", "threshold", "governor", "activity"],
    related: [
      "governing_threshold",
      "governing_era",
      "proof_of_governance_pog",
      "governing_status_ahead",
      "governing_status_stable",
      "governing_status_at_risk",
      "governing_status_losing_status",
    ],
    examples: [
      "One of two Pool credits and both required Chamber credits give 3 of 4, or 75%.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 98",
    updated: "2026-12-22",
  },
  {
    ref: 54,
    id: "governing_status_at_risk",
    name: "At risk",
    category: "governance",
    short:
      "You have completed at least 55% but less than 75% of the current requirements.",
    long: [
      "My Governance shows “At risk” for Active Governors and “Unlikely to qualify” for other Governors in this band. These labels describe current progress. You can still meet the targets before era close.",
      "Progress counts credits up to each category’s target. Check which category is short in My Governance.",
      "If either target remains unmet at era close, you will be inactive next era.",
    ],
    tags: ["status", "governance", "threshold", "governor", "activity"],
    related: [
      "governing_threshold",
      "governing_era",
      "proof_of_governance_pog",
      "governing_status_ahead",
      "governing_status_stable",
      "governing_status_falling_behind",
      "governing_status_losing_status",
    ],
    examples: [
      "One of two Pool credits and the one required Chamber credit give 2 of 3, or about 67%.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 99",
    updated: "2026-12-25",
  },
  {
    ref: 55,
    id: "governing_status_losing_status",
    name: "Losing status",
    category: "governance",
    short: "You have completed less than 55% of the current requirements.",
    long: [
      "My Governance shows “Losing status” for Active Governors and “Missing qualification” for other Governors in this band.",
      "This label describes progress in the current era. Your Active status for this era comes from the previous assessment.",
      "Each category contributes only up to its target. Meet both by era close to earn Active status for the next era.",
    ],
    tags: ["status", "governance", "threshold", "governor", "activity"],
    related: [
      "governing_threshold",
      "governing_era",
      "proof_of_governance_pog",
      "governing_status_ahead",
      "governing_status_stable",
      "governing_status_falling_behind",
      "governing_status_at_risk",
    ],
    examples: [
      "If you need one Pool and one Chamber credit, two Chamber votes alone cover just 1 of 2 requirements, or 50%.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Docs",
        url: "https://gitbook.humanode.io/vortex-1.0",
      },
    ],
    source: "Vortex Simulator Phase 99",
    updated: "2026-12-25",
  },
  {
    ref: 56,
    id: "invision_stability_stable_band",
    name: "Stable Invision band",
    category: "governance",
    short:
      "A stability band meaning the system is closing decisions, avoiding stale backlog, and preserving continuity well enough to be considered operationally healthy.",
    long: [
      "Stable is the high stability bucket in Invision.",
      "It means the stability engine sees enough decision closure, backlog health, delay health, Formation continuity, governor continuity, constitutional calm, and concentration health to treat the system as operationally sound.",
      "Stable does not mean perfect. It means the current evidence does not show a serious governance-flow problem.",
    ],
    tags: ["invision", "stability", "system_health", "band"],
    related: ["invision_band", "gradual_decentralization"],
    examples: [
      "If proposals are closing on time and live work is not stale, the stability engine can land in the Stable band.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision stability bands",
    updated: "2026-06-26",
  },
  {
    ref: 57,
    id: "invision_stability_watch_band",
    name: "Watch Invision band",
    category: "governance",
    short:
      "A stability band meaning the system still operates, but one or more stability signals need attention before they become a serious failure mode.",
    long: [
      "Watch is the middle stability bucket in Invision.",
      "It appears when the system is not broken, but signals such as stale live work, weak decision closure, Formation drag, or concentration pressure reduce confidence in the governance flow.",
      "Watch is an attention state. It asks governors to inspect the components rather than assume the aggregate score is enough.",
    ],
    tags: ["invision", "stability", "system_health", "band", "watch"],
    related: [
      "invision_band",
      "invision_stability_stable_band",
      "invision_stability_unstable_band",
    ],
    examples: [
      "A system with good legitimacy but a stale proposal backlog can fall into Watch.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision stability bands",
    updated: "2026-06-26",
  },
  {
    ref: 58,
    id: "invision_stability_unstable_band",
    name: "Unstable Invision band",
    category: "governance",
    short:
      "A stability band meaning the current evidence points to a serious governance-flow problem, such as severe stale backlog, weak closure, or constitutional stress.",
    long: [
      "Unstable is the low stability bucket in Invision.",
      "It means the stability engine sees enough pressure that the system should not be treated as healthy without intervention.",
      "Typical causes include very stale votes, unresolved Formation work, low decision closure, legitimacy referendum pressure, or sharp concentration of active work.",
    ],
    tags: ["invision", "stability", "system_health", "band", "critical"],
    related: ["invision_band", "invision_stability_watch_band"],
    examples: [
      "A system with many stale live items and low decision closure can land in Unstable.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision stability bands",
    updated: "2026-06-26",
  },
  {
    ref: 59,
    id: "invision_decentralization_broad_band",
    name: "Broad Invision band",
    category: "governance",
    short:
      "A decentralization band meaning governance activity is spread across enough authors, chambers, factions, delegates, and execution leaders to look broadly distributed.",
    long: [
      "Broad is the high decentralization bucket in Invision.",
      "It means no single center dominates the visible governance surface under the current evidence window.",
      "Broad is about distribution of influence and workload, not whether every governor participates equally in every action.",
    ],
    tags: ["invision", "decentralization", "system_health", "band"],
    related: [
      "invision_band",
      "gradual_decentralization",
      "constant_deterrence",
    ],
    examples: [
      "If proposal authorship, faction membership, chamber load, and execution leadership are distributed, decentralization can land in Broad.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision decentralization bands",
    updated: "2026-06-26",
  },
  {
    ref: 60,
    id: "invision_decentralization_mixed_band",
    name: "Mixed Invision band",
    category: "governance",
    short:
      "A decentralization band meaning influence is neither broadly distributed nor dangerously concentrated; some surfaces are healthy while others show clustering.",
    long: [
      "Mixed is the middle decentralization bucket in Invision.",
      "It means the system has both distributed and concentrated signals at the same time.",
      "Users should inspect the component list to see whether concentration comes from proposal authorship, accepted proposals, chamber load, factions, execution leadership, or delegated influence.",
    ],
    tags: ["invision", "decentralization", "system_health", "band", "watch"],
    related: [
      "invision_band",
      "invision_decentralization_broad_band",
      "invision_decentralization_concentrated_band",
    ],
    examples: [
      "A system can be Mixed when many governors author proposals, but one chamber or faction still dominates live work.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision decentralization bands",
    updated: "2026-06-26",
  },
  {
    ref: 61,
    id: "invision_decentralization_concentrated_band",
    name: "Concentrated Invision band",
    category: "governance",
    short:
      "A decentralization band meaning too much visible governance influence or workload is clustered around too few centers.",
    long: [
      "Concentrated is the low decentralization bucket in Invision.",
      "It indicates that one or a small number of authors, chambers, factions, delegates, or execution leaders dominate the measured governance surface.",
      "Concentrated does not automatically mean abuse. It means the current distribution is structurally fragile and should be reviewed.",
    ],
    tags: [
      "invision",
      "decentralization",
      "system_health",
      "band",
      "concentration",
    ],
    related: [
      "invision_band",
      "invision_decentralization_mixed_band",
      "constant_deterrence",
    ],
    examples: [
      "If one faction or chamber controls most visible activity, decentralization can land in Concentrated.",
    ],
    stages: ["global"],
    links: [
      {
        label: "Invision",
        url: "/app/invision",
      },
    ],
    source: "App UX: Invision decentralization bands",
    updated: "2026-06-26",
  },
  {
    ref: 62,
    id: "initiative",
    name: "Initiative",
    category: "governance",
    short:
      "A public coordination workspace where active Human Nodes organize board work, discussion, and proposals without gaining extra governance power.",
    long: [
      "An Initiative is created by an active Human Node and operated by an admin, steward, and member roster.",
      "Its board, durable threads, and chat support work before, during, and after proposal creation.",
      "Admins and stewards can associate a proposal with an active Initiative. The association records provenance only: it does not change voting eligibility, quorum weight, chamber membership, CM, MM, tier progress, or proposal lifecycle.",
      "System-wide Initiatives are distinct from faction initiatives. A faction initiative coordinates work inside one faction; a system-wide Initiative is a public Vortex workspace.",
    ],
    tags: [
      "initiative",
      "coordination",
      "proposal",
      "board",
      "threads",
      "provenance",
    ],
    related: ["proposal-pools", "formation", "faction", "human_node"],
    examples: [
      "A research Initiative can coordinate evidence and then visibly associate the resulting policy proposal.",
    ],
    stages: ["global", "pool", "chamber", "formation"],
    links: [
      {
        label: "Initiatives",
        url: "/app/initiatives",
      },
    ],
    source: "Vortex Simulator Phase 90",
    updated: "2026-06-27",
  },
  {
    ref: 63,
    id: "governor_opportunity_exposure",
    name: "Governor opportunity exposure",
    category: "governance",
    short:
      "The time a stage must be open to you before it can count toward Active status. The default is 24 hours.",
    long: [
      "Exposure starts when the stage opens. Only time when you can vote counts. Pool grace starts when both proposal thresholds are met. These clocks can overlap.",
      "You can vote early. To earn credit, the stage must reach the required exposure by the end of voting or the era you first voted in, whichever comes first. If it closes too soon, you get neither credit nor a missed vote.",
      "Exposure continues across eras while voting stays open. Only stages that reach the required exposure in their opening era can raise your target.",
      "If the simulator recovers an open Pool’s missing voter list, exposure starts at recovery. An eligible existing vote can earn credit without another click.",
    ],
    tags: [
      "governor",
      "opportunity",
      "exposure",
      "threshold",
      "accountability",
    ],
    related: [
      "governing_threshold",
      "governing_era",
      "proposal_pools",
      "chamber_vote",
    ],
    examples: [
      "A Pool opens on Monday at noon and meets both thresholds at 14:00. With uninterrupted eligibility in the same era, Monday’s ballot earns credit on Tuesday at noon and grace ends at 14:00.",
    ],
    stages: ["global", "pool", "chamber"],
    links: [
      {
        label: "My Governance",
        url: "/app/my-governance",
      },
    ],
    source: "Vortex Simulator Phase 99",
    updated: "2026-12-25",
  },
];
