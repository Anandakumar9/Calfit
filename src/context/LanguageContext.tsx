import * as React from 'react';

export type SupportedLanguage = 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'mr' | 'bn';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeLabel: string;
  shortCode: string;
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeLabel: 'English', shortCode: 'EN', speechLocale: 'en-IN' },
  { code: 'hi', name: 'Hindi', nativeLabel: 'हिन्दी', shortCode: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'te', name: 'Telugu', nativeLabel: 'తెలుగు', shortCode: 'తెలుగు', speechLocale: 'te-IN' },
  { code: 'ta', name: 'Tamil', nativeLabel: 'தமிழ்', shortCode: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'kn', name: 'Kannada', nativeLabel: 'ಕನ್ನಡ', shortCode: 'ಕನ್ನಡ', speechLocale: 'kn-IN' },
  { code: 'mr', name: 'Marathi', nativeLabel: 'मराठी', shortCode: 'मराठी', speechLocale: 'mr-IN' },
  { code: 'bn', name: 'Bengali', nativeLabel: 'বাংলা', shortCode: 'বাংলা', speechLocale: 'bn-IN' },
];

export const LANGUAGE_COPY: Record<
  SupportedLanguage,
  {
    talkToGinni: string;
    ginniGreetingPrefix: string;
    onboardingTitle: string;
    onboardingIntro: string;
    voiceGuideBtn: string;
    speakOrTypeHint: string;
  }
> = {
  en: {
    talkToGinni: 'Talk to Ginni',
    ginniGreetingPrefix: 'Hi',
    onboardingTitle: 'Set up your profile with Ginni',
    onboardingIntro: 'Tap the mic to answer by voice, or type directly in the form below.',
    voiceGuideBtn: 'Voice assistant',
    speakOrTypeHint: 'Speak your answer or fill any field below',
  },
  hi: {
    talkToGinni: 'गिन्नी से बात करें',
    ginniGreetingPrefix: 'नमस्ते',
    onboardingTitle: 'गिन्नी के साथ अपनी प्रोफ़ाइल सेट करें',
    onboardingIntro: 'माइक दबाकर बोलकर जवाब दें, या नीचे फॉर्म में टाइप करें।',
    voiceGuideBtn: 'वॉइस सहायक',
    speakOrTypeHint: 'बोलकर बताएं या नीचे फॉर्म भरें',
  },
  te: {
    talkToGinni: 'గిన్నీతో మాట్లాడండి',
    ginniGreetingPrefix: 'నమస్కారం',
    onboardingTitle: 'గిన్నీతో మీ ప్రొఫైల్‌ని సెట్ చేయండి',
    onboardingIntro: 'మైక్ నొక్కి వాయిస్‌తో చెప్పండి, లేదా క్రింది ఫారమ్‌లో టైప్ చేయండి.',
    voiceGuideBtn: 'వాయిస్ సహాయకుడు',
    speakOrTypeHint: 'మాట్లాడి చెప్పండి లేదా క్రింది ఫారమ్ నింపండి',
  },
  ta: {
    talkToGinni: 'கின்னியுடன் பேசுங்கள்',
    ginniGreetingPrefix: 'வணக்கம்',
    onboardingTitle: 'கின்னியுடன் உங்கள் சுயவிவரத்தை அமைக்கவும்',
    onboardingIntro: 'மைக்கை அழுத்தி குரலில் பதில் அளிக்கவும், அல்லது கீழே தட்டச்சு செய்யவும்.',
    voiceGuideBtn: 'குரல் உதவியாளர்',
    speakOrTypeHint: 'பேசவும் அல்லது கீழே நிரப்பவும்',
  },
  kn: {
    talkToGinni: 'ಗಿನ್ನಿಯೊಂದಿಗೆ ಮಾತನಾಡಿ',
    ginniGreetingPrefix: 'ನಮಸ್ಕಾರ',
    onboardingTitle: 'ಗಿನ್ನಿಯೊಂದಿಗೆ ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಹೊಂದಿಸಿ',
    onboardingIntro: 'ಮೈಕ್ ಒತ್ತಿ ಧ್ವನಿಯಲ್ಲಿ ಉತ್ತರಿಸಿ, ಅಥವಾ ಕೆಳಗಿನ ಫಾರ್ಮ್ ಭರ್ತಿ ಮಾಡಿ.',
    voiceGuideBtn: 'ಧ್ವನಿ ಸಹಾಯಕ',
    speakOrTypeHint: 'ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ',
  },
  mr: {
    talkToGinni: 'गिन्नीशी बोला',
    ginniGreetingPrefix: 'नमस्कार',
    onboardingTitle: 'गिन्नीसोबत तुमची माहिती भरा',
    onboardingIntro: 'माइक दाबून बोलून उत्तर द्या, किंवा खालील फॉर्ममध्ये टाइप करा.',
    voiceGuideBtn: 'व्हॉइस सहाय्यक',
    speakOrTypeHint: 'बोलून सांगा किंवा खाली भरा',
  },
  bn: {
    talkToGinni: 'গিন্নির সাথে কথা বলুন',
    ginniGreetingPrefix: 'নমস্কার',
    onboardingTitle: 'গিন্নির সাথে আপনার প্রোফাইল সেট করুন',
    onboardingIntro: 'মাইক টিপে মুখে বলুন, অথবা নিচের ফর্মে টাইপ করুন।',
    voiceGuideBtn: 'ভয়েস অ্যাসিস্ট্যান্ট',
    speakOrTypeHint: 'মুখে বলুন বা নিচে ফর্ম পূরণ করুন',
  },
};

const STORAGE_KEY = 'calfit_language';

interface LanguageContextValue {
  language: SupportedLanguage;
  languageOption: LanguageOption;
  copy: (typeof LANGUAGE_COPY)['en'];
  setLanguage: (lang: SupportedLanguage) => void;
}

const LanguageContext = React.createContext<LanguageContextValue>({
  language: 'en',
  languageOption: SUPPORTED_LANGUAGES[0],
  copy: LANGUAGE_COPY.en,
  setLanguage: () => {},
});

export function getLanguageOption(code: string | undefined): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = React.useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        return saved as SupportedLanguage;
      }
    } catch {
      // Ignore storage errors in SSR/private mode
    }
    return 'en';
  });

  const setLanguage = React.useCallback((next: SupportedLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const languageOption = React.useMemo(() => getLanguageOption(language), [language]);
  const copy = LANGUAGE_COPY[language] ?? LANGUAGE_COPY.en;

  const value = React.useMemo(
    () => ({ language, languageOption, copy, setLanguage }),
    [language, languageOption, copy, setLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return React.useContext(LanguageContext);
}
