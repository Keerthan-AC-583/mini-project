import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'kn' | 'hi';

interface Translations {
  [key: string]: {
    en: string;
    kn: string;
    hi: string;
  };
}

export const translations: Translations = {
  feed: { en: 'Feed', kn: 'ಫೀಡ್', hi: 'फ़ीड' },
  dashboard: { en: 'Dashboard', kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', hi: 'डैशबोर्ड' },
  network: { en: 'My Network', kn: 'ನನ್ನ ನೆಟ್‌ವರ್ಕ್', hi: 'मेरा नेटवर्क' },
  messages: { en: 'Messages', kn: 'ಸಂದೇಶಗಳು', hi: 'संदेश' },
  roadmaps: { en: 'Roadmaps', kn: 'ರೋಡ್‌ಮ್ಯಾಪ್‌ಗಳು', hi: 'रोडमैप्स' },
  companies: { en: 'Companies', kn: 'ಕಂಪನಿಗಳು', hi: 'कंपनियां' },
  placements: { en: 'Placements', kn: 'ಪ್ಲೇಸ್‌ಮೆಂಟ್ಸ್', hi: 'प्लेसमेंट्स' },
  resources: { en: 'Resources', kn: 'ಸಂಪನ್ಮೂಲಗಳು', hi: 'संसाधन' },
  jobs: { en: 'Job & Referrals', kn: 'ಉದ್ಯೋಗ & ಉಲ್ಲೇಖಗಳು', hi: 'नौकरी और रेफरल' },
  mentorship: { en: 'Mock Interviews', kn: 'ಅಣಕು ಸಂದರ್ಶನಗಳು', hi: 'मॉक इंटरव्यू' },
  resumeBuilder: { en: 'Resume Builder', kn: 'ರೆಸ್ಯೂಮೆ ಬಿಲ್ಡರ್', hi: 'रिज्यूमे बिल्डर' },
  compare: { en: 'Compare', kn: 'ಹೋಲಿಕೆ', hi: 'तुलना' },
  searchPlaceholder: { en: 'Search companies, roles, skills...', kn: 'ಕಂಪನಿ, ಕೌಶಲ್ಯ ಹುಡುಕಿ...', hi: 'कंपनियां, कौशल खोजें...' },
  switchPersona: { en: 'Fast Test Personas', kn: 'ತ್ವರಿತ ಪರೀಕ್ಷಾ ಖಾತೆಗಳು', hi: 'त्वरित टेस्ट खाते' },
  signOut: { en: 'Sign Out', kn: 'ಸೈನ್ ಔಟ್', hi: 'लॉग आउट' },
  signIn: { en: 'Sign In', kn: 'ಸೈನ್ ಇನ್', hi: 'साइन इन' },
  register: { en: 'Register', kn: 'ನೋಂದಣಿ', hi: 'पंजीकरण' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('campus_connect_lang') as Language) || 'en';
  });

  useEffect(() => {
    localStorage.setItem('campus_connect_lang', language);
  }, [language]);

  const t = (key: string): string => {
    if (translations[key] && translations[key][language]) {
      return translations[key][language];
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
