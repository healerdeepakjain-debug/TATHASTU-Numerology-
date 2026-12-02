import {
  calculateMulank,
  calculateBhagyank,
  analyzeName,
  PLANETARY_PROFILES,
  getPlanetaryRelationship,
} from './numerology';
import {
  calculateVedicAstrologyFromBirth,
  VEDIC_RASHIS,
  VEDIC_NAKSHATRAS,
} from './astrologyAndCities';

export const PARIVAR_MILAN_DISCLAIMER =
  'IMPORTANT DISCLAIMER: THIS DIAGNOSE BASED ON CHAKRA/PLANETARY ALIGNMENT ONLY MAY NOT BE ALWAYS MATCH BECAUSE OF OTHER SEVERAL REASON SOMETIMES, CONTACT HEALER FOR MORE UNDERSTANDINGS.';

export type FamilyRelationType =
  | 'Father'
  | 'Mother'
  | 'Spouse / Partner'
  | 'Son'
  | 'Daughter'
  | "Son's Wife"
  | "Daughter's Husband"
  | 'Grand-Son'
  | 'Grand-Daughter'
  | 'Brother'
  | 'Sister'
  | 'Father-in-Law'
  | 'Mother-in-Law'
  | 'Grandfather'
  | 'Grandmother'
  | 'Uncle / Aunt'
  | 'Business Partner'
  | 'Servant / Staff / Worker'
  | 'Others'
  | 'Other Family Member';

export const FAMILY_RELATION_OPTIONS: FamilyRelationType[] = [
  'Father',
  'Mother',
  'Spouse / Partner',
  'Son',
  'Daughter',
  "Son's Wife",
  "Daughter's Husband",
  'Grand-Son',
  'Grand-Daughter',
  'Brother',
  'Sister',
  'Father-in-Law',
  'Mother-in-Law',
  'Grandfather',
  'Grandmother',
  'Uncle / Aunt',
  'Business Partner',
  'Servant / Staff / Worker',
  'Others',
];

export interface ParivarMemberRecord {
  id: string;
  name: string;
  dob: string;
  tob: string;
  pob: string;
  lat: number;
  lng: number;
  relation: FamilyRelationType;
  isSaved: boolean;
}

export interface NineChakraParivarDiagnostic {
  chakraNumber: number; // 1 to 9
  chakraName: string;
  sanskritName: string;
  locationLabel: string;
  element: string;
  color: string;
  soundFrequencyHz: string;
  beejMantra: string;
  healingCrystal: string;
  rudrakshaMukhi: string;
  alignmentScore: number; // 0 to 100
  status: 'Harmonious' | 'Moderate Blockage' | 'Severe Karmic Challenge';
  affectedPerson: string;
  clientPatternDetail: string;
  memberPatternDetail: string;
  mutualFamilyIssue: string;
  astrologicalDiagnosis: string;
  auraScanRemedy: string;
  clientRemedy: string;
  memberRemedy: string;
  jointFamilyRemedy: string;
}

export interface ParivarVedicAstrologyHarmony {
  bhakootAxisLabel: string;
  rashiHarmonyScore: number;
  taraBalaName: string;
  taraBalaFavorability: 'Supremely Auspicious' | 'Balanced' | 'Needs Mantra Pacification';
  rashiLordMaitri: string;
  clientRashiLord: string;
  memberRashiLord: string;
  sunSignSynergy: string;
  vedicSummary: string;
  vedicRemedy: string;
}

export interface ParivarGemstoneAndRudraksha {
  clientGemstone: string;
  memberGemstone: string;
  gemstoneSubstitute: string;
  weightAndCarat: string;
  metalAndFinger: string;
  wearingDayAndTime: string;
  gemMantra: string;
  clientRudraksha: string;
  memberRudraksha: string;
  familyUnityRudraksha: string;
  rudrakshaWearingMethod: string;
  rudrakshaMantra: string;
  whyRecommended: string;
}

export interface EnemyClashItem {
  category:
    | 'Enemy Mulank (Birth Number Clash)'
    | 'Enemy Bhagyank (Destiny Number Clash)'
    | 'Cross Mulank–Bhagyank Enemy Clash'
    | 'Enemy Rashi Planets (Shatru Graha Clash)';
  pairBadge: string;
  laymanImpact: string;
  simpleRemedy: string;
}

export interface EnemyNumberPlanetAnalysis {
  hasEnemyClash: boolean;
  clashCount: number;
  severityLabel:
    | 'No Enemy Clash — Friendly / Balanced Alignment'
    | 'Caution — 1 Enemy Number/Planet Clash Detected'
    | 'High Alert — Multiple Enemy Number & Planet Clashes';
  clashes: EnemyClashItem[];
  plainSummary: string;
}

export interface BusinessPartnerMetrics {
  moneyAndProfitTrustScore: number; // 0 - 100
  loyaltyAndCommitmentScore: number; // 0 - 100
  decisionAndTransparencyScore: number; // 0 - 100
  workEthicsAndDeliveryScore: number; // 0 - 100
  overallBusinessVerdict: string;
  moneyExplanation: string;
  loyaltyExplanation: string;
  trustExplanation: string;
  contractAndRoleAdvice: string;
}

export interface StaffWorkerMetrics {
  moneyAndHonestyScore: number; // 0 - 100 (cash, valuables, bills, leakage safety)
  loyaltyAndRetentionScore: number; // 0 - 100 (staying long-term, confidentiality, not quitting suddenly)
  trustAndReliabilityScore: number; // 0 - 100 (honest work without supervision, zero gossip)
  disciplineAndWorkEthicsScore: number; // 0 - 100 (punctuality, obeying instructions, respectful boundaries)
  overallStaffVerdict: string;
  moneyExplanation: string;
  loyaltyExplanation: string;
  trustExplanation: string;
  managementAndBoundaryAdvice: string;
}

export interface ParivarMemberHarmonyResult {
  member: ParivarMemberRecord;
  isBusinessPartner: boolean;
  isStaffOrWorker: boolean;
  clientMulank: number;
  clientBhagyank: number;
  clientNamank: number;
  memberMulank: number;
  memberBhagyank: number;
  memberNamank: number;
  clientAstrology: {
    rashi: string;
    sunSign: string;
    nakshatra: string;
    pada: number;
  };
  memberAstrology: {
    rashi: string;
    sunSign: string;
    nakshatra: string;
    pada: number;
  };
  overallHarmonyScore: number; // 0 - 100
  harmonyVerdict:
    | 'Supremely Harmonious'
    | 'Good Family Harmony'
    | 'Moderate (Needs Balancing)'
    | 'Karmic Friction (Remedy Advised)'
    | 'Supremely Harmonious Business Partnership'
    | 'Good Business Partnership'
    | 'Moderate Business Synergy (Needs Clear Terms)'
    | 'High Business Friction (Contract & Remedy Essential)'
    | 'Supremely Trustworthy & Loyal Staff / Worker'
    | 'Good & Reliable Staff / Worker'
    | 'Moderate Staff Synergy (Clear Rules & Checks Needed)'
    | 'High Staff / Worker Friction (Strict Cash Checks & Remedy Essential)';
  mulankRelation: 'friendly' | 'neutral' | 'inimical';
  bhagyankRelation: 'friendly' | 'neutral' | 'inimical';
  enemyAnalysis: EnemyNumberPlanetAnalysis;
  businessMetrics?: BusinessPartnerMetrics;
  staffMetrics?: StaffWorkerMetrics;
  executiveSummary: string;
  keyStrengths: string[];
  keyFrictions: string[];
  nineChakraDiagnostics: NineChakraParivarDiagnostic[];
  vedicAstrologyHarmony: ParivarVedicAstrologyHarmony;
  gemstoneAndRudrakshaRemedy: ParivarGemstoneAndRudraksha;
}

export interface ParivarMilanCompleteReport {
  clientName: string;
  clientDob: string;
  clientMulank: number;
  clientBhagyank: number;
  averageFamilyHarmony: number;
  familyCollectiveVerdict: string;
  mostHarmoniousMember: { name: string; relation: string; score: number } | null;
  mostChallengingMember: { name: string; relation: string; score: number } | null;
  memberResults: ParivarMemberHarmonyResult[];
  collectiveHomeVastuAndParivarRemedy: string;
  collectiveGemstoneAndRudrakshaRemedy: string;
  importantDisclaimer: string;
}

interface NineChakraBlueprint {
  chakraNumber: number;
  chakraName: string;
  sanskritName: string;
  locationLabel: string;
  element: string;
  color: string;
  soundFrequencyHz: string;
  beejMantra: string;
  healingCrystal: string;
  rudrakshaMukhi: string;
  governingNumber: number;
  familyDomain: string;
}

export const NINE_CHAKRAS_MASTER_LIST: NineChakraBlueprint[] = [
  {
    chakraNumber: 1,
    chakraName: '1. Earth Star Chakra',
    sanskritName: 'Vasundhara Chakra',
    locationLabel: '12 Inches Below Feet (Sub-Personal Grounding)',
    element: 'Deep Crystalline Earth',
    color: '#78350f',
    soundFrequencyHz: '194.18 Hz',
    beejMantra: 'Om Vasundharayai Vidmahe Bhumi Devyai Dhimahi Tanno Prithvi Prachodayat',
    healingCrystal: 'Black Tourmaline & Smoky Quartz',
    rudrakshaMukhi: '8-Mukhi & 14-Mukhi Rudraksha',
    governingNumber: 8,
    familyDomain: 'Ancestral Lineage (Pitru) Roots, Shared Home Grounding & Collective Family Stability',
  },
  {
    chakraNumber: 2,
    chakraName: '2. Root Chakra',
    sanskritName: 'Muladhara Chakra',
    locationLabel: 'Base of Spine (Coccyx)',
    element: 'Earth (Prithvi)',
    color: '#ef4444',
    soundFrequencyHz: '396 Hz',
    beejMantra: 'Om Lam Muladharaya Namah',
    healingCrystal: 'Red Jasper & Natural Garnet',
    rudrakshaMukhi: '4-Mukhi & 7-Mukhi Rudraksha',
    governingNumber: 4,
    familyDomain: 'Financial Security, Shared Household Responsibilities, Property & Mutual Physical Trust',
  },
  {
    chakraNumber: 3,
    chakraName: '3. Sacral Chakra',
    sanskritName: 'Svadhishthana Chakra',
    locationLabel: 'Lower Abdomen (2 Inches Below Navel)',
    element: 'Water (Jala)',
    color: '#f97316',
    soundFrequencyHz: '417 Hz',
    beejMantra: 'Om Vam Svadhishthanaya Namah',
    healingCrystal: 'Carnelian & Natural Moonstone',
    rudrakshaMukhi: '2-Mukhi & 6-Mukhi Rudraksha',
    governingNumber: 2,
    familyDomain: 'Emotional Warmth, Domestic Adaptability, Generational Respect & Daily Joy',
  },
  {
    chakraNumber: 4,
    chakraName: '4. Solar Plexus Chakra',
    sanskritName: 'Manipura Chakra',
    locationLabel: 'Navel & Solar Plexus Center',
    element: 'Fire (Agni)',
    color: '#eab308',
    soundFrequencyHz: '528 Hz',
    beejMantra: 'Om Ram Manipuraya Namah',
    healingCrystal: 'Natural Citrine & Tiger Eye',
    rudrakshaMukhi: '3-Mukhi & 12-Mukhi Rudraksha',
    governingNumber: 9,
    familyDomain: 'Ego Balance, Family Authority, Mutual Respect of Boundaries & Decision-Making',
  },
  {
    chakraNumber: 5,
    chakraName: '5. Heart Chakra',
    sanskritName: 'Anahata Chakra',
    locationLabel: 'Center of Chest (Heart Space)',
    element: 'Air (Vayu)',
    color: '#22c55e',
    soundFrequencyHz: '639 Hz',
    beejMantra: 'Om Yam Anahataya Namah',
    healingCrystal: 'Natural Rose Quartz & Green Aventurine',
    rudrakshaMukhi: '15-Mukhi & Gauri Shankar Rudraksha',
    governingNumber: 6,
    familyDomain: 'Unconditional Family Love, Forgiveness, Empathy & Healing Past Misunderstandings',
  },
  {
    chakraNumber: 6,
    chakraName: '6. Throat Chakra',
    sanskritName: 'Vishuddha Chakra',
    locationLabel: 'Throat & Vocal Center',
    element: 'Ether (Akasha)',
    color: '#0ea5e9',
    soundFrequencyHz: '741 Hz',
    beejMantra: 'Om Ham Vishuddhaya Namah',
    healingCrystal: 'Blue Lace Agate & Aquamarine',
    rudrakshaMukhi: '5-Mukhi Rudraksha',
    governingNumber: 5,
    familyDomain: 'Respectful Speech, Open Listening, Truthful Expression & Resolving Silent Resentments',
  },
  {
    chakraNumber: 7,
    chakraName: '7. Third Eye Chakra',
    sanskritName: 'Ajna Chakra',
    locationLabel: 'Between the Eyebrows (Brow Center)',
    element: 'Cosmic Mind (Manas)',
    color: '#6366f1',
    soundFrequencyHz: '852 Hz',
    beejMantra: 'Om Sham Ajnaya Namah',
    healingCrystal: 'Natural Amethyst & Lapis Lazuli',
    rudrakshaMukhi: '9-Mukhi & 11-Mukhi Rudraksha',
    governingNumber: 7,
    familyDomain: 'Shared Long-Term Family Vision, Mature Perspective, Wisdom & Intuitive Understanding',
  },
  {
    chakraNumber: 8,
    chakraName: '8. Crown Chakra',
    sanskritName: 'Sahasrara Chakra',
    locationLabel: 'Crown of the Head (Brahmarandhra)',
    element: 'Universal Consciousness (Chit)',
    color: '#a855f7',
    soundFrequencyHz: '963 Hz',
    beejMantra: 'Om Ahava Sahasraraya Hum Phat Swaha',
    healingCrystal: 'Clear Quartz & Natural Selenite',
    rudrakshaMukhi: '1-Mukhi & 5-Mukhi Rudraksha',
    governingNumber: 3,
    familyDomain: 'Spiritual Alignment, Shared Family Dharma, Elder Blessings & Divine Grace',
  },
  {
    chakraNumber: 9,
    chakraName: '9. Soul Star Chakra',
    sanskritName: 'Vyapini / Atma-Tara Chakra',
    locationLabel: '6 Inches Above the Head (Transpersonal Soul Portal)',
    element: 'Pure Divine Light (Parama Jyoti)',
    color: '#f8fafc',
    soundFrequencyHz: '1074 Hz',
    beejMantra: 'Om Hreem Shreem Kleem Parama Jyoti Atma-Tarayai Namah',
    healingCrystal: 'White Selenite Tower & Herkimer Diamond Quartz',
    rudrakshaMukhi: 'Gauri Shankar & 14-Mukhi Rudraksha',
    governingNumber: 1,
    familyDomain: 'Past-Life Soul Contract (Runanubandha), Higher Karmic Purpose & Collective Family Ascension',
  },
];

