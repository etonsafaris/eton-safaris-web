'use client';

import { useEffect, useState } from 'react';

const LANGUAGES = [
  { code: 'en', label: 'EN', flag: 'gb' },
  { code: 'nl', label: 'NL', flag: 'nl' },
  { code: 'fr', label: 'FR', flag: 'fr' },
  { code: 'de', label: 'DE', flag: 'de' },
  { code: 'it', label: 'IT', flag: 'it' },
  { code: 'es', label: 'ES', flag: 'es' },
] as const;

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate: {
        TranslateElement: new (options: Record<string, unknown>, elementId: string) => void;
      };
    };
  }
}

function readLanguage() {
  if (typeof document === 'undefined') return 'en';
  const match = document.cookie.match(/(?:^|; )googtrans=([^;]+)/);
  if (!match) return 'en';
  const parts = decodeURIComponent(match[1]).split('/');
  return parts[2] || 'en';
}

function writeLanguage(code: string) {
  const host = window.location.hostname.replace(/^www\./, '');
  const clear = 'googtrans=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = clear;
  document.cookie = `${clear};domain=.${host}`;
  if (code !== 'en') {
    const value = `/en/${code}`;
    document.cookie = `googtrans=${value};path=/`;
    document.cookie = `googtrans=${value};domain=.${host};path=/`;
  }
  window.location.reload();
}

export default function HeaderLanguages() {
  const [active, setActive] = useState('en');

  useEffect(() => {
    setActive(readLanguage());
    if (document.getElementById('google-translate-script')) return undefined;
    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'nl,fr,de,it,es',
          autoDisplay: false,
        },
        'google_translate_element'
      );
    };
    const script = document.createElement('script');
    script.id = 'google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
    return undefined;
  }, []);

  return (
    <div className="site-header-languages" role="navigation" aria-label="Language">
      <div id="google_translate_element" className="sr-only" />
      {LANGUAGES.map((language) => (
        <button
          key={language.code}
          type="button"
          className={`site-header-language${active === language.code ? ' is-active' : ''}`}
          aria-pressed={active === language.code}
          onClick={() => writeLanguage(language.code)}
        >
          <img
            src={`https://flagcdn.com/w40/${language.flag}.png`}
            alt=""
            width={20}
            height={14}
            className="h-3.5 w-5 rounded-sm object-cover"
          />
          {language.label}
        </button>
      ))}
    </div>
  );
}
