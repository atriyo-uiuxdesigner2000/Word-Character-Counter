const KEYS = {
  TEXT: 'wcc_editor_text',
  GOAL: 'wcc_word_goal',
  THEME: 'wcc_theme',
  EXCLUDE_STOP_WORDS: 'wcc_exclude_stop_words',
} as const;

export type ThemeMode = 'light' | 'dark';

export function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedText(): string {
  return safeGetItem(KEYS.TEXT) ?? '';
}

export function saveText(text: string): boolean {
  return safeSetItem(KEYS.TEXT, text);
}

export function loadWordGoal(): number {
  const raw = safeGetItem(KEYS.GOAL);
  if (!raw) return 500;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 500;
}

export function saveWordGoal(goal: number): boolean {
  return safeSetItem(KEYS.GOAL, String(goal));
}

export function loadTheme(): ThemeMode {
  const raw = safeGetItem(KEYS.THEME);
  if (raw === 'dark' || raw === 'light') return raw;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore matchMedia errors in restricted environments
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): boolean {
  return safeSetItem(KEYS.THEME, theme);
}

export function loadExcludeStopWords(): boolean {
  const raw = safeGetItem(KEYS.EXCLUDE_STOP_WORDS);
  if (raw === 'false') return false;
  return true;
}

export function saveExcludeStopWords(value: boolean): boolean {
  return safeSetItem(KEYS.EXCLUDE_STOP_WORDS, value ? 'true' : 'false');
}