function computePairChakraScore(
  chakraNum: number,
  governingNum: number,
  cMulank: number,
  cBhagyank: number,
  mMulank: number,
  mBhagyank: number,
  cNamank: number,
  mNamank: number,
  mulankRel: 'friendly' | 'neutral' | 'inimical',
  bhagyankRel: 'friendly' | 'neutral' | 'inimical'
): number {
  let base = 74;
  if (mulankRel === 'friendly') base += 10;
  else if (mulankRel === 'inimical') base -= 11;

  if (bhagyankRel === 'friendly') base += 8;
  else if (bhagyankRel === 'inimical') base -= 9;

  const cGovRel = getPlanetaryRelationship(cMulank, governingNum);
  const mGovRel = getPlanetaryRelationship(mMulank, governingNum);
  const cbGovRel = getPlanetaryRelationship(cBhagyank, governingNum);
  const mbGovRel = getPlanetaryRelationship(mBhagyank, governingNum);

  if (cGovRel === 'friendly') base += 5;
  else if (cGovRel === 'inimical') base -= 6;

  if (mGovRel === 'friendly') base += 5;
  else if (mGovRel === 'inimical') base -= 6;

  if (cbGovRel === 'friendly') base += 3;
  else if (cbGovRel === 'inimical') base -= 4;

  if (mbGovRel === 'friendly') base += 3;
  else if (mbGovRel === 'inimical') base -= 4;

  // Deterministic harmonic modulation by chakra index & names so each of the 9 chakras reflects specific natal interplay
  const delta = ((cMulank * 3 + mMulank * 5 + cBhagyank * 2 + mBhagyank * 7 + cNamank + mNamank + chakraNum * 11) % 15) - 6;
  const raw = base + delta;
  return Math.max(44, Math.min(98, Math.round(raw)));
}

// Planetary lord (1-9) mapped by Janma Rashi index (0 = Mesha .. 11 = Meena)
const RASHI_LORD_NUMBERS = [9, 6, 5, 2, 1, 5, 6, 9, 3, 8, 8, 3];
const RASHI_LORD_LABELS = [
  'Mangal (Mars)',
  'Shukra (Venus)',
  'Budh (Mercury)',
  'Chandra (Moon)',
  'Surya (Sun)',
  'Budh (Mercury)',
  'Shukra (Venus)',
  'Mangal (Mars)',
  'Guru (Jupiter)',
  'Shani (Saturn)',
  'Shani (Saturn)',
  'Guru (Jupiter)',
];

const TARA_NAMES = [
  'Janma Tara (Soul Mirror)',
  'Sampat Tara (Prosperity & Wealth)',
  'Vipat Tara (Karmic Friction)',
  'Kshema Tara (Welfare & Peace)',
  'Pratyak Tara (Ego Obstacles)',
  'Sadhaka Tara (Accomplishment & Support)',
  'Naidhana Tara (Emotional Testing)',
  'Mitra Tara (Friendly Affection)',
  'Ati-Mitra Tara (Deep Divine Bond)',
];

const PARIVAR_RATNA_BY_NUM: Record<
  number,
  {
    primaryGem: string;
    substitute: string;
    carat: string;
    metalFinger: string;
    dayTime: string;
    mantra: string;
    rudraksha: string;
  }
> = {
  1: {
    primaryGem: 'Natural Ruby (Manikya)',
    substitute: 'Red Garnet / Sunstone',
    carat: '3.25 – 5.25 Ratti (3–5 Carat)',
    metalFinger: 'Gold or Copper • Ring Finger of Right Hand',
    dayTime: 'Sunday Morning (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Hram Hreem Hraum Sah Suryaya Namah (108x)',
    rudraksha: '1-Mukhi & 12-Mukhi Rudraksha (Surya Dignity & Harmony)',
  },
  2: {
    primaryGem: 'Natural Pearl (Moti)',
    substitute: 'White Moonstone',
    carat: '5.25 – 7.25 Ratti (4.5–6.5 Carat)',
    metalFinger: 'Pure Silver • Little Finger of Right Hand',
    dayTime: 'Monday Morning (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Shram Shreem Shraum Sah Chandramase Namah (108x)',
    rudraksha: '2-Mukhi & Gauri Shankar Rudraksha (Ardhanarishvara Emotional Peace)',
  },
  3: {
    primaryGem: 'Yellow Sapphire (Pukhraj)',
    substitute: 'Yellow Citrine (Sunela)',
    carat: '4.25 – 5.25 Ratti (3.8–4.8 Carat)',
    metalFinger: 'Gold or Panchdhatu • Index Finger of Right Hand',
    dayTime: 'Thursday Morning (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Gram Greem Graum Sah Gurave Namah (108x)',
    rudraksha: '5-Mukhi & 10-Mukhi Rudraksha (Guru Wisdom & Protection)',
  },
  4: {
    primaryGem: 'Natural Hessonite (Gomed) / Rose Quartz Harmonizer',
    substitute: 'Amber or Honey Agate',
    carat: '5.25 – 6.25 Ratti (4.5–5.5 Carat)',
    metalFinger: 'Silver or Ashtadhatu • Middle Finger of Right Hand',
    dayTime: 'Saturday Evening (After Sunset) in Shukla Paksha',
    mantra: 'Om Bhram Bhreem Bhraum Sah Rahave Namah (108x)',
    rudraksha: '8-Mukhi Rudraksha (Ganesha Obstacle-Removal)',
  },
  5: {
    primaryGem: 'Natural Emerald (Panna)',
    substitute: 'Green Peridot / Green Onyx',
    carat: '4.25 – 5.25 Ratti (3.8–4.8 Carat)',
    metalFinger: 'Gold or Silver • Little Finger of Right Hand',
    dayTime: 'Wednesday Morning (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Bram Breem Braum Sah Budhaya Namah (108x)',
    rudraksha: '4-Mukhi & 5-Mukhi Rudraksha (Speech Clarity & Understanding)',
  },
  6: {
    primaryGem: 'Natural White Zircon / Diamond (Heera)',
    substitute: 'White Topaz or Opal',
    carat: '3.25 – 5.25 Ratti (White Zircon) / 0.5–1.0 Carat Diamond',
    metalFinger: 'Platinum or Silver • Middle or Little Finger of Right Hand',
    dayTime: 'Friday Morning (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Dram Dreem Draum Sah Shukraya Namah (108x)',
    rudraksha: '6-Mukhi & Gauri Shankar Rudraksha (Domestic Love & Comfort)',
  },
  7: {
    primaryGem: 'Natural Cat’s Eye (Lehsunia) / Amethyst',
    substitute: 'Tiger Eye or Natural Amethyst',
    carat: '4.25 – 5.25 Ratti (4–5 Carat)',
    metalFinger: 'Silver • Ring or Little Finger of Right Hand',
    dayTime: 'Tuesday or Thursday Dawn in Shukla Paksha',
    mantra: 'Om Stram Streem Straum Sah Ketave Namah (108x)',
    rudraksha: '9-Mukhi Rudraksha (Durga Kavach & Spiritual Detachment)',
  },
  8: {
    primaryGem: 'Blue Sapphire (Neelam) / Natural Amethyst (Jamunia)',
    substitute: 'Natural Amethyst (Jamunia) — Safe Universal Family Stone',
    carat: '5.25 – 7.25 Ratti (Amethyst) • Wear 3-Day Trial for Neelam',
    metalFinger: 'Silver or Panchdhatu • Middle Finger of Right Hand',
    dayTime: 'Saturday Morning/Evening (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Pram Preem Praum Sah Shanaye Namah (108x)',
    rudraksha: '7-Mukhi & 14-Mukhi Rudraksha (Mahalakshmi Abundance & Karma Shield)',
  },
  9: {
    primaryGem: 'Natural Red Coral (Moonga)',
    substitute: 'Red Carnelian (Aqiq)',
    carat: '5.25 – 7.25 Ratti (5–6.5 Carat)',
    metalFinger: 'Copper or Gold • Ring Finger of Right Hand',
    dayTime: 'Tuesday Morning (06:15 AM – 07:30 AM) in Shukla Paksha',
    mantra: 'Om Kram Kreem Kraum Sah Bhaumaya Namah (108x)',
    rudraksha: '3-Mukhi & 11-Mukhi Rudraksha (Anger Pacification & Courage)',
  },
};

const NINE_CHAKRAS_BUSINESS_DOMAINS: Record<number, string> = {
  1: 'Long-Term Business Stability, Office Foundation & Shared Commitment',
  2: 'Money Flow, Capital Safety, Profit-Sharing & Financial Trust',
  3: 'Client Relationships, Business Creativity & Smooth Daily Teamwork',
  4: 'Decision Authority, Ego Balance, Leadership & Clear Role Division',
  5: 'Partner Loyalty, Honesty, Mutual Respect & Standing Together in Tough Times',
  6: 'Transparent Accounts, Clear Communication & Written Partnership Agreements',
  7: 'Shared Business Vision, Market Strategy & Smart Risk-Taking',
  8: 'Business Ethics, Market Goodwill, Brand Reputation & Fair Dealings',
  9: 'Long-Term Wealth Destiny, Shared Luck & Sustained Partnership Growth',
};

const NINE_CHAKRAS_STAFF_DOMAINS: Record<number, string> = {
  1: 'Job Stability, Staying Long-Term & Not Quitting Suddenly',
  2: 'Money Honesty, Cash/Valuables Safety, Bills & Zero Leakage',
  3: 'Daily Behaviour, Polite Attitude & Smooth Household/Workplace Routine',
  4: 'Obeying Instructions, Punctuality, Discipline & Healthy Boundaries',
  5: 'Genuine Loyalty, Protecting Confidentiality & Respecting the Employer',
  6: 'Truthful Reporting, Zero Gossip & Clear Day-to-Day Communication',
  7: 'Alertness, Careful Handling of Keys/Stock & Safety Standards',
  8: 'Work Integrity, Clean Habits & Positive Energy Inside Home/Office',
  9: 'Karmic Service Bond (Seva), Mutual Blessing & Trouble-Free Tenure',
};

interface RelationLaymanContext {
  bondLabel: string;
  everydayFocus: string;
  clientRoleStyle: string;
  memberRoleStyle: string;
  frictionExample: string;
  harmonyExample: string;
  isBusiness?: boolean;
  isStaff?: boolean;
}

