import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

interface VoiceFeedbackProps {
  text: string;
  autoPlay?: boolean;
}

export const VoiceFeedback: React.FC<VoiceFeedbackProps> = ({ text, autoPlay = false }) => {
  const { language } = useAppState();
  const [isPlaying, setIsPlaying] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      setSupported(true);
    }
  }, []);

  const speak = () => {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    setIsPlaying(true);

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Attempt to map language code to speech synthesis voices
    const langMap: Record<string, string> = {
      en: 'en-IN',
      hi: 'hi-IN',
      mr: 'mr-IN',
      ta: 'ta-IN',
      te: 'te-IN'
    };

    utterance.lang = langMap[language] || 'en-IN';
    
    // Find voice matching the language
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(langMap[language] || 'en'));
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      setIsPlaying(false);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (autoPlay && text) {
      // Small delay to let voices load
      const timer = setTimeout(() => {
        speak();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [text, autoPlay, language]);

  const toggleSpeech = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      speak();
    }
  };

  if (!supported) return null;

  return (
    <button
      onClick={toggleSpeech}
      type="button"
      className={`p-2 rounded-full transition-all duration-200 flex items-center justify-center border ${
        isPlaying 
          ? 'bg-emerald-100 border-emerald-300 text-emerald-700 shadow animate-pulse' 
          : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
      }`}
      title={isPlaying ? "Stop Voice" : "Play Voice Feedback"}
    >
      {isPlaying ? (
        <Volume2 className="w-5 h-5 animate-bounce" />
      ) : (
        <Volume2 className="w-5 h-5" />
      )}
    </button>
  );
};
export default VoiceFeedback;
