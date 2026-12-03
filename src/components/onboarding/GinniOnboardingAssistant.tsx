import * as React from 'react';
import { CheckCircle2, Mic, Send, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage, type SupportedLanguage } from '../../context/LanguageContext';
import type { OnboardingFormValues } from '../../schemas/onboarding';
import { ftInToCm } from '../../engine/calculations';
import { sanitizePlainText } from '../../utils/sanitize';
import { startWhisperCapture, type WhisperSession } from '../../utils/whisperRecorder';
import { GinniOceanOrb, type OceanOrbState } from '../ai/GinniOceanOrb';
import { Button } from '../ui/Button';
import { Card, Badge } from '../ui/Card';
import { inputBaseClass } from '../ui/Field';

const STEP_PROMPTS: Record<SupportedLanguage, Record<number, string>> = {
  en: {
    1: 'Welcome! Tell me your name, age, height, and weight—or simply type them below.',
    2: 'What goals matter to you? You can pick or say multiple, like lose fat and build muscle.',
    3: 'Where do you work out, how experienced are you, and what weights can you lift?',
    4: 'What is your diet—non-veg, vegetarian, vegan, or eggetarian—and any food allergies?',
    5: 'How many hours do you sleep, and how much water do you drink daily?',
    6: 'Any knee, back, blood pressure, blood sugar, thyroid, or longevity priorities we should respect?',
    7: 'Review your personalised targets below and tap Create my plan when ready.',
  },
  hi: {
    1: 'नमस्ते! अपना नाम, उम्र, लंबाई और वजन बताएं—या नीचे फॉर्म में भरें।',
    2: 'आपके लक्ष्य क्या हैं? आप फैट कम करना और मसल बढ़ाना दोनों चुन सकते हैं।',
    3: 'आप घर या जिम में कहाँ वर्कआउट करते हैं और आपका अनुभव स्तर क्या है?',
    4: 'आपका भोजन प्रकार क्या है—नॉन-वेज, शाकाहारी, वीगन या एगेटेरियन—और कोई एलर्जी?',
    5: 'आप रोज कितने घंटे सोते हैं और कितना पानी पीते हैं?',
    6: 'क्या घुटने, कमर, बीपी, शुगर या थायराइड से जुड़ी कोई सावधानी है?',
    7: 'नीचे अपने लक्ष्य देखें और तैयार होने पर प्लान बनाएं दबाएं।',
  },
  te: {
    1: 'నమస్కారం! మీ పేరు, వయసు, ఎత్తు మరియు బరువు చెప్పండి—లేదా క్రింది ఫారమ్‌లో టైప్ చేయండి.',
    2: 'మీ లక్ష్యాలు ఏమిటి? కొవ్వు తగ్గడం మరియు కండరాలు పెంచడం రెండూ ఎంచుకోవచ్చు.',
    3: 'మీరు ఎక్కడ వ్యాయామం చేస్తారు, మీ అనుభవం ఏమిటి?',
    4: 'మీ ఆహార పద్ధతి ఏమిటి—నాన్-వెజ్, వెజ్, వీగన్ లేదా ఎగ్—మరియు అలర్జీలు ఉన్నాయా?',
    5: 'మీరు రోజుకు ఎన్ని గంటలు నిద్రపోతారు మరియు ఎంత నీరు తాగుతారు?',
    6: 'మోకాలు, నడుము, బీపీ, షుగర్ లేదా థైరాయిడ్ వంటి జాగ్రత్తలు ఏమైనా ఉన్నాయా?',
    7: 'క్రింది మీ లక్ష్యాలను చూసి ప్లాన్ క్రియేట్ చేయండి నొక్కండి.',
  },
  ta: {
    1: 'வணக்கம்! உங்கள் பெயர், வயது, உயரம் மற்றும் எடையைச் சொல்லுங்கள்—அல்லது கீழே நிரப்பவும்.',
    2: 'உங்கள் இலக்குகள் என்ன? கொழுப்பு குறைப்பு மற்றும் தசை வளர்ச்சி இரண்டையும் தேர்ந்தெடுக்கலாம்.',
    3: 'நீங்கள் எங்கே உடற்பயிற்சி செய்கிறீர்கள், உங்கள் அனுபவம் என்ன?',
    4: 'உங்கள் உணவு முறை என்ன—அசைவம், சைவம், வீகன்—மற்றும் ஒவ்வாமை உள்ளதா?',
    5: 'தினமும் எத்தனை மணி நேரம் தூங்குகிறீர்கள், எவ்வளவு தண்ணீர் குடிக்கிறீர்கள்?',
    6: 'முழங்கால், முதுகு, இரத்த அழுத்தம் அல்லது சர்க்கரை போன்ற கவனங்கள் உள்ளதா?',
    7: 'கீழே உள்ள இலக்குகளை சரிபார்த்து திட்டத்தை உருவாக்கவும்.',
  },
  kn: {
    1: 'ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಹೆಸರು, ವಯಸ್ಸು, ಎತ್ತರ ಮತ್ತು ತೂಕವನ್ನು ಹೇಳಿ—ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    2: 'ನಿಮ್ಮ ಗುರಿಗಳು ಯಾವುವು? ಕೊಬ್ಬು ಕರಗಿಸುವುದು ಮತ್ತು ಸ್ನಾಯು ಬೆಳೆಸುವುದು ಎರಡನ್ನೂ ಆಯ್ಕೆ ಮಾಡಬಹುದು.',
    3: 'ನೀವು ಎಲ್ಲಿ ವ್ಯಾಯಾಮ ಮಾಡುತ್ತೀರಿ ಮತ್ತು ನಿಮ್ಮ ಅನುಭವ ಎಷ್ಟು?',
    4: 'ನಿಮ್ಮ ಆಹಾರ ಪದ್ಧತಿ ಯಾವುದು—ನಾನ್-ವೆಜ್, ಸಸ್ಯಾಹಾರಿ, ವೀಗನ್—ಮತ್ತು ಅಲರ್ಜಿಗಳಿವೆಯೇ?',
    5: 'ನೀವು ದಿನಕ್ಕೆ ಎಷ್ಟು ಗಂಟೆ ನಿದ್ದೆ ಮಾಡುತ್ತೀರಿ ಮತ್ತು ಎಷ್ಟು ನೀರು ಕುಡಿಯುತ್ತೀರಿ?',
    6: 'ಮೊಣಕಾಲು, ಬೆನ್ನು, ಬಿಪಿ, ಶುಗರ್ ಅಥವಾ ಥೈರಾಯ್ಡ್ ಕಾಳಜಿ ಇದೆಯೇ?',
    7: 'ಕೆಳಗಿನ ಗುರಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಪ್ಲಾನ್ ರಚಿಸಿ ಒತ್ತಿರಿ.',
  },
  mr: {
    1: 'नमस्कार! तुमचे नाव, वय, उंची आणि वजन सांगा—किंवा खाली टाइप करा.',
    2: 'तुमची ध्येये काय आहेत? तुम्ही फॅट कमी करणे आणि स्नायू वाढवणे दोन्ही निवडू शकता.',
    3: 'तुम्ही कुठे व्यायाम करता आणि तुमचा अनुभव किती आहे?',
    4: 'तुमचा आहार कोणता—नॉन-व्हेज, शाकाहारी, व्हीगन—आणि कोणती ॲलर्जी आहे का?',
    5: 'तुम्ही दररोज किती तास झोपता आणि किती पाणी पिता?',
    6: 'गुडघे, पाठ, बीपी, शुगर किंवा थायरॉइडची काही काळजी घ्यायची आहे का?',
    7: 'खालील लक्ष्ये तपासा आणि प्लॅन तयार करा दाबा.',
  },
  bn: {
    1: 'নমস্কার! আপনার নাম, বয়স, উচ্চতা এবং ওজন বলুন—অথবা নিচের ফর্মে লিখুন।',
    2: 'আপনার লক্ষ্য কী? ফ্যাট কমানো ও পেশি বাড়ানো দুটিই বেছে নিতে পারেন।',
    3: 'আপনি কোথায় ব্যায়াম করেন এবং আপনার অভিজ্ঞতা কেমন?',
    4: 'আপনার খাদ্যাভ্যাস কী—নন-ভেজ, নিরামিষ, ভেগান—এবং কোনো অ্যালার্জি আছে কি?',
    5: 'আপনি দিনে কত ঘণ্টা ঘুমান এবং কতটা জল পান করেন?',
    6: 'হাঁটু, কোমর, ব্লাড প্রেসার বা সুগারের কোনো সতর্কতা আছে কি?',
    7: 'নিচের লক্ষ্যগুলো দেখে প্ল্যান তৈরি করুন বোতামে চাপ দিন।',
  },
};