function getRelationLaymanContext(relation: FamilyRelationType | string): RelationLaymanContext {
  switch (relation) {
    case 'Servant / Staff / Worker':
      return {
        bondLabel: 'Employer – Servant / Staff / Worker Relationship (Non-Family)',
        everydayFocus: 'money & cash honesty, long-term loyalty, trustworthiness without supervision, and respectful discipline',
        clientRoleStyle: 'sets clear daily duties, salary terms, cash controls, and respectful boundaries as the employer',
        memberRoleStyle: 'as Servant / Staff / Worker, brings their own honesty level, work speed, loyalty, and attitude toward instructions',
        frictionExample: 'cash/bill mistakes, careless work when unsupervised, gossiping outside, back-answering, or quitting without notice',
        harmonyExample: 'honest handling of money and valuables, loyal long-term service, punctual work, and zero household or office stress',
        isStaff: true,
      };
    case 'Business Partner':
      return {
        bondLabel: 'Business Partnership',
        everydayFocus: 'money clarity, profit-sharing, loyalty, trust, and clear business decisions',
        clientRoleStyle: 'brings leadership, planning, and personal investment style into the business',
        memberRoleStyle: 'brings their own working speed, money attitude, and decision habits as a Business Partner',
        frictionExample: 'differences over spending, profit sharing, who takes final decisions, or unspoken doubts about effort and loyalty',
        harmonyExample: 'honest accounts, strong mutual loyalty, smooth teamwork, and steady financial growth together',
        isBusiness: true,
      };
    case 'Father':
      return {
        bondLabel: 'Father–Child Bond',
        everydayFocus: 'respect, life guidance, family responsibility, and bridging generation differences',
        clientRoleStyle: 'balances seeking fatherly approval with wanting independent choices',
        memberRoleStyle: 'as Father, naturally wants security, discipline, and long-term protection for the family',
        frictionExample: 'generation-gap disagreements over career, spending, or feeling that advice sounds like strict control',
        harmonyExample: 'warm mutual respect, wise fatherly blessings, and strong backing during important life decisions',
      };
    case 'Mother':
      return {
        bondLabel: 'Mother–Child Bond',
        everydayFocus: 'emotional care, comfort at home, family warmth, and feeling truly understood',
        clientRoleStyle: 'looks for emotional peace and gentle encouragement from home',
        memberRoleStyle: 'as Mother, pours deep care, protection, and emotional sensitivity into the family',
        frictionExample: 'over-worrying, emotional sensitivity over small remarks, or unspoken expectations about daily attention',
        harmonyExample: 'deep emotional comfort, unconditional blessings, and a peaceful, loving home atmosphere',
      };
    case 'Spouse / Partner':
      return {
        bondLabel: 'Spouse / Life Partner Bond',
        everydayFocus: 'daily love, emotional trust, shared money decisions, and peaceful home life',
        clientRoleStyle: 'brings their core personality and habits into daily married/partner life',
        memberRoleStyle: 'as Spouse / Partner, brings equal partnership expectations, emotional care, and shared home responsibilities',
        frictionExample: 'ego clashes in daily choices, feeling unheard during busy weeks, or different habits around money and relatives',
        harmonyExample: 'warm companionship, mutual trust, romantic understanding, and growing together as a strong team',
      };
    case 'Son':
      return {
        bondLabel: 'Parent–Son Bond',
        everydayFocus: 'career guidance, mutual respect as he grows, family pride, and open communication',
        clientRoleStyle: 'wants the best future, stability, and right values for the Son',
        memberRoleStyle: 'as Son, wants space to prove himself while still needing steady encouragement and belief',
        frictionExample: 'clashes between parental worry and the Son’s desire for freedom in career, studies, or personal choices',
        harmonyExample: 'proud mutual support, open friendly talks, and strong family continuity across generations',
      };
    case 'Daughter':
      return {
        bondLabel: 'Parent–Daughter Bond',
        everydayFocus: 'affection, confidence building, emotional closeness, and lifelong support',
        clientRoleStyle: 'naturally feels protective and deeply invested in the Daughter’s happiness and success',
        memberRoleStyle: 'as Daughter, brings warmth, sharp intuition, and emotional brightness into the home',
        frictionExample: 'occasional sensitivity over expectations, timing of life choices, or needing gentler listening',
        harmonyExample: 'heartfelt closeness, joyful conversations, and deep lifelong emotional bond',
      };
    case "Son's Wife":
      return {
        bondLabel: "Parent-in-Law & Son's Wife (Daughter-in-Law) Bond",
        everydayFocus: 'warm welcome into the home, respect for personal space, kitchen/home routines, and mutual trust',
        clientRoleStyle: 'sets the emotional tone of acceptance, family traditions, and guidance at home',
        memberRoleStyle: "as Son's Wife (Bahu), balances adjusting to new household customs while keeping her own dignity and comfort",
        frictionExample: 'unspoken misunderstandings about daily home routines, expectations from relatives, or feeling judged instead of appreciated',
        harmonyExample: 'daughter-like warmth, respectful boundaries, cheerful teamwork at home, and Griha-Lakshmi prosperity',
      };
    case "Daughter's Husband":
      return {
        bondLabel: "Parent-in-Law & Daughter's Husband (Son-in-Law) Bond",
        everydayFocus: 'mutual dignity, warm family hospitality, healthy boundaries, and standing together in family milestones',
        clientRoleStyle: 'hopes for the Daughter’s happiness and respectful family closeness with her husband',
        memberRoleStyle: "as Daughter's Husband (Damad), values respect, clear boundaries, and warm acceptance without pressure",
        frictionExample: 'formality turning into distance, misunderstandings over family advice, or unspoken ego sensitivity during visits',
        harmonyExample: 'son-like respect, relaxed warmth during family gatherings, and dependable support in good and tough times',
      };
    case 'Grand-Son':
      return {
        bondLabel: 'Grandparent–Grand-Son Bond',
        everydayFocus: 'loving affection, sharing life values, encouraging studies/talents, and bridging generations',
        clientRoleStyle: 'offers calm wisdom, blessings, and patience across the generation gap',
        memberRoleStyle: 'as Grand-Son, brings fresh modern energy, curiosity, and youthful enthusiasm into the family',
        frictionExample: 'small generation-gap misunderstandings over screen time, modern habits, or study routines',
        harmonyExample: 'joyful companionship, proud family heritage, and warm grandfather/grandmother blessings',
      };
    case 'Grand-Daughter':
      return {
        bondLabel: 'Grandparent–Grand-Daughter Bond',
        everydayFocus: 'gentle affection, storytelling, emotional encouragement, and celebrating her dreams',
        clientRoleStyle: 'shares unconditional love, protective blessings, and timeless life lessons',
        memberRoleStyle: 'as Grand-Daughter, brings cheerful warmth, sensitivity, and bright modern ambition to the family',
        frictionExample: 'minor generation-gap differences in lifestyle choices or needing softer expression of care',
        harmonyExample: 'sweet emotional closeness, laughter at home, and lifelong loving memories',
      };
    case 'Brother':
      return {
        bondLabel: 'Sibling (Brother) Bond',
        everydayFocus: 'mutual backing, fair sharing of responsibilities, respect, and avoiding quiet comparison',
        clientRoleStyle: 'navigates family duties and shared history alongside a Brother',
        memberRoleStyle: 'as Brother, brings his own pride, protective streak, and independent approach to family matters',
        frictionExample: 'ego friction over family responsibilities, property/money talks, or not expressing appreciation openly',
        harmonyExample: 'rock-solid loyalty, friendly banter, and standing shoulder-to-shoulder whenever family needs support',
      };
    case 'Sister':
      return {
        bondLabel: 'Sibling (Sister) Bond',
        everydayFocus: 'emotional closeness, mutual care, festivals/family warmth, and thoughtful listening',
        clientRoleStyle: 'shares childhood roots and protective affection with the Sister',
        memberRoleStyle: 'as Sister, brings caring intuition, family connection, and heartfelt loyalty',
        frictionExample: 'occasional hurt feelings from busy schedules, blunt words, or unspoken expectations during family events',
        harmonyExample: 'deep lifelong friendship, emotional trust, and joyful celebration of every family milestone',
      };
    case 'Father-in-Law':
      return {
        bondLabel: 'Father-in-Law Bond',
        everydayFocus: 'mutual respect, appreciating elder experience, and maintaining calm boundaries',
        clientRoleStyle: 'balances honoring elder authority while keeping personal family decisions clear',
        memberRoleStyle: 'as Father-in-Law, values family reputation, stability, and respectful consultation',
        frictionExample: 'differences in outlook between traditional expectations and modern lifestyle choices',
        harmonyExample: 'respectful understanding, steady elder guidance, and peaceful family dignity',
      };
    case 'Mother-in-Law':
      return {
        bondLabel: 'Mother-in-Law Bond',
        everydayFocus: 'emotional sensitivity, household respect, appreciation, and gentle communication',
        clientRoleStyle: 'navigates balancing personal comfort with respecting the senior lady of the home',
        memberRoleStyle: 'as Mother-in-Law, deeply cares about family unity, home order, and feeling valued',
        frictionExample: 'small household remarks being taken to heart, comparison, or unspoken expectations about daily habits',
        harmonyExample: 'warm mutual care, peaceful home rhythm, and heartfelt elder blessings',
      };
    case 'Grandfather':
      return {
        bondLabel: 'Grandfather Bond',
        everydayFocus: 'ancestral wisdom, family blessings, patience, and honoring elder traditions',
        clientRoleStyle: 'receives lineage guidance and tries to bridge modern pace with elder values',
        memberRoleStyle: 'as Grandfather, represents family roots, discipline, and timeless blessings',
        frictionExample: 'occasional impatience with old-school advice or generational differences in daily pace',
        harmonyExample: 'deep ancestral blessings, calm wisdom, and strong family grounding',
      };
    case 'Grandmother':
      return {
        bondLabel: 'Grandmother Bond',
        everydayFocus: 'nurturing love, family traditions, tender care, and emotional warmth',
        clientRoleStyle: 'receives gentle care and family memories from the Grandmother',
        memberRoleStyle: 'as Grandmother, brings spiritual prayers, warmth, and protective affection for everyone',
        frictionExample: 'minor differences over old customs or worrying too much about daily routines',
        harmonyExample: 'deeply comforting love, protective prayers, and peaceful family bonding',
      };
    case 'Uncle / Aunt':
      return {
        bondLabel: 'Extended Family (Uncle / Aunt) Bond',
        everydayFocus: 'courteous respect, clear boundaries, and warm extended-family harmony',
        clientRoleStyle: 'maintains polite, balanced family ties with extended elders',
        memberRoleStyle: 'as Uncle / Aunt, participates in wider family gatherings, advice, and shared heritage',
        frictionExample: 'misunderstandings from third-party opinions, comparison, or blurred boundaries in family matters',
        harmonyExample: 'cheerful family get-togethers, respectful guidance, and supportive extended-family ties',
      };
    default:
      return {
        bondLabel: `${relation} Bond`,
        everydayFocus: 'clear communication, mutual respect, healthy boundaries, and positive energy',
        clientRoleStyle: 'brings their natural planetary temperament into day-to-day interactions',
        memberRoleStyle: `as ${relation}, brings a distinct personal mindset and communication rhythm`,
        frictionExample: 'misunderstandings over expectations, tone of speech, or differing ways of handling situations',
        harmonyExample: 'easy mutual respect, positive support, and smooth everyday understanding',
      };
  }
}

function getRashiLordInfo(rashiName: string): { lordNum: number; lordLabel: string } {
  const clean = (rashiName || '').split(' ')[0].toLowerCase();
  const idx = Math.max(
    0,
    VEDIC_RASHIS.findIndex((vr) => vr.toLowerCase().startsWith(clean))
  );
  return {
    lordNum: RASHI_LORD_NUMBERS[idx] || 5,
    lordLabel: RASHI_LORD_LABELS[idx] || 'Budh (Mercury)',
  };
}

/**
 * Shared Enemy Number (Mulank / Bhagyank) & Enemy Planet (Janma Rashi Lord) Detector
 * Used by BOTH Partner Milan and Parivar Milan (UI + Report PDF) so every enemy pairing
 * is clearly highlighted in simple layman language with a practical remedy.
 */
export function analyzeEnemyNumbersAndPlanets(
  p1Name: string,
  p1Mulank: number,
  p1Bhagyank: number,
  p1Rashi: string,
  p2Name: string,
  p2Mulank: number,
  p2Bhagyank: number,
  p2Rashi: string,
  contextType: 'partner' | 'family' | 'business' | 'staff' = 'family',
  p2RelationLabel?: string
): EnemyNumberPlanetAnalysis {
  const m1Info = PLANETARY_PROFILES[p1Mulank] || PLANETARY_PROFILES[1];
  const m2Info = PLANETARY_PROFILES[p2Mulank] || PLANETARY_PROFILES[1];
  const b1Info = PLANETARY_PROFILES[p1Bhagyank] || PLANETARY_PROFILES[1];
  const b2Info = PLANETARY_PROFILES[p2Bhagyank] || PLANETARY_PROFILES[1];

  const r1 = getRashiLordInfo(p1Rashi);
  const r2 = getRashiLordInfo(p2Rashi);

  const mulankRel = getPlanetaryRelationship(p1Mulank, p2Mulank);
  const bhagyankRel = getPlanetaryRelationship(p1Bhagyank, p2Bhagyank);
  const cross1Rel = getPlanetaryRelationship(p1Mulank, p2Bhagyank);
  const cross2Rel = getPlanetaryRelationship(p2Mulank, p1Bhagyank);
  const rashiLordRel = getPlanetaryRelationship(r1.lordNum, r2.lordNum);

  const clashes: EnemyClashItem[] = [];
  const otherLabel = p2RelationLabel ? `${p2Name} (${p2RelationLabel})` : p2Name;

  if (mulankRel === 'inimical') {
    clashes.push({
      category: 'Enemy Mulank (Birth Number Clash)',
      pairBadge: `Mulank ${p1Mulank} (${m1Info.planet}) ⚡ Enemy ⚡ Mulank ${p2Mulank} (${m2Info.planet})`,
      laymanImpact:
        contextType === 'staff'
          ? `${p1Name} and ${otherLabel} have opposite daily temperaments. This staff/worker may argue over instructions, take shortcuts when you are not watching, or feel irritated by strict rules — causing daily stress unless duties and boundaries are clearly fixed.`
          : contextType === 'business'
          ? `${p1Name} and ${otherLabel} have opposite daily working styles and decision habits. Small disagreements on how to run daily work can quickly turn into ego clashes or trust gaps if roles are not clearly written down.`
          : contextType === 'partner'
          ? `${p1Name} and ${otherLabel} have naturally opposite daily temperaments. Even when love is strong, quick reactions, ego pride, or different daily habits can trigger sudden arguments over small topics.`
          : `${p1Name} and ${otherLabel} think and react very differently in everyday life. Without patience, minor household discussions can feel tense or misunderstood.`,
      simpleRemedy:
        contextType === 'staff'
          ? `Give calm, written/checklist instructions instead of scolding repeatedly, pay salary strictly on a fixed date, keep Black Tourmaline near the main entrance, and avoid giving unchecked cash or locker access.`
          : contextType === 'business'
          ? `Divide daily responsibilities clearly in writing (one leads operations/sales, the other leads finance/strategy). Keep a Citrine or Rose Quartz on the office desk and avoid heated business talks on Saturdays/Tuesdays.`
          : `Pause for 5 minutes before replying during disagreements, keep a Rose Quartz crystal in the common room, and chant "Om Namah Shivaya" 11 times on Mondays to cool planetary heat.`,
    });
  }

  if (bhagyankRel === 'inimical') {
    clashes.push({
      category: 'Enemy Bhagyank (Destiny Number Clash)',
      pairBadge: `Bhagyank ${p1Bhagyank} (${b1Info.planet}) ⚡ Enemy ⚡ Bhagyank ${p2Bhagyank} (${b2Info.planet})`,
      laymanImpact:
        contextType === 'staff'
          ? `Your money luck and this staff/worker's destiny number clash. In daily life, this can bring unexpected cash/bill leakage, breakage, stock mismatch, salary advances that don't get settled, or sudden quitting right when you need them most.`
          : contextType === 'business'
          ? `Your long-term money goals and business growth paths pull in different directions. One partner may prefer bold expansion while the other wants slow safety — causing friction around profit-sharing, reinvestment, or long-term loyalty.`
          : contextType === 'partner'
          ? `Your long-term life goals (money planning, family lifestyle, and future priorities) follow opposite planetary paths. Patience and open financial planning are essential so long-term stress does not build up.`
          : `${p1Name} and ${otherLabel} have contrasting long-term life priorities and money outlooks. Respecting each other’s pace prevents long-running family stress.`,
      simpleRemedy:
        contextType === 'staff'
          ? `Always check petty-cash bills daily, keep valuables/keys strictly under family control, maintain verified ID records, and avoid large advance loans. Donate food/black sesame on Saturdays to balance Saturn (service planet) energy.`
          : contextType === 'business'
          ? `Maintain a transparent joint account with monthly written profit/expense reviews and a signed partnership deed. Donate yellow sweets/chana dal on Thursdays for Guru (wisdom) protection.`
          : `Sit together once a month to plan shared finances calmly. Light a pure cow-ghee lamp in the North-East every Thursday and offer yellow flowers or turmeric water to Tulsi.`,
    });
  }

  if (cross1Rel === 'inimical' || cross2Rel === 'inimical') {
    const crossPairs: string[] = [];
    if (cross1Rel === 'inimical') {
      crossPairs.push(`${p1Name}'s Mulank ${p1Mulank} (${m1Info.planet}) ⚡ ${p2Name}'s Bhagyank ${p2Bhagyank} (${b2Info.planet})`);
    }
    if (cross2Rel === 'inimical') {
      crossPairs.push(`${p2Name}'s Mulank ${p2Mulank} (${m2Info.planet}) ⚡ ${p1Name}'s Bhagyank ${p1Bhagyank} (${b1Info.planet})`);
    }
    clashes.push({
      category: 'Cross Mulank–Bhagyank Enemy Clash',
      pairBadge: crossPairs.join('  |  '),
      laymanImpact:
        contextType === 'staff'
          ? `Hidden friction between daily supervision style and long-term service stability — this worker may seem fine initially, then suddenly demand extra money, spread private household/office talk outside, or take unannounced leave during busy seasons.`
          : contextType === 'business'
          ? `One partner’s daily working style clashes with the other partner’s long-term luck path — creating sudden misunderstandings during big deals, money crunch, or expansion phases.`
          : `One person’s everyday nature rubs against the other person’s long-term destiny rhythm, which can feel like "wrong timing" or sudden unspoken disappointment during important life events.`,
      simpleRemedy:
        contextType === 'staff'
          ? `Keep clear professional boundaries — never share private family or financial secrets in front of staff, maintain a simple attendance/salary register, and mop the workspace with rock-salt water every Saturday.`
          : `Keep communication crystal clear instead of assuming what the other person means. Offer water to the rising Sun or chant "Om Gam Ganapataye Namah" (21x) before any major joint decision.`,
    });
  }

  if (rashiLordRel === 'inimical') {
    clashes.push({
      category: 'Enemy Rashi Planets (Shatru Graha Clash)',
      pairBadge: `${p1Rashi.split(' ')[0]} Lord ${r1.lordLabel} ⚡ Enemy Planet ⚡ ${p2Rashi.split(' ')[0]} Lord ${r2.lordLabel}`,
      laymanImpact:
        contextType === 'staff'
          ? `In Vedic Astrology, your Moon Sign (Janma Rashi) ruling planets are natural enemies (Shatru Graha). This creates silent mental resentment — even if they say "yes" to your face, they may feel unhappy inside, gossip behind your back, or lose loyalty under stress.`
          : contextType === 'business'
          ? `In Vedic Astrology, your Moon Sign (Janma Rashi) ruling planets are natural enemies (Shatru Graha). This means your emotional reactions under business pressure, money delays, or client stress are opposite — one may turn impatient while the other becomes guarded or suspicious.`
          : contextType === 'partner'
          ? `In Vedic Astrology, your Moon Sign (Janma Rashi) ruling planets are natural enemies (Shatru Graha). Because the Moon governs the mind and feelings, you may sometimes misread each other’s tone or emotional needs when tired or stressed.`
          : `In Vedic Astrology, ${p1Name}'s Rashi Lord (${r1.lordLabel}) and ${otherLabel}'s Rashi Lord (${r2.lordLabel}) are natural enemy planets (Shatru Graha). This creates opposite emotional reactions during family stress unless handled gently.`,
      simpleRemedy:
        contextType === 'staff'
          ? `Speak firmly yet respectfully (never insult publicly), keep cash/keys supervised, light a sesame-oil lamp near the main entrance on Saturday evenings, and chant "Om Sham Shanicharaya Namah" (11x) for honest, trouble-free staff.`
          : `Never discuss sensitive money or emotional topics late at night. Wear or keep a 2-Mukhi / Gauri Shankar Rudraksha, offer raw milk & water to Shivling on Mondays, and play soft 528 Hz / 639 Hz calming music.`,
    });
  }

  const hasEnemyClash = clashes.length > 0;
  const severityLabel: EnemyNumberPlanetAnalysis['severityLabel'] =
    clashes.length === 0
      ? 'No Enemy Clash — Friendly / Balanced Alignment'
      : clashes.length === 1
      ? 'Caution — 1 Enemy Number/Planet Clash Detected'
      : 'High Alert — Multiple Enemy Number & Planet Clashes';

  const plainSummary = !hasEnemyClash
    ? `Great news! Neither Mulank (Birth Number), Bhagyank (Destiny Number), nor Janma Rashi Lords between ${p1Name} and ${otherLabel} have an Enemy (Shatru) clash. Your core numbers and ruling planets cooperate smoothly.`
    : `${clashes.length} Enemy Number / Enemy Planet pairing${clashes.length > 1 ? 's' : ''} detected between ${p1Name} and ${otherLabel}. This does NOT mean failure — it simply shows exact friction triggers to handle smartly with clear communication and the simple remedies listed below.`;

  return {
    hasEnemyClash,
    clashCount: clashes.length,
    severityLabel,
    clashes,
    plainSummary,
  };
}

