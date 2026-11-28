import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { languageOptions, LanguageCode, localeMessages } from './locales';

export const languages = languageOptions;

type TranslateFn = (value: string, vars?: Record<string, string | number>) => string;
const LanguageContext = createContext<{
  language: LanguageCode;
  setLanguage: (value: LanguageCode) => void;
  t: TranslateFn;
}>({
  language: 'en',
  setLanguage: () => {},
  t: (value: string) => value,
});

const safetySelector =
  '.scenario-question,.scenario-feedback,.instruction-step,.safety-tip,.myth-of-day,.flip-myth,.quiz-feedback,.local-message,.retrieved-cards,.offline-resource';
const indicScriptPattern = /[\u0900-\u0D7F]/;

// Reverse lookup maps any translated UI string (produced via `t(...)`) back to its English key
// so GlobalTranslationBridge never treats already-translated text as English fallback or reverts it.
const reverseToEnglish = new Map<string, string>();
for (const [code, dict] of Object.entries(localeMessages)) {
  if (code === 'en') continue;
  for (const [enKey, translated] of Object.entries(dict as Record<string, string | undefined>)) {
    if (translated && !reverseToEnglish.has(translated)) {
      reverseToEnglish.set(translated, enKey);
    }
  }
}

function resolveEnglishKey(text: string): string | undefined {
  const enDict = localeMessages.en as Record<string, string>;
  if (text in enDict) return text;
  return reverseToEnglish.get(text);
}

function GlobalTranslationBridge({ language }: { language: LanguageCode }) {
  const originals = useRef(new WeakMap<Text, string>());
  const applied = useRef(new WeakMap<Text, string>());
  const attributeOriginals = useRef(new WeakMap<Element, Record<string, string>>());
  const attributeApplied = useRef(new WeakMap<Element, Record<string, string>>());

  useEffect(() => {
    const dictionary = localeMessages[language] as Record<string, string | undefined>;

    const translateText = (node: Text) => {
      if (node.parentElement?.closest('[data-no-translate],script,style,.print-id-card')) return;
      if (applied.current.get(node) !== node.data) {
        const rawTrimmed = node.data.trim();
        const resolved = rawTrimmed ? resolveEnglishKey(rawTrimmed) : undefined;
        originals.current.set(node, resolved ? node.data.replace(rawTrimmed, resolved) : node.data);
      }
      const original = originals.current.get(node) ?? node.data;
      const trimmed = original.trim();
      if (!trimmed) return;
      const translated = dictionary[trimmed];
      const target = language === 'en' ? original : translated ? original.replace(trimmed, translated) : original;
      applied.current.set(node, target);
      if (node.data !== target) node.data = target;

      const parent = node.parentElement;
      if (!parent) return;
      const personal = parent.closest('.person-card,.profile-page,.missing-page,.pocket-card,.pocket-reader,[data-no-translate]');
      const isSafetyPassage = Boolean(parent.closest(safetySelector));
      const isEnglishText = /[A-Za-z]{3,}/.test(trimmed) && !indicScriptPattern.test(target);
      if (language !== 'en' && !translated && trimmed.length > 12 && !personal && isSafetyPassage && isEnglishText) {
        parent.classList.add('i18n-english-fallback');
      } else {
        parent.classList.remove('i18n-english-fallback');
      }
    };

    const translateAttributes = (element: Element) => {
      if (element.closest('[data-no-translate],script,style,.print-id-card')) return;
      const attrs = ['placeholder', 'title', 'aria-label'];
      const saved = attributeOriginals.current.get(element) || {};
      const lastApplied = attributeApplied.current.get(element) || {};
      attrs.forEach((attr) => {
        const current = element.getAttribute(attr);
        if (!current) return;
        if (lastApplied[attr] !== current) {
          saved[attr] = resolveEnglishKey(current) ?? current;
        }
        const original = saved[attr];
        if (!original) return;
        const translated = dictionary[original];
        const target = language === 'en' ? original : translated || original;
        lastApplied[attr] = target;
        if (current !== target) element.setAttribute(attr, target);
      });
      attributeOriginals.current.set(element, saved);
      attributeApplied.current.set(element, lastApplied);
    };

    const translateTree = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        translateText(root as Text);
        return;
      }
      if (root instanceof Element) translateAttributes(root);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let node: Node | null = walker.nextNode();
      while (node) {
        if (node.nodeType === Node.TEXT_NODE) translateText(node as Text);
        else if (node instanceof Element) translateAttributes(node);
        node = walker.nextNode();
      }
    };

    translateTree(document.body);
    const observer = new MutationObserver((mutations) =>
      mutations.forEach((mutation) => {
        if (mutation.type === 'characterData') {
          const text = mutation.target as Text;
          if (text.data === applied.current.get(text)) return;
          translateText(text);
        } else {
          mutation.addedNodes.forEach(translateTree);
        }
        if (mutation.type === 'attributes' && mutation.target instanceof Element) {
          translateAttributes(mutation.target);
        }
      })
    );
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    });
    return () => observer.disconnect();
  }, [language]);

  return null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(
    () => (localStorage.getItem('readynow-language') as LanguageCode) || 'en'
  );
  const setLanguage = (value: LanguageCode) => {
    setLanguageState(value);
    localStorage.setItem('readynow-language', value);
    dispatchEvent(new CustomEvent('readynow:language', { detail: value }));
  };
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = 'ltr';
  }, [language]);

  const t: TranslateFn = (value, vars) => {
    let out = (localeMessages[language] as Record<string, string | undefined>)[value] || value;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        out = out.split(`{${k}}`).join(String(v));
      }
    }
    return out;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      <GlobalTranslationBridge language={language} />
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className={`language-selector ${compact ? 'compact' : ''}`}>
      <span>{t('Language')}</span>
      <select
        data-no-translate
        aria-label={t('Language')}
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
      >
        {languageOptions.map(([code, label]) => (
          <option value={code} key={code}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TranslationNotice() {
  const { language, t } = useLanguage();
  return language === 'en' ? null : (
    <div className="translation-notice" role="status">
      {t('Original language notice')}
    </div>
  );
}
