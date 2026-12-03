import { createContext, useContext, type ReactNode } from 'react';
import type { Lang } from './routes';

export * from './routes';

const LangContext = createContext<Lang>('pt');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

/**
 * Textos de um componente nas duas línguas. O tipo de `es` precisa ser
 * igual ao de `pt`: se faltar uma chave, `npm run lint` falha.
 */
export function defineText<T>(text: { pt: T; es: NoInfer<T> }): { pt: T; es: T } {
  return text;
}

/** Atalho: `const tx = useText(TEXT)`. */
export function useText<T>(text: { pt: T; es: T }): T {
  return text[useLang()];
}

export const LANG_STORAGE_KEY = 'estudiar_lang';

export function localeOf(lang: Lang): string {
  return lang === 'es' ? 'es' : 'pt-BR';
}