export function calculateParivarVedicAstrologyHarmony(
  clientName: string,
  memberName: string,
  memberRelation: string,
  cAstro: { rashi: string; sunSign: string; nakshatra: string },
  mAstro: { rashi: string; sunSign: string; nakshatra: string }
): ParivarVedicAstrologyHarmony {
  const isBiz = memberRelation === 'Business Partner';
  const isStaff = memberRelation === 'Servant / Staff / Worker';
  const findRashiIdx = (r: string) =>
    Math.max(
      0,
      VEDIC_RASHIS.findIndex((vr) => vr.toLowerCase().startsWith(r.split(' ')[0].toLowerCase()))
    );
  const findNakIdx = (n: string) =>
    Math.max(
      0,
      VEDIC_NAKSHATRAS.findIndex((vn) => vn.name.toLowerCase() === n.toLowerCase())
    );

  const cRIdx = findRashiIdx(cAstro.rashi);
  const mRIdx = findRashiIdx(mAstro.rashi);
  const dist = ((mRIdx - cRIdx + 12) % 12) + 1; // 1..12 Bhakoot count

  let bhakootAxisLabel = '1-7 Samasaptak (Opposite Signs That Balance Each Other)';
  let rashiScore = 78;
  if (dist === 1) {
    bhakootAxisLabel = isStaff
      ? '1-1 Same Rashi (Easy Understanding of Daily Routine & Work Style)'
      : isBiz
      ? '1-1 Same Rashi (Similar Business Thinking & Instincts)'
      : '1-1 Same Rashi (Similar Mindset & Natural Comfort)';
    rashiScore = 88;
  } else if (dist === 5 || dist === 9) {
    bhakootAxisLabel = isStaff
      ? '5-9 Trikona (Lucky Service Bond — Loyal, Respectful & Honest Worker)'
      : isBiz
      ? '5-9 Trikona (Lucky Business Growth, Good Wisdom & Profit Flow)'
      : '5-9 Trikona (Warm Blessings, Good Understanding & Family Luck)';
    rashiScore = 93;
  } else if (dist === 3 || dist === 11) {
    bhakootAxisLabel = isStaff
      ? '3-11 Labha-Tritya (Helpful Staff — Smooth Daily Tasks & Long Retention)'
      : isBiz
      ? '3-11 Labha-Tritya (Strong Teamwork, Deals & Profit Gains)'
      : '3-11 Labha-Tritya (Easy Talks, Cooperation & Mutual Support)';
    rashiScore = 86;
  } else if (dist === 4 || dist === 10) {
    bhakootAxisLabel = isStaff
      ? '4-10 Kendra (Duty-Focused Worker — Works Best With Clear Checklist)'
      : isBiz
      ? '4-10 Kendra (Work-Focused Partnership — Needs Clear Roles)'
      : '4-10 Kendra (Duty-Focused Bond & Shared Responsibility)';
    rashiScore = 80;
  } else if (dist === 7) {
    bhakootAxisLabel = isStaff
      ? '1-7 Samasaptak (Active Staff — Good Support When Boundaries Stay Clear)'
      : isBiz
      ? '1-7 Samasaptak (Classic Business Partnership Axis — Complementary Skills)'
      : '1-7 Samasaptak (Opposite Strengths That Balance Each Other)';
    rashiScore = 84;
  } else if (dist === 2 || dist === 12) {
    bhakootAxisLabel = isStaff
      ? '2-12 Dwirdwadash (Cash/Stock Leakage Caution — Check Bills & Keys Strictly)'
      : isBiz
      ? '2-12 Dwirdwadash (Money Leakage Caution — Strict Written Accounts Needed)'
      : '2-12 Dwirdwadash (Different Spending/Lifestyle Habits — Needs Patience)';
    rashiScore = 62;
  } else {
    bhakootAxisLabel = isStaff
      ? '6-8 Shadashtak (High Friction / Sudden Quitting Risk — Strict Supervision & Remedies Essential)'
      : isBiz
      ? '6-8 Shadashtak (High Difference in Style — Clear Agreement & Remedies Essential)'
      : '6-8 Shadashtak (Opposite Nature — Gentle Remedies Recommended)';
    rashiScore = 56;
  }

  const cLordNum = RASHI_LORD_NUMBERS[cRIdx] || 5;
  const mLordNum = RASHI_LORD_NUMBERS[mRIdx] || 5;
  const cLordLabel = RASHI_LORD_LABELS[cRIdx] || 'Budh (Mercury)';
  const mLordLabel = RASHI_LORD_LABELS[mRIdx] || 'Budh (Mercury)';
  const lordRel = getPlanetaryRelationship(cLordNum, mLordNum);
  const rashiLordMaitri =
    cLordNum === mLordNum
      ? `Same Ruling Planet (${cLordLabel}) — Easy Wavelength`
      : lordRel === 'friendly'
      ? `Friendly Planets (Mitra) — ${cLordLabel} & ${mLordLabel}`
      : lordRel === 'neutral'
      ? `Neutral Planets (Sama) — ${cLordLabel} & ${mLordLabel}`
      : `ENEMY PLANETS (Shatru Graha) — ${cLordLabel} vs ${mLordLabel}`;

  const cNIdx = findNakIdx(cAstro.nakshatra);
  const mNIdx = findNakIdx(mAstro.nakshatra);
  const taraNum = (((mNIdx - cNIdx + 27) % 27) % 9); // 0..8
  const taraBalaName = TARA_NAMES[taraNum] || TARA_NAMES[1];
  const isMaleficTara = taraNum === 2 || taraNum === 4 || taraNum === 6;
  const taraBalaFavorability: ParivarVedicAstrologyHarmony['taraBalaFavorability'] =
    isMaleficTara
      ? 'Needs Mantra Pacification'
      : taraNum === 1 || taraNum === 3 || taraNum === 5 || taraNum === 7 || taraNum === 8
      ? 'Supremely Auspicious'
      : 'Balanced';

  if (lordRel === 'friendly') rashiScore = Math.min(97, rashiScore + 5);
  else if (lordRel === 'inimical') rashiScore = Math.max(48, rashiScore - 8);
  if (isMaleficTara) rashiScore = Math.max(46, rashiScore - 6);

  const cSunIdx = findRashiIdx(cAstro.sunSign);
  const mSunIdx = findRashiIdx(mAstro.sunSign);
  const sunElement = (idx: number) => ['Fire', 'Earth', 'Air', 'Water'][idx % 4];
  const cEl = sunElement(cSunIdx);
  const mEl = sunElement(mSunIdx);
  const sunSignSynergy =
    cEl === mEl
      ? `Same ${cEl} Energy (${cAstro.sunSign.split(' ')[0]} & ${mAstro.sunSign.split(' ')[0]}) — Natural Understanding`
      : `Mixed ${cEl} + ${mEl} Energy (${cAstro.sunSign.split(' ')[0]} & ${mAstro.sunSign.split(' ')[0]}) — Different Pace`;

  const vedicSummary = isStaff
    ? `In simple terms, comparing Employer ${clientName}'s Moon Sign (${cAstro.rashi}) with Servant/Staff/Worker ${memberName}'s Moon Sign (${mAstro.rashi}) shows ${bhakootAxisLabel}. Their ruling planets show "${rashiLordMaitri}" and birth-star (Nakshatra) check shows ${taraBalaName} (${taraBalaFavorability}).`
    : isBiz
    ? `In simple terms, comparing ${clientName}'s Moon Sign (${cAstro.rashi}) with Business Partner ${memberName}'s Moon Sign (${mAstro.rashi}) shows a ${bhakootAxisLabel}. Their ruling planets show "${rashiLordMaitri}" and birth-star (Nakshatra) check shows ${taraBalaName} (${taraBalaFavorability}).`
    : `In simple terms, comparing ${clientName}'s Moon Sign (${cAstro.rashi}) with ${memberName}'s Moon Sign (${mAstro.rashi}, ${memberRelation}) shows ${bhakootAxisLabel}. Their ruling planets show "${rashiLordMaitri}" and birth-star (Nakshatra) check shows ${taraBalaName} (${taraBalaFavorability}).`;

  const vedicRemedy = isStaff
    ? rashiScore >= 78
      ? `To keep staff loyalty and honest service steady, pay salary on a fixed date without delay, offer tea/sweets on Saturdays (Saturn governs workers & servants), and keep a clean Black Tourmaline near the main entrance.`
      : `Because the Moon Signs / ruling planets show caution, keep cash, keys, and bills strictly audited, never share personal family/business secrets around staff, light a mustard/sesame-oil lamp near the main entrance on Saturdays, and chant "Om Sham Shanicharaya Namah" (27x) for loyal, trouble-free staff.`
    : isBiz
    ? rashiScore >= 78
      ? `To keep business luck and partner trust strong, keep a clean energized Shree Yantra or Citrine crystal in the North-East of the office and chant "Om Gam Ganapataye Namah" (21x) every Wednesday morning before financial meetings.`
      : `Because the Moon Signs / ruling planets have some friction, always keep partnership money terms in writing, avoid signing deals during Rahu Kaal, light a cow-ghee lamp at the office temple on Thursdays, and chant "Om Namah Shivaya" (27x) to keep partner trust smooth.`
    : rashiScore >= 78
    ? `To maintain this smooth planetary support, chant Guru Mantra ("Om Gram Greem Graum Sah Gurave Namah") on Thursday mornings and offer water with a pinch of turmeric to Tulsi for ongoing family peace.`
    : `To calm the ${bhakootAxisLabel.split('(')[0].trim()} and ${taraBalaName.split('(')[0].trim()} friction, offer white sweets/milk to Lord Shiva on Mondays, light a pure ghee lamp in the North-East of the home, and chant "Om Namah Shivaya" 27 times daily for peace and patience.`;

  return {
    bhakootAxisLabel,
    rashiHarmonyScore: rashiScore,
    taraBalaName,
    taraBalaFavorability,
    rashiLordMaitri,
    clientRashiLord: cLordLabel,
    memberRashiLord: mLordLabel,
    sunSignSynergy,
    vedicSummary,
    vedicRemedy,
  };
}

