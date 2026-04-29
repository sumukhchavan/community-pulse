import React from 'react';
import { languages } from '../data/translations';
import { useAppState } from '../context/AppStateContext';
import { Globe } from 'lucide-react';

export const LanguageSelector: React.FC = () => {
  const { language, setLanguage } = useAppState();

  return (
    <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 shadow-sm">
      <Globe className="w-4 h-4 text-emerald-100 animate-pulse" />
      <div className="flex flex-wrap gap-1">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={`px-2 py-0.5 text-xs font-semibold rounded-full transition-all duration-200 ${
              language === lang.code
                ? 'bg-emerald-500 text-white shadow'
                : 'text-emerald-100 hover:bg-white/10 hover:text-white'
            }`}
          >
            {lang.nativeName}
          </button>
        ))}
      </div>
    </div>
  );
};
