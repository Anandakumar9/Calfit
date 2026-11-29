export interface EducationalTopic {
  id: string;
  title: string;
  category: 'nutrition' | 'training' | 'recovery' | 'hormones';
  summary: string;
  keyPoints: string[];
  safetyBoundary: string;
  sourceTitle: string;
  publisher: string;
  sourceUrl: string;
  reviewedAt: string;
  reviewer: string;
}

export const EDUCATIONAL_TOPICS: EducationalTopic[] = [
  {
    id: 'edu_energy_macros',
    title: 'Energy Balance, Protein & Fibre Basics',
    category: 'nutrition',
    summary:
      'Calorie estimates (BMR and TDEE) are starting approximations. Sustainable progress comes from moderate adjustments, adequate protein, and fibre-rich whole foods.',
    keyPoints: [
      'Mifflin–St Jeor estimates resting energy within roughly ±10% for most adults, not as an exact lab measurement.',
      'Protein around 1.4–2.0 g/kg/day supports muscle maintenance for healthy exercising adults (kept conservative if medical restrictions apply).',
      'Fibre from lentils, vegetables, fruits, oats, and whole grains supports digestion and satiety.',
    ],
    safetyBoundary:
      'Extreme calorie deficits are blocked in Fitwise. Anyone with kidney disease, pregnancy, or an eating-disorder history should consult a registered dietitian or clinician.',
    sourceTitle: 'WHO Healthy Diet & ISSN Nutrient Timing / Protein Guidance',
    publisher: 'WHO / International Society of Sports Nutrition',
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
    reviewedAt: '2026-11-30',
    reviewer: 'Fitwise Editorial Seed (Pending Qualified Dietitian Review)',
  },
  {
    id: 'edu_resistance_progression',
    title: 'Resistance Training & Double Progression',
    category: 'training',
    summary:
      'Gradual overload—adding reps with clean form before increasing weight—builds strength safely without pushing to exhaustion every session.',
    keyPoints: [
      'Beginners progress steadily on 2–3 full-body sessions per week with 2–4 repetitions in reserve (RIR).',
      'Once all planned sets reach the top of your target rep range (e.g., 12 reps), try a small weight increase next session.',
      'Sharp pain, joint catching, or dizziness is a signal to stop immediately—not effort to push through.',
    ],
    safetyBoundary:
      'Exercise templates are general fitness guidance, not physical therapy or rehabilitation prescriptions.',
    sourceTitle: 'ACSM Resistance Training & WHO Physical Activity Guidelines',
    publisher: 'ACSM / World Health Organization',
    sourceUrl: 'https://www.who.int/',
    reviewedAt: '2026-11-30',
    reviewer: 'Fitwise Editorial Seed (Pending Qualified Exercise Professional Review)',
  },
  {
    id: 'edu_sleep_hydration',
    title: 'Sleep, Stress & Hydration Rhythms',
    category: 'recovery',
    summary:
      'Consistent wake times, comfortable wind-down routines, and steady fluid intake support training recovery and daily energy.',
    keyPoints: [
      'Fluid needs vary substantially with ambient heat, sweat rate, diet, and medical factors—never force excessive water.',
      'One short night of sleep does not ruin a training week; adjusting effort slightly keeps momentum calm.',
    ],
    safetyBoundary:
      'Fitwise does not diagnose insomnia or sleep apnoea. Loud snoring with gasping or persistent severe daytime sleepiness warrants medical evaluation.',
    sourceTitle: 'WHO & Public Health Sleep/Hydration Guidance',
    publisher: 'World Health Organization / Public Health Reference',
    sourceUrl: 'https://www.who.int/',
    reviewedAt: '2026-11-30',
    reviewer: 'Fitwise Editorial Seed (Pending Clinical Review)',
  },
  {
    id: 'edu_androgens_hormones',
    title: 'Androgens, Androgen Receptors & Normal Physiology (Education)',
    category: 'hormones',
    summary:
      'Androgens such as testosterone and dihydrotestosterone (DHT) act through intracellular androgen receptors to support normal tissue maintenance, bone density, and muscle protein signalling.',
    keyPoints: [
      'Regular resistance training, adequate total energy intake, sufficient dietary protein, and restorative sleep support normal endocrine health.',
      'Androgen receptor activity is regulated by complex genetics and physiology—no single food, herb, or exercise reliably raises receptor count on demand.',
      'Blood hormone levels cannot be estimated from height, weight, workouts, or chat questionnaires.',
    ],
    safetyBoundary:
      'Fitwise never estimates testosterone, never sells hormone boosters, and never recommends anabolic steroids or SARMs. Suspected hormonal symptoms require qualified clinician testing and care.',
    sourceTitle: 'Endocrine & Sports Physiology Educational Reference',
    publisher: 'NIH Office of Dietary Supplements / Clinical Reference Policy',
    sourceUrl: 'https://ods.od.nih.gov/',
    reviewedAt: '2026-11-30',
    reviewer: 'Fitwise Editorial Seed (Pending Endocrinologist / Clinician Review)',
  },
];