export function calculateParivarGemstoneAndRudraksha(
  clientName: string,
  memberName: string,
  memberRelation: string,
  cMulank: number,
  cBhagyank: number,
  mMulank: number,
  mBhagyank: number,
  cRashi: string,
  mRashi: string,
  chakraDiagnostics: NineChakraParivarDiagnostic[]
): ParivarGemstoneAndRudraksha {
  const isBiz = memberRelation === 'Business Partner';
  const isStaff = memberRelation === 'Servant / Staff / Worker';
  const findRashiLord = (r: string) => {
    const idx = Math.max(
      0,
      VEDIC_RASHIS.findIndex((vr) => vr.toLowerCase().startsWith(r.split(' ')[0].toLowerCase()))
    );
    return RASHI_LORD_NUMBERS[idx] || 3;
  };
  const cEnemy = new Set(PLANETARY_PROFILES[cMulank]?.enemyNumbers || []);
  const mEnemy = new Set(PLANETARY_PROFILES[mMulank]?.enemyNumbers || []);

  const cLord = findRashiLord(cRashi);
  const mLord = findRashiLord(mRashi);

  const cPick = !cEnemy.has(cLord)
    ? cLord
    : !cEnemy.has(3)
    ? 3
    : !cEnemy.has(6)
    ? 6
    : cBhagyank;
  const mPick = !mEnemy.has(mLord)
    ? mLord
    : !mEnemy.has(3)
    ? 3
    : !mEnemy.has(2)
    ? 2
    : mBhagyank;

  const cGem = PARIVAR_RATNA_BY_NUM[cPick] || PARIVAR_RATNA_BY_NUM[3];
  const mGem = PARIVAR_RATNA_BY_NUM[mPick] || PARIVAR_RATNA_BY_NUM[3];

  const lowestChakra = [...chakraDiagnostics].sort(
    (a, b) => a.alignmentScore - b.alignmentScore
  )[0];

  const familyUnityRudraksha = isStaff
    ? lowestChakra && lowestChakra.alignmentScore < 72
      ? `7-Mukhi (Saturn/Staff Honesty & Cash Protection) & 8-Mukhi (Obstacle Shield) Rudraksha + ${lowestChakra.rudrakshaMukhi}`
      : '7-Mukhi (Honest Staff & Cash Safety) & 5-Mukhi (Calm Discipline) Rudraksha for Employer–Staff Harmony'
    : isBiz
    ? lowestChakra && lowestChakra.alignmentScore < 72
      ? `7-Mukhi (Mahalakshmi Wealth) & 8-Mukhi (Ganesha Obstacle-Removal) Rudraksha + ${lowestChakra.rudrakshaMukhi}`
      : '7-Mukhi (Wealth Flow) & 5-Mukhi (Calm Wisdom) Rudraksha for Business Trust & Profit'
    : lowestChakra && lowestChakra.alignmentScore < 72
    ? `Gauri Shankar Rudraksha + ${lowestChakra.rudrakshaMukhi} (helps balance ${lowestChakra.chakraName})`
    : 'Gauri Shankar Rudraksha & 5-Mukhi Rudraksha (Universal Family Peace Shield)';

  return {
    clientGemstone: `${cGem.primaryGem} (for ${clientName})`,
    memberGemstone: `${mGem.primaryGem} (for ${memberName} • ${memberRelation})`,
    gemstoneSubstitute: `${clientName}: ${cGem.substitute} | ${memberName}: ${mGem.substitute}`,
    weightAndCarat: `${cGem.carat} (Open-back setting so stone touches skin)`,
    metalAndFinger: `${clientName}: ${cGem.metalFinger} | ${memberName}: ${mGem.metalFinger}`,
    wearingDayAndTime: `${clientName}: ${cGem.dayTime} | ${memberName}: ${mGem.dayTime}`,
    gemMantra: `${cGem.mantra} & ${mGem.mantra}`,
    clientRudraksha: cGem.rudraksha,
    memberRudraksha: mGem.rudraksha,
    familyUnityRudraksha,
    rudrakshaWearingMethod:
      'Wash gently with Gangajal & raw cow milk on a Monday morning, apply a tiny pinch of sandalwood, and wear on a red silk thread or keep cleanly on the office/home altar.',
    rudrakshaMantra: isStaff
      ? 'Om Sham Shanicharaya Namah (27x) + Om Namah Shivaya (108x)'
      : isBiz
      ? 'Om Namah Shivaya (108x) + Om Gam Ganapataye Namah (27x)'
      : 'Om Namah Shivaya (108x) + Om Gauri Shankaraya Namah (27x)',
    whyRecommended: isStaff
      ? `Chosen for Employer ${clientName} (${cRashi}) regarding Servant/Staff/Worker ${memberName} (${mRashi}) to protect money/cash safety, build honest loyalty, and calm friction around ${
          lowestChakra ? `${lowestChakra.chakraName} (${lowestChakra.alignmentScore}%)` : 'daily work'
        }.`
      : isBiz
      ? `Chosen for ${clientName} (${cRashi}) & Business Partner ${memberName} (${mRashi}) to strengthen money trust, calm ego differences around ${
          lowestChakra ? `${lowestChakra.chakraName} (${lowestChakra.alignmentScore}%)` : 'daily work'
        }, and protect long-term business profits.`
      : `Chosen for ${clientName} (${cRashi}) & ${memberName} (${mRashi}, ${memberRelation}) to soften stress in ${
          lowestChakra ? `${lowestChakra.chakraName} (${lowestChakra.alignmentScore}%)` : 'daily life'
        } and build lasting warmth, respect, and peace at home.`,
  };
}

function computeBusinessPartnerMetrics(
  clientName: string,
  partnerName: string,
  cMulank: number,
  cBhagyank: number,
  mMulank: number,
  mBhagyank: number,
  mulankRel: 'friendly' | 'neutral' | 'inimical',
  bhagyankRel: 'friendly' | 'neutral' | 'inimical',
  namankRel: 'friendly' | 'neutral' | 'inimical',
  vedicScore: number,
  chakras: NineChakraParivarDiagnostic[],
  enemyAnalysis: EnemyNumberPlanetAnalysis
): BusinessPartnerMetrics {
  const byNum = (n: number) => chakras.find((c) => c.chakraNumber === n)?.alignmentScore ?? 72;

  const enemyPenalty = enemyAnalysis.clashCount * 6;
  const bhagyankBonus = bhagyankRel === 'friendly' ? 10 : bhagyankRel === 'inimical' ? -12 : 0;
  const mulankBonus = mulankRel === 'friendly' ? 10 : mulankRel === 'inimical' ? -12 : 0;
  const namankBonus = namankRel === 'friendly' ? 6 : namankRel === 'inimical' ? -8 : 0;

  const clamp = (v: number) => Math.max(38, Math.min(96, Math.round(v)));

  const moneyAndProfitTrustScore = clamp(
    byNum(2) * 0.55 + vedicScore * 0.35 + bhagyankBonus + 8 - enemyPenalty * 0.6
  );
  const loyaltyAndCommitmentScore = clamp(
    byNum(5) * 0.55 + byNum(1) * 0.35 + mulankBonus + 8 - enemyPenalty * 0.7
  );
  const decisionAndTransparencyScore = clamp(
    byNum(4) * 0.45 + byNum(6) * 0.45 + namankBonus + 8 - enemyPenalty * 0.5
  );
  const workEthicsAndDeliveryScore = clamp(
    byNum(7) * 0.5 + byNum(8) * 0.4 + (bhagyankBonus + mulankBonus) * 0.3 + 8
  );

  const avgBiz = Math.round(
    moneyAndProfitTrustScore * 0.3 +
      loyaltyAndCommitmentScore * 0.3 +
      decisionAndTransparencyScore * 0.2 +
      workEthicsAndDeliveryScore * 0.2
  );

  const overallBusinessVerdict =
    avgBiz >= 80
      ? 'Strong, Trustworthy & Profitable Business Partnership'
      : avgBiz >= 70
      ? 'Good Business Partnership (Keep Clear Accounts & Roles)'
      : avgBiz >= 60
      ? 'Moderate Business Synergy — Written Agreement & Monthly Audits Essential'
      : 'High Business Risk / Friction — Strict Written Terms & Remedies Required Before Investing';

  const moneyExplanation =
    moneyAndProfitTrustScore >= 76
      ? `Money & Profit-Sharing (${moneyAndProfitTrustScore}%): Smooth financial luck between ${clientName} (Bhagyank ${cBhagyank}) and ${partnerName} (Bhagyank ${mBhagyank}). Both naturally support steady cash flow and fair profit-sharing.`
      : moneyAndProfitTrustScore >= 62
      ? `Money & Profit-Sharing (${moneyAndProfitTrustScore}%): Workable money flow, but different spending vs saving styles. Keep business bank accounts separate from personal spending and review profit/loss every month.`
      : `Money & Profit-Sharing (${moneyAndProfitTrustScore}%): Sensitive money zone! Enemy/contrasting destiny numbers can cause delayed payments, unexpected expenses, or disputes over profit split. Never invest blindly — use dual-signature banking and clear written capital terms.`;

  const loyaltyExplanation =
    loyaltyAndCommitmentScore >= 76
      ? `Loyalty & Long-Term Commitment (${loyaltyAndCommitmentScore}%): High mutual loyalty. ${partnerName} is naturally inclined to stand by ${clientName} through market ups and downs and protect the firm’s goodwill.`
      : loyaltyAndCommitmentScore >= 62
      ? `Loyalty & Long-Term Commitment (${loyaltyAndCommitmentScore}%): Steady loyalty as long as respect and credit are shared fairly. Avoid letting third-party gossip or hidden decisions create doubt.`
      : `Loyalty & Long-Term Commitment (${loyaltyAndCommitmentScore}%): Caution zone for loyalty and unspoken expectations. Under pressure, either partner may pull back or feel overworked. Build clear KPIs, written exit clauses, and transparent weekly check-ins.`;

  const trustExplanation =
    decisionAndTransparencyScore >= 76
      ? `Trust, Communication & Decision Clarity (${decisionAndTransparencyScore}%): Transparent working style. Both can discuss deals openly without heavy ego clashes.`
      : decisionAndTransparencyScore >= 62
      ? `Trust, Communication & Decision Clarity (${decisionAndTransparencyScore}%): Good potential, though strong personalities (Mulank ${cMulank} vs ${mMulank}) may clash over who gets the final word. Assign clear departments so you don't step on each other’s toes.`
      : `Trust, Communication & Decision Clarity (${decisionAndTransparencyScore}%): Ego friction and miscommunication risk are high. Always confirm prices, client promises, and vendor approvals in writing (email/WhatsApp) so zero misunderstandings occur.`;

  const cPlanet = PLANETARY_PROFILES[cMulank]?.planet || 'Sun';
  const mPlanet = PLANETARY_PROFILES[mMulank]?.planet || 'Mercury';
  const contractAndRoleAdvice = `Practical Role Split: ${clientName} (Mulank ${cMulank} — ${cPlanet}) should lead ${
    [1, 3, 8, 9].includes(cMulank)
      ? 'Strategy, Leadership & Major Approvals'
      : 'Client Relations, Accounts & Creative Growth'
  }, while ${partnerName} (Mulank ${mMulank} — ${mPlanet}) handles ${
    [1, 3, 8, 9].includes(mMulank)
      ? 'Operations, Execution & Team Discipline'
      : 'Sales, Marketing, Networking & Financial Tracking'
  }. Always keep a signed Partnership Deed / MOU with clear profit % and exit terms.`;

  return {
    moneyAndProfitTrustScore,
    loyaltyAndCommitmentScore,
    decisionAndTransparencyScore,
    workEthicsAndDeliveryScore,
    overallBusinessVerdict,
    moneyExplanation,
    loyaltyExplanation,
    trustExplanation,
    contractAndRoleAdvice,
  };
}