export function parseVoiceOnboardingInput(
  rawText: string,
  current: OnboardingFormValues
): { patch: Partial<OnboardingFormValues>; appliedSummary: string[] } {
  const lower = rawText.toLowerCase();
  const patch: Partial<OnboardingFormValues> = {};
  const notes: string[] = [];

  // Name extraction
  const nameMatch = rawText.match(/(?:my name is|name is|call me|i am|this is)\s+([A-Za-z][A-Za-z\s]{1,28})/i);
  if (nameMatch?.[1]) {
    const cleanName = sanitizePlainText(nameMatch[1].split(/[,.]|age|year|height|weight/i)[0] ?? '', 60);
    if (cleanName.length >= 2) {
      patch.displayName = cleanName;
      notes.push(`Name: ${cleanName}`);
    }
  }

  // Age extraction
  const ageMatch = lower.match(/(?:age(?:\s+is)?|i am|i'm)\s*(\d{2})\b|\b(\d{2})\s*(?:years?|yrs?)\s*(?:old)?\b/);
  const ageVal = Number(ageMatch?.[1] ?? ageMatch?.[2]);
  if (ageVal >= 13 && ageVal <= 105) {
    patch.ageYears = ageVal;
    notes.push(`Age: ${ageVal}`);
  }

  // Height (cm or ft/in)
  const ftInMatch = lower.match(/\b(\d)\s*(?:feet|foot|ft|')\s*(\d{1,2})?\s*(?:inches|inch|in|")?\b/);
  const cmMatch = lower.match(/\b(1[0-9]{2}|2[0-4][0-9])\s*cm\b|height\s*(?:is)?\s*(1[0-9]{2}|2[0-4][0-9])\b/);
  if (ftInMatch?.[1]) {
    const cm = Math.round(ftInToCm(Number(ftInMatch[1]), Number(ftInMatch[2] ?? 0)));
    if (cm >= 100 && cm <= 240) {
      patch.heightCm = cm;
      notes.push(`Height: ${cm} cm`);
    }
  } else if (cmMatch?.[1] || cmMatch?.[2]) {
    const cm = Number(cmMatch[1] ?? cmMatch[2]);
    if (cm >= 100 && cm <= 240) {
      patch.heightCm = cm;
      notes.push(`Height: ${cm} cm`);
    }
  }

  // Weight (kg)
  const kgMatch = lower.match(/\b(\d{2,3}(?:\.\d)?)\s*kg\b|weight\s*(?:is)?\s*(\d{2,3}(?:\.\d)?)\b/);
  const kgVal = Number(kgMatch?.[1] ?? kgMatch?.[2]);
  if (kgVal >= 30 && kgVal <= 280) {
    patch.currentWeightKg = kgVal;
    notes.push(`Weight: ${kgVal} kg`);
  }

  // Formula sex
  if (/\b(female|woman|mom|mother|lady|girl)\b/.test(lower)) {
    patch.sexForFormula = 'female';
    notes.push('Formula: female');
  } else if (/\b(male|man|boy|father|dad)\b/.test(lower)) {
    patch.sexForFormula = 'male';
    notes.push('Formula: male');
  }

  // Multi-goals
  const pickedGoals = new Set(current.selectedGoals ?? []);
  if (/(lose\s+fat|fat\s+loss|weight\s+loss|slim|reduce\s+weight)/.test(lower)) {
    pickedGoals.add('lose_fat');
  }
  if (/(build\s+muscle|gain\s+muscle|muscle\s+gain|hypertrophy|tone|bulk)/.test(lower)) {
    pickedGoals.add('build_muscle');
  }
  if (/(recomp|recomposition)/.test(lower)) {
    pickedGoals.add('recomposition');
  }
  if (/(maintain|maintenance)/.test(lower)) {
    pickedGoals.add('maintain');
  }
  if (/(strength|endurance|stamina)/.test(lower)) {
    pickedGoals.add('strength_endurance');
  }
  if (pickedGoals.size > 0 && pickedGoals.size !== (current.selectedGoals?.length ?? 0)) {
    const arr = Array.from(pickedGoals);
    patch.selectedGoals = arr;
    patch.primaryGoal =
      arr.includes('lose_fat') && arr.includes('build_muscle') ? 'recomposition' : arr[0];
    notes.push(`Goals: ${arr.join(' + ')}`);
  }

  // Dietary pattern (important: check non-veg/vegan/eggetarian before veg)
  if (/(non[-\s]?veg|chicken|mutton|meat|fish|omnivore|everything)/.test(lower)) {
    patch.dietaryPattern = 'omnivore';
    notes.push('Diet: Non-Veg');
  } else if (/\bvegan\b|plant\s+only|no\s+dairy/.test(lower)) {
    patch.dietaryPattern = 'vegan';
    notes.push('Diet: Vegan');
  } else if (/\beggetarian\b|veg\s*(?:and|with|\+)\s*egg/.test(lower)) {
    patch.dietaryPattern = 'eggetarian';
    notes.push('Diet: Eggetarian');
  } else if (/\bpescatarian\b/.test(lower)) {
    patch.dietaryPattern = 'pescatarian';
    notes.push('Diet: Pescatarian');
  } else if (/\b(vegetarian|lacto|pure\s+veg|veg\b)/.test(lower)) {
    patch.dietaryPattern = 'vegetarian';
    notes.push('Diet: Vegetarian');
  }

  // Experience & gym weights
  if (/\bintermediate\b/.test(lower)) {
    patch.trainingExperience = 'intermediate';
    notes.push('Level: Intermediate');
  } else if (/\badvanced\b/.test(lower)) {
    patch.trainingExperience = 'advanced';
    notes.push('Level: Advanced');
  } else if (/\b(beginner|new\s+to\s+gym|just\s+started)\b/.test(lower)) {
    patch.trainingExperience = 'beginner';
    notes.push('Level: Beginner');
  }

  const benchMatch = lower.match(/(?:bench|dumbbell)\s*(?:press)?\s*(?:is|with)?\s*(\d{1,3})\s*kg/);
  if (benchMatch?.[1]) {
    patch.dbBenchPerHandKg = Number(benchMatch[1]);
    notes.push(`Bench: ${benchMatch[1]} kg`);
  }

  // Equipment
  const eq = new Set(current.equipment ?? ['bodyweight']);
  if (/\bgym\b|machine|cable|barbell/.test(lower)) {
    eq.add('full_gym');
    eq.add('dumbbells');
    eq.add('barbell');
  }
  if (/\bdumbbell/.test(lower)) eq.add('dumbbells');
  if (/\bband/.test(lower)) eq.add('resistance_bands');
  if (eq.size > (current.equipment?.length ?? 0)) {
    patch.equipment = Array.from(eq);
    notes.push(`Equipment: ${Array.from(eq).join(', ')}`);
  }

  // Health & comfort
  const tags = new Set(current.healthComfortTags ?? []);
  const limits = new Set(current.movementLimitations ?? []);
  if (/\bknee\b/.test(lower)) {
    tags.add('knee_sensitivity');
    limits.add('knee_sensitivity');
  }
  if (/\bback\b|spine|slip\s*disc/.test(lower)) {
    tags.add('lower_back_care');
    limits.add('lower_back_sensitivity');
  }
  if (/\bshoulder\b/.test(lower)) {
    tags.add('shoulder_care');
    limits.add('shoulder_overhead_care');
  }
  if (/(bp|blood pressure|hypertension)/.test(lower)) tags.add('bp_mindful');
  if (/(sugar|diabetes|pcos|pcod)/.test(lower)) tags.add('blood_sugar_steady');
  if (/\bthyroid\b/.test(lower)) tags.add('thyroid_steady');
  if (/(senior|older|longevity|joint|60|55)/.test(lower)) tags.add('longevity_joint_care');
  if (tags.size > (current.healthComfortTags?.length ?? 0)) {
    patch.healthComfortTags = Array.from(tags);
    patch.movementLimitations = Array.from(limits);
    notes.push('Health care noted');
  }

  return { patch, appliedSummary: notes };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function GinniOnboardingAssistant({
  step,
  values,
  onApplyPatch,
  onNextStep,
}: {
  step: number;
  values: OnboardingFormValues;
  onApplyPatch: (patch: Partial<OnboardingFormValues>) => void;
  onNextStep?: () => void;
}) {
  const { language, languageOption, copy } = useLanguage();
  const [minimized, setMinimized] = React.useState(false);
  const [voiceEnabled, setVoiceEnabled] = React.useState(true);
  const [orbState, setOrbState] = React.useState<OceanOrbState>('idle');
  const [quickText, setQuickText] = React.useState('');
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const recRef = React.useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = React.useRef<string | null>(null);
  const whisperRef = React.useRef<WhisperSession | null>(null);

  const stepPrompt = STEP_PROMPTS[language]?.[step] ?? STEP_PROMPTS.en[step] ?? STEP_PROMPTS.en[1];

  const stopAudio = React.useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore
      }
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setOrbState((s) => (s === 'speaking' ? 'idle' : s));
  }, []);

  const speakPrompt = React.useCallback(
    async (text: string) => {
      if (!voiceEnabled || typeof window === 'undefined') return;
      stopAudio();
      setOrbState('speaking');

      if (
        language === 'en' &&
        typeof Audio !== 'undefined' &&
        typeof URL.createObjectURL === 'function' &&
        navigator.onLine !== false
      ) {
        try {
          const res = await fetch('/api/voice/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text.slice(0, 500) }),
          });
          if (res.ok && res.status === 200) {
            const blob = await res.blob();
            if (blob.size > 200) {
              const url = URL.createObjectURL(blob);
              audioUrlRef.current = url;
              const audio = new Audio(url);
              audioRef.current = audio;
              audio.onended = () => setOrbState('idle');
              audio.onerror = () => setOrbState('idle');
              await audio.play();
              return;
            }
          }
        } catch {
          // Fallback to Web Speech
        }
      }

      if ('speechSynthesis' in window) {
        try {
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = languageOption.speechLocale;
          utter.onend = () => setOrbState('idle');
          utter.onerror = () => setOrbState('idle');
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Ignore
        }
      }
      setOrbState('idle');
    },
    [voiceEnabled, language, languageOption.speechLocale, stopAudio]
  );

  React.useEffect(() => {
    setFeedback(null);
    return () => {
      stopAudio();
      whisperRef.current?.cancel();
      whisperRef.current = null;
      recRef.current?.stop();
    };
  }, [step, stopAudio]);

  function handleDictationSubmit(textToParse: string) {
    const clean = sanitizePlainText(textToParse, 300);
    if (!clean) return;
    const { patch, appliedSummary } = parseVoiceOnboardingInput(clean, values);
    if (appliedSummary.length > 0) {
      onApplyPatch(patch);
      setFeedback(`Filled from voice/text: ${appliedSummary.join(' · ')}`);
    } else if (/next|continue|done|go ahead/.test(clean.toLowerCase()) && onNextStep) {
      onNextStep();
    } else {
      setFeedback('Got it — feel free to tap or type exact numbers directly in the form below.');
    }
    setQuickText('');
  }

  async function toggleMic() {
    if (orbState === 'listening') {
      if (whisperRef.current) {
        whisperRef.current.stop();
        return;
      }
      recRef.current?.stop();
      setOrbState('idle');
      return;
    }

    stopAudio();
    const whisper = startWhisperCapture(language);
    if (whisper) {
      whisperRef.current = whisper;
      setOrbState('listening');
      const result = await whisper.promise;
      whisperRef.current = null;
      setOrbState('idle');
      if ('cancelled' in result) return;
      if ('text' in result && result.text) {
        handleDictationSubmit(result.text);
        return;
      }
    }

    const Win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!Rec) {
      setFeedback('Voice mic is unavailable on this browser—type your details in the box or form below.');
      return;
    }

    const rec = new Rec();
    rec.lang = languageOption.speechLocale;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript ?? '';
      setOrbState('idle');
      if (spoken.trim()) {
        handleDictationSubmit(spoken);
      }
    };
    rec.onerror = () => {
      setOrbState('idle');
      setFeedback('Could not hear clearly—tap mic again or fill fields below.');
    };
    rec.onend = () => setOrbState((s) => (s === 'listening' ? 'idle' : s));
    recRef.current = rec;
    setOrbState('listening');
    rec.start();
  }

  if (minimized) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <GinniOceanOrb
            state={orbState}
            size="sm"
            onClick={() => setMinimized(false)}
            ariaLabel="Open Ginni voice guide"
          />
          <div>
            <p className="text-xs font-semibold text-[var(--primary)]">GINNI · {copy.voiceGuideBtn}</p>
            <p className="text-xs text-[var(--muted)]">{copy.speakOrTypeHint}</p>
          </div>
        </div>
        <Button size="sm" variant="secondary" type="button" onClick={() => setMinimized(false)}>
          Open Ginni
        </Button>
      </div>
    );
  }

  return (
    <Card
      aria-label="Ginni voice-guided onboarding assistant"
      className="p-4 sm:p-5 border-[var(--primary)]/30 bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[#e0f2fe]/35 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <GinniOceanOrb
            state={orbState}
            size="md"
            onClick={toggleMic}
            ariaLabel={orbState === 'listening' ? 'Stop Ginni microphone' : 'Talk to Ginni to fill onboarding'}
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="primary">GINNI · {copy.voiceGuideBtn}</Badge>
              <button
                type="button"
                onClick={() => void speakPrompt(stepPrompt)}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
              >
                <Volume2 className="h-3 w-3" aria-hidden="true" />
                <span>Speak step</span>
              </button>
              <button
                type="button"
                aria-label={voiceEnabled ? 'Mute Ginni onboarding voice' : 'Unmute Ginni onboarding voice'}
                onClick={() => {
                  if (voiceEnabled) stopAudio();
                  setVoiceEnabled((v) => !v);
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] text-[var(--muted)] cursor-pointer"
              >
                {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              </button>
            </div>
            <p className="text-sm font-medium text-[var(--text)] leading-snug">{stepPrompt}</p>
            <p className="text-[11px] text-[var(--muted)]">{copy.speakOrTypeHint}</p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Minimize Ginni assistant"
          onClick={() => setMinimized(true)}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Dictate or quick-fill input bar */}
      <div className="mt-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
        <button
          type="button"
          onClick={toggleMic}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer transition-colors ${
            orbState === 'listening'
              ? 'bg-[var(--danger)] text-white'
              : 'bg-[var(--primary)] text-[var(--primary-ink)] hover:bg-[var(--primary-hover)]'
          }`}
        >
          {orbState === 'listening' ? (
            <>
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Listening…</span>
            </>
          ) : (
            <>
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dictate answer</span>
            </>
          )}
        </button>

        <div className="flex flex-1 min-w-[200px] gap-1.5">
          <input
            type="text"
            aria-label="Type a quick answer for Ginni to fill the form"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleDictationSubmit(quickText);
              }
            }}
            placeholder='e.g. "Age 48, 160 cm, 66 kg, non-veg, lose fat and build muscle"'
            className={`${inputBaseClass} min-h-[40px] text-xs`}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleDictationSubmit(quickText)}
            aria-label="Apply answer to form"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary-soft)] px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}
    </Card>
  );
}