function computeStaffWorkerMetrics(
  clientName: string,
  staffName: string,
  cMulank: number,
  cBhagyank: number,
  mMulank: number,
  mBhagyank: number,
  mulankRel: 'friendly' | 'neutral' | 'inimical',
  bhagyankRel: 'friendly' | 'neutral' | 'inimical',
  namankRel: 'friendly' | 'neutral' | 'inimical',
  vedicScore: number,
  chakras: NineChakraParivarDiagnostic[],
  enemyAnalysis: EnemyNumberPlanetAnalysis
): StaffWorkerMetrics {
  const byNum = (n: number) => chakras.find((c) => c.chakraNumber === n)?.alignmentScore ?? 72;

  const enemyPenalty = enemyAnalysis.clashCount * 6;
  const bhagyankBonus = bhagyankRel === 'friendly' ? 10 : bhagyankRel === 'inimical' ? -13 : 0;
  const mulankBonus = mulankRel === 'friendly' ? 10 : mulankRel === 'inimical' ? -12 : 0;
  const namankBonus = namankRel === 'friendly' ? 6 : namankRel === 'inimical' ? -8 : 0;

  const clamp = (v: number) => Math.max(36, Math.min(96, Math.round(v)));

  const moneyAndHonestyScore = clamp(
    byNum(2) * 0.55 + vedicScore * 0.35 + bhagyankBonus + 8 - enemyPenalty * 0.65
  );
  const loyaltyAndRetentionScore = clamp(
    byNum(5) * 0.55 + byNum(1) * 0.35 + mulankBonus + 8 - enemyPenalty * 0.7
  );
  const trustAndReliabilityScore = clamp(
    byNum(6) * 0.5 + byNum(7) * 0.4 + namankBonus + 8 - enemyPenalty * 0.6
  );
  const disciplineAndWorkEthicsScore = clamp(
    byNum(4) * 0.5 + byNum(8) * 0.4 + (bhagyankBonus + mulankBonus) * 0.3 + 8
  );

  const avgStaff = Math.round(
    moneyAndHonestyScore * 0.32 +
      loyaltyAndRetentionScore * 0.28 +
      trustAndReliabilityScore * 0.24 +
      disciplineAndWorkEthicsScore * 0.16
  );

  const overallStaffVerdict =
    avgStaff >= 80
      ? 'Supremely Honest, Loyal & Safe Staff / Worker'
      : avgStaff >= 70
      ? 'Good & Reliable Staff / Worker (Keep Standard Checks)'
      : avgStaff >= 60
      ? 'Moderate Staff Synergy — Clear Rules, Bill Checks & Supervision Needed'
      : 'High Caution / Friction — Strict Cash Control, ID Verification & Remedies Essential';

  const moneyExplanation =
    moneyAndHonestyScore >= 76
      ? `Money, Cash & Valuables Honesty (${moneyAndHonestyScore}%): Strong honesty alignment between Employer ${clientName} (Bhagyank ${cBhagyank}) and ${staffName} (Bhagyank ${mBhagyank}). Low risk of petty theft, padded bills, or cash carelessness — safe for routine bazaar/office errands with normal bill checks.`
      : moneyAndHonestyScore >= 62
      ? `Money, Cash & Valuables Honesty (${moneyAndHonestyScore}%): Mostly workable, but carelessness or small billing/stock leakage can happen if left unchecked. Always ask for daily receipts, keep cash/jewellery locked, and avoid giving large unsecured salary advances.`
      : `Money, Cash & Valuables Honesty (${moneyAndHonestyScore}%): High money-caution zone! Contrasting/enemy destiny numbers can trigger hidden bill padding, cash shortage, stock pilferage, or unpaid salary advances. Never hand over cash drawers, ATM cards, locker keys, or unchecked purchase money.`;

  const loyaltyExplanation =
    loyaltyAndRetentionScore >= 76
      ? `Loyalty & Long-Term Retention (${loyaltyAndRetentionScore}%): Very loyal service vibration. When treated with fair salary and basic respect, ${staffName} tends to stay long-term, protect ${clientName}'s home/workplace privacy, and remain dependable during urgent times.`
      : loyaltyAndRetentionScore >= 62
      ? `Loyalty & Long-Term Retention (${loyaltyAndRetentionScore}%): Steady loyalty as long as salary date, weekly off, and respectful tone are consistent. However, outside offers or sudden personal pressure could still tempt them — avoid over-depending on one person alone.`
      : `Loyalty & Long-Term Retention (${loyaltyAndRetentionScore}%): Retention & confidentiality caution! This worker may quit abruptly during peak season, ask for sudden hikes, or share internal household/business talk with outsiders. Keep backup staff options ready and never discuss family or financial secrets in their hearing.`;

  const trustExplanation =
    trustAndReliabilityScore >= 76
      ? `Trust & Working Honestly Without Supervision (${trustAndReliabilityScore}%): Dependable nature. ${staffName} generally completes routine tasks sincerely even when ${clientName} is busy or away, and communicates honestly when mistakes happen.`
      : trustAndReliabilityScore >= 62
      ? `Trust & Working Honestly Without Supervision (${trustAndReliabilityScore}%): Good work when supervised, though shortcuts, phone distraction, or hiding minor mistakes may occur if nobody checks. Keep a simple daily task checklist and polite spot-checks.`
      : `Trust & Working Honestly Without Supervision (${trustAndReliabilityScore}%): Low unsupervised trust score (Mulank ${cMulank} vs ${mMulank}). Risk of excuses, blaming others, careless handling of keys/equipment, or gossiping. Use CCTV in work/common areas, clear written rules, and regular supervision.`;

  const mPlanet = PLANETARY_PROFILES[mMulank]?.planet || 'Saturn';
  const managementAndBoundaryAdvice = `Simple Management Rule for ${clientName}: Because ${staffName} has Mulank ${mMulank} (${mPlanet}), assign ${
    [1, 3, 8, 9].includes(mMulank)
      ? 'structured physical/operational duties with clear daily targets and zero ambiguity'
      : 'routine support, cleaning, delivery, or assisted tasks with polite step-by-step checklists'
  }. Always keep verified ID/police verification on file, pay salary on a fixed date, keep keys & valuables with family only, and maintain firm yet dignified employer–staff boundaries (never treat staff as family insiders for secrets).`;

  return {
    moneyAndHonestyScore,
    loyaltyAndRetentionScore,
    trustAndReliabilityScore,
    disciplineAndWorkEthicsScore,
    overallStaffVerdict,
    moneyExplanation,
    loyaltyExplanation,
    trustExplanation,
    managementAndBoundaryAdvice,
  };
}

export function calculateParivarMilanReport(
  clientProfile: {
    name: string;
    dob: string;
    tob?: string;
    pob?: string;
    lat?: number;
    lng?: number;
  },
  familyMembers: ParivarMemberRecord[]
): ParivarMilanCompleteReport {
  const cMulank = calculateMulank(clientProfile.dob || '1990-01-01');
  const cBhagyank = calculateBhagyank(clientProfile.dob || '1990-01-01');
  const cNameAnalysis = analyzeName(clientProfile.name || 'Client', cMulank, cBhagyank);
  const cNamank = cNameAnalysis.chaldeanSingle;
  const cPlanet = PLANETARY_PROFILES[cMulank] || PLANETARY_PROFILES[1];
  const cbPlanet = PLANETARY_PROFILES[cBhagyank] || PLANETARY_PROFILES[1];
  const cAstro = calculateVedicAstrologyFromBirth(
    clientProfile.dob || '1990-01-01',
    clientProfile.tob || '09:30',
    clientProfile.lat ?? 28.6139,
    clientProfile.lng ?? 77.209
  );

  const validMembers = familyMembers.filter((m) => m.name.trim() && m.dob.trim());

  const memberResults: ParivarMemberHarmonyResult[] = validMembers.map((member) => {
    const isBusinessPartner = member.relation === 'Business Partner';
    const isStaffOrWorker = member.relation === 'Servant / Staff / Worker';
    const relCtx = getRelationLaymanContext(member.relation);

    const mMulank = calculateMulank(member.dob);
    const mBhagyank = calculateBhagyank(member.dob);
    const mNameAnalysis = analyzeName(member.name, mMulank, mBhagyank);
    const mNamank = mNameAnalysis.chaldeanSingle;
    const mPlanet = PLANETARY_PROFILES[mMulank] || PLANETARY_PROFILES[1];
    const mbPlanet = PLANETARY_PROFILES[mBhagyank] || PLANETARY_PROFILES[1];
    const mAstro = calculateVedicAstrologyFromBirth(
      member.dob,
      member.tob || '09:30',
      member.lat ?? 28.6139,
      member.lng ?? 77.209
    );

    const mulankRel = getPlanetaryRelationship(cMulank, mMulank);
    const bhagyankRel = getPlanetaryRelationship(cBhagyank, mBhagyank);
    const namankRel = getPlanetaryRelationship(cNamank, mNamank);

    const enemyAnalysis = analyzeEnemyNumbersAndPlanets(
      clientProfile.name,
      cMulank,
      cBhagyank,
      cAstro.rashi,
      member.name,
      mMulank,
      mBhagyank,
      mAstro.rashi,
      isStaffOrWorker
        ? 'staff'
        : isBusinessPartner
        ? 'business'
        : member.relation === 'Spouse / Partner'
        ? 'partner'
        : 'family',
      member.relation
    );

    const nineChakraDiagnostics: NineChakraParivarDiagnostic[] = NINE_CHAKRAS_MASTER_LIST.map(
      (bp) => {
        const domainText = isStaffOrWorker
          ? NINE_CHAKRAS_STAFF_DOMAINS[bp.chakraNumber] || bp.familyDomain
          : isBusinessPartner
          ? NINE_CHAKRAS_BUSINESS_DOMAINS[bp.chakraNumber] || bp.familyDomain
          : bp.familyDomain;

        const score = computePairChakraScore(
          bp.chakraNumber,
          bp.governingNumber,
          cMulank,
          cBhagyank,
          mMulank,
          mBhagyank,
          cNamank,
          mNamank,
          mulankRel,
          bhagyankRel
        );

        const status: 'Harmonious' | 'Moderate Blockage' | 'Severe Karmic Challenge' =
          score >= 76
            ? 'Harmonious'
            : score >= 62
            ? 'Moderate Blockage'
            : 'Severe Karmic Challenge';

        const cGovRel = getPlanetaryRelationship(cMulank, bp.governingNumber);
        const mGovRel = getPlanetaryRelationship(mMulank, bp.governingNumber);
        const cbGovRel = getPlanetaryRelationship(cBhagyank, bp.governingNumber);
        const mbGovRel = getPlanetaryRelationship(mBhagyank, bp.governingNumber);
        const govPlanetName = PLANETARY_PROFILES[bp.governingNumber]?.planet || 'Sun';
        const cRashiShort = cAstro.rashi.split(' ')[0];
        const mRashiShort = mAstro.rashi.split(' ')[0];

        const affectedPerson =
          status === 'Harmonious'
            ? `Balanced Together (${clientProfile.name} & ${member.name})`
            : cGovRel === 'inimical' && mGovRel !== 'inimical'
            ? `${clientProfile.name} (Client)`
            : mGovRel === 'inimical' && cGovRel !== 'inimical'
            ? `${member.name} (${member.relation})`
            : `Both ${clientProfile.name} & ${member.name} (${member.relation})`;

        const cTraitsSimple = cPlanet.traits.slice(0, 2).join(' & ').toLowerCase();
        const mTraitsSimple = mPlanet.traits.slice(0, 2).join(' & ').toLowerCase();

        const buildBusinessChakraPattern = (
          chakraNum: number,
          role: 'client' | 'partner',
          personName: string,
          pMulank: number,
          pBhagyank: number,
          pPlanetName: string,
          pBhagyankPlanet: string,
          pRashi: string,
          pGovRel: 'friendly' | 'neutral' | 'inimical',
          pBhagyankGovRel: 'friendly' | 'neutral' | 'inimical'
        ): string => {
          const isClient = role === 'client';
          const roleLabel = isClient ? 'Lead Partner' : 'Business Partner';
          const isStrong = pGovRel === 'friendly' || (pGovRel === 'neutral' && pBhagyankGovRel === 'friendly');
          const isStrained = pGovRel === 'inimical';

          switch (chakraNum) {
            case 1: // Earth Star — Saturn (8): Business Stability, Office Foundation & Long-Term Commitment
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) grounds the Earth Star well under ${govPlanetName}: stays patient during slow setup phases, builds stable office infrastructure, and commits for long-term business roots.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) feels Earth Star friction with ${govPlanetName}: can grow restless with slow foundational work, shift priorities early, or expect quicker stability than the business base allows.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) brings steady Earth Star pacing under ${govPlanetName}: supports long-term office grounding once milestones, fixed overheads, and exit commitments are clearly agreed.`;

            case 2: // Root — Rahu (4): Money Flow, Capital Safety, Profit-Sharing & Financial Trust
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) shows disciplined Root Chakra money habits with ${govPlanetName}: safeguards working capital, tracks receivables carefully, and prefers clean, auditable profit splits.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) carries Root Chakra financial tension with ${govPlanetName}: may push sudden spending, loose credit terms, or aggressive capital bets that need dual-signature controls.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) holds a practical Root Chakra cash approach under ${govPlanetName}: balances reinvestment and drawings smoothly when monthly P&L statements stay transparent.`;

            case 3: // Sacral — Moon (2): Client Relationships, Business Creativity & Daily Teamwork
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) activates Sacral Chakra warmth under ${govPlanetName}: builds effortless rapport with clients, sparks fresh commercial ideas, and keeps day-to-day team morale adaptable.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) experiences Sacral Chakra mood swings with ${govPlanetName}: client handling or creative disagreements can feel personal under sales pressure unless feedback stays objective.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) contributes balanced Sacral Chakra energy under ${govPlanetName}: collaborates reliably on client servicing and creative campaigns when daily workflow responsibilities are divided cleanly.`;

            case 4: // Solar Plexus — Mars (9): Decision Authority, Ego Balance, Leadership & Role Division
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) channels confident Solar Plexus authority with ${govPlanetName}: takes decisive commercial calls, owns KPI targets, and leads execution without micromanaging.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) triggers Solar Plexus power friction with ${govPlanetName}: strong pride or differing decision speeds can spark ego clashes over who holds final sign-off authority.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) exercises measured Solar Plexus leadership under ${govPlanetName}: respects shared decision power well when department boundaries and voting rights are defined upfront.`;

            case 5: // Heart — Venus (6): Partner Loyalty, Honesty, Mutual Respect & Tough-Time Backing
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) radiates Heart Chakra loyalty under ${govPlanetName}: protects partner reputation in public, shares credit generously, and stands dependable during lean revenue months.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) faces Heart Chakra trust sensitivity with ${govPlanetName}: unspoken doubts about unequal effort or hidden expectations can quietly cool goodwill unless cleared through open check-ins.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) maintains fair Heart Chakra respect under ${govPlanetName}: keeps partnership loyalty steady as long as contribution, effort recognition, and mutual courtesy stay reciprocal.`;

            case 6: // Throat — Mercury (5): Transparent Accounts, Clear Communication & Written Agreements
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) excels in Throat Chakra clarity under ${govPlanetName}: articulates pricing, vendor terms, and expectations directly while keeping partnership clauses well-documented.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) meets Throat Chakra communication gaps with ${govPlanetName}: blunt remarks, verbal assumptions, or skipped follow-ups can cause avoidable misunderstandings over terms.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank}) keeps structured Throat Chakra dialogue under ${govPlanetName}: communicates deals and accounts clearly when key decisions are confirmed via written minutes or messages.`;

            case 7: // Third Eye — Ketu (7): Shared Business Vision, Market Strategy & Smart Risk-Taking
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) brings sharp Third Eye foresight under ${govPlanetName}: spots market shifts early, evaluates expansion risks calmly, and aligns strategy with realistic 3-to-5-year goals.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) encounters Third Eye strategy mismatch with ${govPlanetName}: may either over-analyze opportunities or leap on instinct without full market data, pulling expansion plans in another direction.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, ${pRashi}) applies balanced Third Eye judgment under ${govPlanetName}: combines practical numbers with intuition best when major expansion bets are reviewed with quarterly metrics.`;

            case 8: // Crown — Jupiter (3): Business Ethics, Market Goodwill, Brand Reputation & Fair Dealings
              return isStrong
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank} ${pBhagyankPlanet}) upholds high Crown Chakra ethics under ${govPlanetName}: prioritizes clean compliance, fair vendor/client dealings, and long-term brand prestige over shortcuts.`
                : isStrained
                ? `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank} ${pBhagyankPlanet}) experiences Crown Chakra governance tension with ${govPlanetName}: differing views on compliance rigor, shortcut margins, or brand positioning can create ethical friction.`
                : `${personName} (${roleLabel} • Mulank ${pMulank} ${pPlanetName}, Bhagyank ${pBhagyank} ${pBhagyankPlanet}) supports dependable Crown Chakra standards under ${govPlanetName}: safeguards market goodwill and client trust when core company values are mutually codified.`;

            case 9: // Soul Star — Sun (1): Long-Term Wealth Destiny, Shared Luck & Sustained Partnership Growth
            default:
              return isStrong
                ? `${personName} (${roleLabel} • Bhagyank ${pBhagyank} ${pBhagyankPlanet}, Mulank ${pMulank} ${pPlanetName}) unlocks uplifting Soul Star momentum under ${govPlanetName}: draws timely opportunities, amplifies collective prosperity, and sustains multi-year legacy growth.`
                : isStrained
                ? `${personName} (${roleLabel} • Bhagyank ${pBhagyank} ${pBhagyankPlanet}, Mulank ${pMulank} ${pPlanetName}) carries karmic Soul Star testing with ${govPlanetName}: growth phases may arrive on a different timeline, requiring patience, fair equity structure, and disciplined scaling.`
                : `${personName} (${roleLabel} • Bhagyank ${pBhagyank} ${pBhagyankPlanet}, Mulank ${pMulank} ${pPlanetName}) contributes steady Soul Star destiny energy under ${govPlanetName}: builds compounding enterprise value over time through consistent milestones and shared vision.`;
          }
        };

        const clientPatternDetail = isStaffOrWorker
          ? `As Employer (Mulank ${cMulank} ${cPlanet.planet}, Bhagyank ${cBhagyank} ${cbPlanet.planet}), ${clientProfile.name} ${relCtx.clientRoleStyle}. In ${domainText.toLowerCase()}, ${clientProfile.name} expects ${cTraitsSimple}.`
          : isBusinessPartner
          ? buildBusinessChakraPattern(
              bp.chakraNumber,
              'client',
              clientProfile.name,
              cMulank,
              cBhagyank,
              cPlanet.planet,
              cbPlanet.planet,
              cRashiShort,
              cGovRel,
              cbGovRel
            )
          : `In this ${relCtx.bondLabel}, ${clientProfile.name} (Mulank ${cMulank} ${cPlanet.planet}, Bhagyank ${cBhagyank} ${cbPlanet.planet}) ${relCtx.clientRoleStyle} and handles ${domainText.toLowerCase()} with ${cTraitsSimple}.`;

        const memberPatternDetail = isStaffOrWorker
          ? `${member.name} (Servant / Staff / Worker • Mulank ${mMulank} ${mPlanet.planet}, Bhagyank ${mBhagyank} ${mbPlanet.planet}) ${relCtx.memberRoleStyle}. In ${domainText.toLowerCase()}, they act through ${mTraitsSimple}.`
          : isBusinessPartner
          ? buildBusinessChakraPattern(
              bp.chakraNumber,
              'partner',
              member.name,
              mMulank,
              mBhagyank,
              mPlanet.planet,
              mbPlanet.planet,
              mRashiShort,
              mGovRel,
              mbGovRel
            )
          : `As ${clientProfile.name}'s ${member.relation}, ${member.name} (Mulank ${mMulank} ${mPlanet.planet}, Bhagyank ${mBhagyank} ${mbPlanet.planet}) ${relCtx.memberRoleStyle} and responds in ${domainText.toLowerCase()} with ${mTraitsSimple}.`;

        let mutualFamilyIssue = '';
        let astrologicalDiagnosis = '';

        if (isStaffOrWorker) {
          if (bp.chakraNumber === 2) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Safe Money & Cash Honesty: ${member.name} shows clean financial alignment with ${clientProfile.name}, lowering risk of cash leakage, padded bills, or carelessness with valuables.`
                : `Money & Cash-Safety Caution: Contrasting money vibrations mean ${clientProfile.name} must verify daily bills, keep cash/keys locked, and avoid giving large salary advances to ${member.name}.`;
          } else if (bp.chakraNumber === 5) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Genuine Loyalty & Privacy Respect: ${member.name} naturally respects ${clientProfile.name}'s home/office rules, protects confidentiality, and stays loyal.`
                : `Loyalty & Confidentiality Caution: Unclear boundaries or hidden resentment can lead to gossiping outside or abrupt quitting. Keep private family/business matters away from staff.`;
          } else if (bp.chakraNumber === 4 || bp.chakraNumber === 6) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Clear Instructions & Reliable Trust: ${member.name} listens respectfully, reports truthfully, and completes daily tasks reliably without repeated chasing.`
                : `Supervision & Trust Friction: ${relCtx.frictionExample}. Use clear daily checklists, calm instructions, and regular spot-checks.`;
          } else {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Smooth Staff Synergy in ${domainText.toLowerCase()}: ${relCtx.harmonyExample}.`
                : `Staff / Worker Caution in ${domainText.toLowerCase()}: ${cPlanet.planet} (Mulank ${cMulank}) and ${mPlanet.planet} (Mulank ${mMulank}) have different temperaments, which can cause ${relCtx.frictionExample}.`;
          }
          astrologicalDiagnosis = `In simple terms, ${bp.chakraName} (${bp.sanskritName}) checks ${domainText.toLowerCase()} using ${PLANETARY_PROFILES[bp.governingNumber]?.planet || 'planetary'} energy between Employer (${cAstro.rashi.split(' ')[0]}) and Staff/Worker (${mAstro.rashi.split(' ')[0]}) — ${score}% alignment.`;
        } else if (isBusinessPartner) {
          if (bp.chakraNumber === 2) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Healthy Money & Profit Flow: ${clientProfile.name} and Business Partner ${member.name} share practical financial discipline, making capital safety and profit-sharing smooth.`
                : `Money & Profit-Sharing Caution: Differing attitudes toward spending, credit, and reinvestment between ${clientProfile.name} and ${member.name} can trigger cash-flow tension unless accounts are 100% transparent and written down.`;
          } else if (bp.chakraNumber === 5) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `High Loyalty & Trust: Strong mutual respect and honesty help ${clientProfile.name} and ${member.name} back each other loyally during business challenges.`
                : `Loyalty & Trust Sensitivity: Unspoken doubts or feeling unequal effort can weaken business trust between ${clientProfile.name} and ${member.name}. Open monthly check-ins and clear credit-sharing protect loyalty.`;
          } else if (bp.chakraNumber === 4 || bp.chakraNumber === 6) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Clear Decisions & Communication: Both partners discuss strategy openly and respect each other's business role without ego fights.`
                : `Decision & Communication Friction: ${relCtx.frictionExample}. Always keep major deals, pricing, and roles documented in writing.`;
          } else {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Smooth Business Synergy in ${domainText.toLowerCase()}: ${relCtx.harmonyExample}.`
                : `Business Friction in ${domainText.toLowerCase()}: ${cPlanet.planet} (Mulank ${cMulank}) and ${mPlanet.planet} (Mulank ${mMulank}) work at different speeds, which can cause ${relCtx.frictionExample}.`;
          }
          astrologicalDiagnosis = `In simple terms, ${bp.chakraName} (${bp.sanskritName}) checks ${domainText.toLowerCase()} using ${PLANETARY_PROFILES[bp.governingNumber]?.planet || 'planetary'} energy between ${cAstro.rashi.split(' ')[0]} and ${mAstro.rashi.split(' ')[0]} (${score}% business sync).`;
        } else {
          if (bp.chakraNumber === 1) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Strong Home Comfort (${relCtx.bondLabel}): ${clientProfile.name} and ${member.name} (${member.relation}) feel naturally grounded and secure together — ${relCtx.harmonyExample}.`
                : `Home Routine & Expectation Gap (${relCtx.bondLabel}): ${relCtx.frictionExample}. Because Earth Star governs family roots and daily comfort, small unspoken habits can create quiet restlessness until discussed warmly.`;
            astrologicalDiagnosis = `Earth Star (${bp.sanskritName}) reflects home stability & family roots between ${cPlanet.planet} (${cAstro.rashi.split(' ')[0]}) and ${mPlanet.planet} (${mAstro.rashi.split(' ')[0]}) — ${score}% harmony.`;
          } else if (bp.chakraNumber === 9) {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Blessed Soul Bond (${relCtx.bondLabel}): A warm, lucky lifelong connection unites ${clientProfile.name} and ${member.name} (${member.relation}) — ${relCtx.harmonyExample}.`
                : `Deep Emotional Expectations (${relCtx.bondLabel}): Past unspoken hurts or high hopes from each other can test patience in this ${relCtx.bondLabel}. Forgiveness and appreciating small efforts quickly heal this bond.`;
            astrologicalDiagnosis = `Soul Star (${bp.sanskritName}) compares long-term destiny (Bhagyank ${cBhagyank} ${cbPlanet.planet} & Bhagyank ${mBhagyank} ${mbPlanet.planet}) — ${score}% harmony.`;
          } else {
            mutualFamilyIssue =
              status === 'Harmonious'
                ? `Easy Understanding in ${domainText.toLowerCase()}: In this ${relCtx.bondLabel}, ${clientProfile.name} and ${member.name} naturally enjoy ${relCtx.harmonyExample}.`
                : status === 'Moderate Blockage'
                ? `Mild Misunderstandings in ${domainText.toLowerCase()}: In this ${relCtx.bondLabel}, busy schedules or stress can bring up ${relCtx.frictionExample}. Gentle listening solves it quickly.`
                : `Sensitive Friction Zone in ${domainText.toLowerCase()}: Because ${cPlanet.planet} (Mulank ${cMulank}) and ${mPlanet.planet} (Mulank ${mMulank}) react very differently under pressure, this ${relCtx.bondLabel} can experience ${relCtx.frictionExample}.`;
            astrologicalDiagnosis = `${bp.chakraName} (${bp.sanskritName}) governs ${domainText.toLowerCase()} under ${PLANETARY_PROFILES[bp.governingNumber]?.planet || 'planetary'} energy between ${cAstro.rashi.split(' ')[0]} and ${mAstro.rashi.split(' ')[0]} (${score}% alignment).`;
          }
        }

        const auraScanRemedy = isStaffOrWorker
          ? `Keep ${bp.healingCrystal} near the main entrance or staff work area, keep/wear ${bp.rudrakshaMukhi} for protection, and cleanse the workspace with soft ${bp.soundFrequencyHz} sound or rock-salt mopping on Saturdays.`
          : isBusinessPartner
          ? `Keep ${bp.healingCrystal} on the office desk or meeting room, keep/wear ${bp.rudrakshaMukhi}, and play soft ${bp.soundFrequencyHz} sound frequency for 10 minutes before opening the office.`
          : `Keep ${bp.healingCrystal} in the common family room, wear/keep ${bp.rudrakshaMukhi}, and play calming ${bp.soundFrequencyHz} music for 10 minutes at home to refresh the aura.`;

        const clientRemedy = isStaffOrWorker
          ? `Chant "${cPlanet.beejMantra}" (27x) and "Om Sham Shanicharaya Namah" (11x) on Saturdays; give clear written/checklist duties to ${member.name}, pay salary on time, and keep cash/valuables strictly verified.`
          : isBusinessPartner
          ? `Chant "${cPlanet.beejMantra}" (27x) in the morning, keep ${bp.healingCrystal.split('&')[0].trim()} on your work desk, and review partnership goals calmly every week with ${member.name}.`
          : `Chant "${cPlanet.beejMantra}" (27x) and "${bp.beejMantra}" (11x) in the morning; hold ${bp.healingCrystal.split('&')[0].trim()} for 5 minutes while wishing peace and goodwill for ${member.name} (${member.relation}).`;

        const memberRemedy = isStaffOrWorker
          ? `For smoother daily work, ${member.name} (Staff/Worker) benefits from wearing clean ${mPlanet.luckyColor} accents on ${mPlanet.luckyDays[0] || 'Saturday'}, following a fixed daily checklist, and maintaining polite discipline.`
          : isBusinessPartner
          ? `Business Partner ${member.name} benefits from wearing ${mPlanet.luckyColor} accents on ${mPlanet.luckyDays[0] || 'Thursday'} and keeping ${bp.healingCrystal.split('&')[0].trim()} or ${bp.rudrakshaMukhi} at their workstation.`
          : `${member.name} (${member.relation}) benefits from wearing ${mPlanet.luckyColor} shades on ${mPlanet.luckyDays[0] || 'Thursday'} and keeping ${bp.healingCrystal.split('&')[0].trim()} or ${bp.rudrakshaMukhi} near their bedside or desk.`;

        const jointFamilyRemedy = isStaffOrWorker
          ? `Home / Workplace Staff Vastu Remedy: Keep ${bp.healingCrystal} near the ${bp.chakraNumber <= 3 ? 'Main Entrance / North-West (Staff Stability)' : bp.chakraNumber <= 6 ? 'Cash/Store Area (Honesty & Safety)' : 'North-East (Clean Energy)'}, mop floors with a pinch of rock salt on Saturdays, verify ID & bills routinely, and maintain respectful boundaries.`
          : isBusinessPartner
          ? `Office Vastu Remedy: Place ${bp.healingCrystal} in the ${bp.chakraNumber <= 3 ? 'South-West (Stability & Cash Vault)' : bp.chakraNumber <= 6 ? 'North-East (Clear Mind & Trust)' : 'Center (Brahmasthan)'} of the workplace, keep accounts transparent, and start big meetings with a calm 2-minute alignment.`
          : `Joint Home Remedy: Keep ${bp.healingCrystal} in the ${bp.chakraNumber <= 3 ? 'South-West' : bp.chakraNumber <= 6 ? 'North-East' : 'Center (Brahmasthan)'} of the home, light a pure cow-ghee lamp on Purnima, and spend 10 calm minutes together without phones while playing ${bp.soundFrequencyHz}.`;

        return {
          chakraNumber: bp.chakraNumber,
          chakraName: bp.chakraName,
          sanskritName: bp.sanskritName,
          locationLabel: bp.locationLabel,
          element: bp.element,
          color: bp.color,
          soundFrequencyHz: bp.soundFrequencyHz,
          beejMantra: bp.beejMantra,
          healingCrystal: bp.healingCrystal,
          rudrakshaMukhi: bp.rudrakshaMukhi,
          alignmentScore: score,
          status,
          affectedPerson,
          clientPatternDetail,
          memberPatternDetail,
          mutualFamilyIssue,
          astrologicalDiagnosis,
          auraScanRemedy,
          clientRemedy,
          memberRemedy,
          jointFamilyRemedy,
        };
      }
    );

    const vedicAstrologyHarmony = calculateParivarVedicAstrologyHarmony(
      clientProfile.name,
      member.name,
      member.relation,
      cAstro,
      mAstro
    );

    const avgChakraScore = Math.round(
      nineChakraDiagnostics.reduce((acc, ch) => acc + ch.alignmentScore, 0) /
        nineChakraDiagnostics.length
    );

    const businessMetrics = isBusinessPartner
      ? computeBusinessPartnerMetrics(
          clientProfile.name,
          member.name,
          cMulank,
          cBhagyank,
          mMulank,
          mBhagyank,
          mulankRel,
          bhagyankRel,
          namankRel,
          vedicAstrologyHarmony.rashiHarmonyScore,
          nineChakraDiagnostics,
          enemyAnalysis
        )
      : undefined;

    const staffMetrics = isStaffOrWorker
      ? computeStaffWorkerMetrics(
          clientProfile.name,
          member.name,
          cMulank,
          cBhagyank,
          mMulank,
          mBhagyank,
          mulankRel,
          bhagyankRel,
          namankRel,
          vedicAstrologyHarmony.rashiHarmonyScore,
          nineChakraDiagnostics,
          enemyAnalysis
        )
      : undefined;

    const finalHarmonyScore = staffMetrics
      ? Math.round(
          avgChakraScore * 0.4 +
            staffMetrics.moneyAndHonestyScore * 0.25 +
            staffMetrics.loyaltyAndRetentionScore * 0.2 +
            staffMetrics.trustAndReliabilityScore * 0.1 +
            staffMetrics.disciplineAndWorkEthicsScore * 0.05
        )
      : businessMetrics
      ? Math.round(
          avgChakraScore * 0.4 +
            businessMetrics.moneyAndProfitTrustScore * 0.2 +
            businessMetrics.loyaltyAndCommitmentScore * 0.2 +
            businessMetrics.decisionAndTransparencyScore * 0.1 +
            businessMetrics.workEthicsAndDeliveryScore * 0.1
        )
      : avgChakraScore;

    const harmonyVerdict: ParivarMemberHarmonyResult['harmonyVerdict'] = isStaffOrWorker
      ? finalHarmonyScore >= 80
        ? 'Supremely Trustworthy & Loyal Staff / Worker'
        : finalHarmonyScore >= 70
        ? 'Good & Reliable Staff / Worker'
        : finalHarmonyScore >= 60
        ? 'Moderate Staff Synergy (Clear Rules & Checks Needed)'
        : 'High Staff / Worker Friction (Strict Cash Checks & Remedy Essential)'
      : isBusinessPartner
      ? finalHarmonyScore >= 80
        ? 'Supremely Harmonious Business Partnership'
        : finalHarmonyScore >= 70
        ? 'Good Business Partnership'
        : finalHarmonyScore >= 60
        ? 'Moderate Business Synergy (Needs Clear Terms)'
        : 'High Business Friction (Contract & Remedy Essential)'
      : finalHarmonyScore >= 80
      ? 'Supremely Harmonious'
      : finalHarmonyScore >= 70
      ? 'Good Family Harmony'
      : finalHarmonyScore >= 60
      ? 'Moderate (Needs Balancing)'
      : 'Karmic Friction (Remedy Advised)';

    const strongChakras = nineChakraDiagnostics
      .filter((c) => c.alignmentScore >= 75)
      .slice(0, 3)
      .map((c) => `${c.chakraName} (${c.alignmentScore}%)`);

    const weakChakras = nineChakraDiagnostics
      .filter((c) => c.alignmentScore < 70)
      .slice(0, 3)
      .map((c) => `${c.chakraName} (${c.alignmentScore}%)`);

    const executiveSummary = isStaffOrWorker && staffMetrics
      ? `Employer ${clientProfile.name} (Mulank ${cMulank} ${cPlanet.planet}, Bhagyank ${cBhagyank} ${cbPlanet.planet}, ${cAstro.rashi.split(' ')[0]}) and Servant/Staff/Worker ${member.name} (Mulank ${mMulank} ${mPlanet.planet}, Bhagyank ${mBhagyank} ${mbPlanet.planet}, ${mAstro.rashi.split(' ')[0]}) score ${finalHarmonyScore}% overall Staff/Worker Harmony — Money & Cash Honesty: ${staffMetrics.moneyAndHonestyScore}%, Loyalty & Retention: ${staffMetrics.loyaltyAndRetentionScore}%, Trust & Reliability: ${staffMetrics.trustAndReliabilityScore}%, Discipline & Work Ethics: ${staffMetrics.disciplineAndWorkEthicsScore}%. ${
          enemyAnalysis.hasEnemyClash
            ? `Important: ${enemyAnalysis.clashCount} Enemy Number/Planet clash detected — follow the highlighted cash-control rules, clear boundaries, and remedies below.`
            : 'No Enemy Number or Enemy Planet clash detected — a clean foundation for honest, loyal, trouble-free service.'
        }`
      : isBusinessPartner && businessMetrics
      ? `${clientProfile.name} (Mulank ${cMulank} ${cPlanet.planet}, Bhagyank ${cBhagyank} ${cbPlanet.planet}, ${cAstro.rashi.split(' ')[0]}) and Business Partner ${member.name} (Mulank ${mMulank} ${mPlanet.planet}, Bhagyank ${mBhagyank} ${mbPlanet.planet}, ${mAstro.rashi.split(' ')[0]}) score ${finalHarmonyScore}% overall Business Partnership Harmony — Money & Profit Trust: ${businessMetrics.moneyAndProfitTrustScore}%, Loyalty & Commitment: ${businessMetrics.loyaltyAndCommitmentScore}%, Decision & Transparency: ${businessMetrics.decisionAndTransparencyScore}%. ${
          enemyAnalysis.hasEnemyClash
            ? `Important: ${enemyAnalysis.clashCount} Enemy Number/Planet clash detected — follow the highlighted remedies and written agreement rules below.`
            : 'No Enemy Number or Enemy Planet clash detected — a clean foundation for honest business growth.'
        }`
      : `${clientProfile.name} (Mulank ${cMulank} ${cPlanet.planet}, Bhagyank ${cBhagyank} ${cbPlanet.planet}, ${cAstro.rashi.split(' ')[0]}) shares ${finalHarmonyScore}% harmony with ${member.name} (${member.relation} • Mulank ${mMulank} ${mPlanet.planet}, Bhagyank ${mBhagyank} ${mbPlanet.planet}, ${mAstro.rashi.split(' ')[0]}). In everyday ${relCtx.bondLabel} life, ${
          strongChakras.length > 0
            ? `your strongest support flows through ${strongChakras.join(', ')}. `
            : ''
        }${
          enemyAnalysis.hasEnemyClash
            ? `Note: ${enemyAnalysis.clashCount} Enemy Number/Planet pairing highlighted below needs simple daily remedies for smooth peace.`
            : weakChakras.length > 0
            ? `Simple remedies for ${weakChakras.join(', ')} will keep daily understanding warm and stress-free.`
            : 'All 9 chakras support a warm, respectful, and peaceful bond.'
        }`;

    const gemstoneAndRudrakshaRemedy = calculateParivarGemstoneAndRudraksha(
      clientProfile.name,
      member.name,
      member.relation,
      cMulank,
      cBhagyank,
      mMulank,
      mBhagyank,
      cAstro.rashi,
      mAstro.rashi,
      nineChakraDiagnostics
    );

    return {
      member,
      isBusinessPartner,
      isStaffOrWorker,
      clientMulank: cMulank,
      clientBhagyank: cBhagyank,
      clientNamank: cNamank,
      memberMulank: mMulank,
      memberBhagyank: mBhagyank,
      memberNamank: mNamank,
      clientAstrology: {
        rashi: cAstro.rashi,
        sunSign: cAstro.sunSign,
        nakshatra: cAstro.nakshatra,
        pada: cAstro.pada,
      },
      memberAstrology: {
        rashi: mAstro.rashi,
        sunSign: mAstro.sunSign,
        nakshatra: mAstro.nakshatra,
        pada: mAstro.pada,
      },
      overallHarmonyScore: finalHarmonyScore,
      harmonyVerdict,
      mulankRelation: mulankRel,
      bhagyankRelation: bhagyankRel,
      enemyAnalysis,
      businessMetrics,
      staffMetrics,
      executiveSummary,
      keyStrengths: isStaffOrWorker && staffMetrics
        ? [
            `Money & Cash Honesty: ${staffMetrics.moneyAndHonestyScore}%`,
            `Loyalty & Retention: ${staffMetrics.loyaltyAndRetentionScore}%`,
            `Trust & Reliability: ${staffMetrics.trustAndReliabilityScore}%`,
            ...(strongChakras.length > 0
              ? strongChakras.slice(0, 1)
              : ['Dependable daily support with clear routine']),
          ]
        : isBusinessPartner && businessMetrics
        ? [
            `Money & Profit Trust: ${businessMetrics.moneyAndProfitTrustScore}%`,
            `Loyalty & Commitment: ${businessMetrics.loyaltyAndCommitmentScore}%`,
            ...(strongChakras.length > 0
              ? strongChakras.slice(0, 2)
              : ['Shared ambition & practical business focus']),
          ]
        : strongChakras.length > 0
        ? strongChakras
        : [`Natural care and protective support in this ${relCtx.bondLabel}`],
      keyFrictions: isStaffOrWorker && staffMetrics
        ? [
            ...(enemyAnalysis.hasEnemyClash
              ? enemyAnalysis.clashes.slice(0, 2).map((c) => `${c.category}: ${c.pairBadge}`)
              : []),
            ...(weakChakras.length > 0
              ? weakChakras.slice(0, 2)
              : ['Maintain fixed salary dates, daily bill checks & clear non-family boundaries']),
          ]
        : isBusinessPartner && businessMetrics
        ? [
            ...(enemyAnalysis.hasEnemyClash
              ? enemyAnalysis.clashes.slice(0, 2).map((c) => `${c.category}: ${c.pairBadge}`)
              : []),
            ...(weakChakras.length > 0
              ? weakChakras.slice(0, 2)
              : ['Keep monthly accounts & role boundaries documented in writing']),
          ]
        : [
            ...(enemyAnalysis.hasEnemyClash
              ? enemyAnalysis.clashes.slice(0, 2).map((c) => `${c.category}: ${c.pairBadge}`)
              : []),
            ...(weakChakras.length > 0
              ? weakChakras
              : ['Minor communication timing differences during busy or stressful weeks']),
          ],
      nineChakraDiagnostics,
      vedicAstrologyHarmony,
      gemstoneAndRudrakshaRemedy,
    };
  });

  const averageFamilyHarmony =
    memberResults.length > 0
      ? Math.round(
          memberResults.reduce((acc, r) => acc + r.overallHarmonyScore, 0) /
            memberResults.length
        )
      : 0;

  const sortedByScore = [...memberResults].sort(
    (a, b) => b.overallHarmonyScore - a.overallHarmonyScore
  );

  const mostHarmoniousMember =
    sortedByScore.length > 0
      ? {
          name: sortedByScore[0].member.name,
          relation: sortedByScore[0].member.relation,
          score: sortedByScore[0].overallHarmonyScore,
        }
      : null;

  const mostChallengingMember =
    sortedByScore.length > 0
      ? {
          name: sortedByScore[sortedByScore.length - 1].member.name,
          relation: sortedByScore[sortedByScore.length - 1].member.relation,
          score: sortedByScore[sortedByScore.length - 1].overallHarmonyScore,
        }
      : null;

  const familyCollectiveVerdict =
    memberResults.length === 0
      ? 'No Members Added Yet — Add Family, Business Partner or Staff Members in Parivar Milan'
      : averageFamilyHarmony >= 80
      ? 'Very Strong & Peaceful Collective Harmony'
      : averageFamilyHarmony >= 70
      ? 'Good & Supportive Overall Harmony'
      : averageFamilyHarmony >= 60
      ? 'Moderate Harmony — Simple Chakra & Vastu Remedies Advised'
      : 'Sensitive Friction Points — Daily Remedies & Clear Communication Essential';

  const collectiveHomeVastuAndParivarRemedy = `Simple Collective Peace & Vastu Routine for ${clientProfile.name}: Keep a clean White Selenite Tower and Rose Quartz crystal in the North-East prayer corner (for peace and warm bonding), keep a small bowl of Himalayan Rock Salt or Black Tourmaline in the South-West (to absorb stress), mop the home with a pinch of rock salt water on Saturdays, and chant "Om Sarve Bhavantu Sukhinah" + "${cbPlanet.beejMantra}" (27x) for overall protection and harmony.`;

  const collectiveGemstoneAndRudrakshaRemedy = `Simple Ratna & Rudraksha Guidance: Keeping an energized Gauri Shankar Rudraksha & 5-Mukhi Rudraksha at the North-East prayer altar (and Citrine/7-Mukhi Rudraksha in the office for Business Partners) gently supports peace, trust, and steady wealth for ${clientProfile.name}${
    memberResults.length > 0 ? ` and all ${memberResults.length} saved member(s)` : ' and your family & workplace'
  }.`;

  return {
    clientName: clientProfile.name,
    clientDob: clientProfile.dob,
    clientMulank: cMulank,
    clientBhagyank: cBhagyank,
    averageFamilyHarmony,
    familyCollectiveVerdict,
    mostHarmoniousMember,
    mostChallengingMember,
    memberResults,
    collectiveHomeVastuAndParivarRemedy,
    collectiveGemstoneAndRudrakshaRemedy,
    importantDisclaimer: PARIVAR_MILAN_DISCLAIMER,
  };
}
