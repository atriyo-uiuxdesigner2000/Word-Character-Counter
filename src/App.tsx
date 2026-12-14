import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Minimize2, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { AdSlot } from './components/AdSlot';
import { EditorToolbar } from './components/EditorToolbar';
import { FaqSection } from './components/FaqSection';
import { MetricsBar } from './components/MetricsBar';
import { SidebarPanels } from './components/SidebarPanels';
import {
  loadExcludeStopWords,
  loadSavedText,
  loadTheme,
  loadWordGoal,
  saveExcludeStopWords,
  saveText,
  saveTheme,
  saveWordGoal,
  type ThemeMode,
} from './utils/storage';
import {
  analyzeCoreMetrics,
  analyzeKeywordDensity,
  type KeywordDensityResult,
} from './utils/textAnalytics';
import {
  cleanSpaces,
  convertCase,
  downloadTextFile,
  type CaseMode,
} from './utils/textTransform';

const EMPTY_DENSITY: KeywordDensityResult = {
  oneWord: [],
  twoWord: [],
  threeWord: [],
  totalWordsAnalyzed: 0,
};

export default function App() {
  const [text, setText] = useState<string>(() => loadSavedText());
  const [wordGoal, setWordGoal] = useState<number>(() => loadWordGoal());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [excludeStopWords, setExcludeStopWords] = useState<boolean>(() =>
    loadExcludeStopWords()
  );

  const [focusMode, setFocusMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedLocally, setSavedLocally] = useState(true);
  const [storageAvailable, setStorageAvailable] = useState(true);

  const [undoText, setUndoText] = useState<string | null>(null);
  const [selectionStats, setSelectionStats] = useState<{
    words: number;
    chars: number;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lastSelectionKeyRef = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [keywordDensity, setKeywordDensity] =
    useState<KeywordDensityResult>(EMPTY_DENSITY);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const metrics = useMemo(() => analyzeCoreMetrics(text), [text]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKeywordDensity(analyzeKeywordDensity(text, excludeStopWords));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [text, excludeStopWords]);

  useEffect(() => {
    setSavedLocally(false);
    const timer = window.setTimeout(() => {
      const ok = saveText(text);
      setStorageAvailable(ok);
      setSavedLocally(true);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      saveText(text);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [text]);

  useEffect(() => {
    if (!focusMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusMode]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleWordGoalChange = useCallback((nextGoal: number) => {
    setWordGoal(nextGoal);
    saveWordGoal(nextGoal);
  }, []);

  const handleToggleStopWords = useCallback(() => {
    setExcludeStopWords((prev) => {
      const next = !prev;
      saveExcludeStopWords(next);
      return next;
    });
  }, []);

  const handleCopy = useCallback(async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = textareaRef.current;
      if (el) {
        el.select();
        document.execCommand('copy');
      }
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  }, [text]);

  const clearSelectionStats = useCallback(() => {
    if (lastSelectionKeyRef.current !== '') {
      lastSelectionKeyRef.current = '';
      setSelectionStats(null);
    }
  }, []);

  const syncSelection = useCallback(
    (el: HTMLTextAreaElement | null) => {
      if (!el) return;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (start === end) {
        clearSelectionStats();
        return;
      }

      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      const value = el.value;
      const key = `${lo}:${hi}:${value.length}`;
      if (lastSelectionKeyRef.current === key) return;
      lastSelectionKeyRef.current = key;

      if (lo === 0 && hi === value.length && value === text) {
        setSelectionStats({
          words: metrics.words,
          chars: metrics.charsWithSpaces,
        });
        return;
      }

      const selected = value.slice(lo, hi);
      const subMetrics = analyzeCoreMetrics(selected);
      setSelectionStats({
        words: subMetrics.words,
        chars: subMetrics.charsWithSpaces,
      });
    },
    [clearSelectionStats, text, metrics.words, metrics.charsWithSpaces]
  );

  const handleCleanSpaces = useCallback(() => {
    if (!text) return;
    clearSelectionStats();
    setText((prev) => cleanSpaces(prev));
  }, [text, clearSelectionStats]);

  const handleConvertCase = useCallback(
    (mode: CaseMode) => {
      if (!text) return;
      clearSelectionStats();
      setText((prev) => convertCase(prev, mode));
    },
    [text, clearSelectionStats]
  );

  const handleDownload = useCallback(() => {
    if (!text) return;
    downloadTextFile(text, 'word-counter-document.txt');
  }, [text]);

  const handleClear = useCallback(() => {
    if (!text) return;
    const snapshot = text;
    clearSelectionStats();
    setText('');
    setUndoText(snapshot);

    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoText(null);
      undoTimerRef.current = null;
    }, 5000);
  }, [text, clearSelectionStats]);

  const handleUndoClear = useCallback(() => {
    if (undoText === null) return;
    clearSelectionStats();
    setText(undoText);
    setUndoText(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    textareaRef.current?.focus();
  }, [undoText, clearSelectionStats]);

  const handleDismissUndo = useCallback(() => {
    setUndoText(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setText(value);
    syncSelection(e.target);
    if (undoText !== null && value.length > 0) {
      handleDismissUndo();
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col overflow-x-hidden bg-[#F4F2EC] text-[#2C2A26] dark:bg-[#1A1D1B] dark:text-[#E6E4DD] transition-colors duration-200">
      {/* Top Bar (Hidden in Focus Mode) */}
      {!focusMode && (
        <header className="border-b border-[#E3DFD5] dark:border-[#323835] bg-[#FDFCF9]/90 dark:bg-[#222624]/90 backdrop-blur-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 sm:gap-8">
            <a
              href="#workspace"
              className="text-sm sm:text-lg font-bold tracking-tight text-[#2C2A26] dark:text-[#E6E4DD] whitespace-nowrap truncate"
            >
              Word &amp; Character Counter
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6E6A61] dark:text-[#9CA39E]"
            >
              <a
                href="#workspace"
                className="hover:text-[#2C2A26] dark:hover:text-[#E6E4DD] transition-colors whitespace-nowrap shrink-0"
              >
                Editor
              </a>
              <a
                href="#limits"
                className="hover:text-[#2C2A26] dark:hover:text-[#E6E4DD] transition-colors whitespace-nowrap shrink-0"
              >
                Limits &amp; Goals
              </a>
              <a
                href="#faq"
                className="hover:text-[#2C2A26] dark:hover:text-[#E6E4DD] transition-colors whitespace-nowrap shrink-0"
              >
                FAQ
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center gap-2 min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-[#E3DFD5] dark:border-[#323835] bg-[#F4F2EC] dark:bg-[#1A1D1B] text-[#2C2A26] dark:text-[#E6E4DD] hover:bg-[#E9EFEA] dark:hover:bg-[#2C332F] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#7FA38B]" aria-hidden="true" />
                    <span>Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#4F6D5A]" aria-hidden="true" />
                    <span>Dark</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main
        id="workspace"
        className={
          focusMode
            ? 'fixed inset-0 z-40 h-[100dvh] bg-[#F4F2EC] dark:bg-[#1A1D1B] flex flex-col p-3 sm:p-6 lg:p-8 overflow-hidden'
            : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-16'
        }
      >
        {/* AdSense Top Banner Slot (Hidden in Focus Mode, centered 728px leaderboard) */}
        {!focusMode && (
          <div className="my-4 max-w-[728px] mx-auto">
            <AdSlot variant="top-banner" />
          </div>
        )}

        {/* Focus Mode Floating Pill & Exit Control */}
        {focusMode && (
          <div className="max-w-4xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-4 mb-3 sm:mb-4">
            <div className="inline-flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-1.5 rounded-full bg-[#FDFCF9] dark:bg-[#222624] border border-[#E3DFD5] dark:border-[#323835] shadow-xs text-xs font-mono tabular-nums text-[#6E6A61] dark:text-[#9CA39E] min-w-0 truncate">
              <span>
                <strong className="font-semibold text-[#2C2A26] dark:text-[#E6E4DD]">
                  {metrics.words.toLocaleString()}
                </strong>{' '}
                {metrics.words === 1 ? 'word' : 'words'}
              </span>
              <span aria-hidden="true" className="text-[#E3DFD5] dark:text-[#323835]">
                ·
              </span>
              <span>
                <strong className="font-semibold text-[#2C2A26] dark:text-[#E6E4DD]">
                  {metrics.charsWithSpaces.toLocaleString()}
                </strong>{' '}
                {metrics.charsWithSpaces === 1 ? 'char' : 'chars'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-full bg-[#FDFCF9] dark:bg-[#222624] border border-[#E3DFD5] dark:border-[#323835] text-[#2C2A26] dark:text-[#E6E4DD] hover:bg-[#E9EFEA] dark:hover:bg-[#2C332F] shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B]"
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exit Focus</span>
            </button>
          </div>
        )}

        {/* Trust & Privacy Badge + Real-Time Metrics Bar (Normal Mode) */}
        {!focusMode && (
          <div className="space-y-2.5 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#E9EFEA] dark:bg-[#252D28] border border-[#D4DFD6] dark:border-[#323835] text-xs font-medium text-[#2C2A26] dark:text-[#E6E4DD]">
                <Lock
                  className="w-3.5 h-3.5 text-[#4F6D5A] dark:text-[#7FA38B] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  100% Private — Runs locally in your browser. Your text never leaves your device.
                </span>
              </p>

              {storageAvailable && (
                <span className="sm:hidden text-[11px] text-[#6E6A61] dark:text-[#9CA39E]">
                  {savedLocally ? 'Saved locally' : 'Saving…'}
                </span>
              )}
            </div>

            <MetricsBar metrics={metrics} />
          </div>
        )}

        {/* Workspace Grid */}
        <div
          className={
            focusMode
              ? 'max-w-4xl w-full mx-auto flex-1 flex flex-col min-h-0'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-stretch'
          }
        >
          {/* Main Editor Surface */}
          <div
            className={
              focusMode
                ? 'flex-1 flex flex-col min-h-0 bg-[#FDFCF9] dark:bg-[#222624] border border-[#E3DFD5] dark:border-[#323835] rounded-xl shadow-xs overflow-hidden'
                : 'lg:col-span-8 flex flex-col bg-[#FDFCF9] dark:bg-[#222624] border border-[#E3DFD5] dark:border-[#323835] rounded-xl overflow-hidden'
            }
          >
            {!focusMode && (
              <EditorToolbar
                hasText={text.length > 0}
                copied={copied}
                savedLocally={savedLocally}
                storageAvailable={storageAvailable}
                focusMode={focusMode}
                onCopy={handleCopy}
                onCleanSpaces={handleCleanSpaces}
                onConvertCase={handleConvertCase}
                onDownload={handleDownload}
                onToggleFocus={() => setFocusMode((prev) => !prev)}
                onClear={handleClear}
              />
            )}

            <label htmlFor="main-text-editor" className="sr-only">
              Text editor
            </label>
            <textarea
              id="main-text-editor"
              ref={textareaRef}
              value={text}
              onChange={handleTextChange}
              onSelect={(e) => syncSelection(e.currentTarget)}
              onKeyUp={(e) => syncSelection(e.currentTarget)}
              onMouseUp={(e) => syncSelection(e.currentTarget)}
              onBlur={clearSelectionStats}
              placeholder="Start typing or paste your text here..."
              spellCheck
              className={`block w-full flex-1 border-0 outline-none appearance-none bg-transparent text-[#2C2A26] dark:text-[#E6E4DD] placeholder:text-[#9C978D] dark:placeholder:text-[#78807A] p-4 sm:p-6 text-base leading-relaxed resize-none focus:outline-none focus:ring-0 ${
                focusMode
                  ? 'text-[17px] sm:p-8'
                  : 'min-h-[340px] sm:min-h-[420px] lg:min-h-0'
              }`}
            />

            {/* Fixed-height Editor Footer (Zero Layout Shift) */}
            <div className="h-9 px-3 sm:px-4 border-t border-[#E3DFD5] dark:border-[#323835] bg-[#F4F2EC]/50 dark:bg-[#1A1D1B]/45 flex items-center justify-between gap-2 shrink-0 overflow-hidden">
              <div
                aria-live="polite"
                aria-hidden={!selectionStats}
                className={`inline-flex items-center max-w-full px-2.5 py-0.5 rounded-md bg-[#E9EFEA] dark:bg-[#252D28] border border-[#D4DFD6] dark:border-[#323835] text-[11px] font-mono tabular-nums text-[#4F6D5A] dark:text-[#7FA38B] transition-opacity duration-150 whitespace-nowrap truncate ${
                  selectionStats
                    ? 'opacity-100'
                    : 'opacity-0 pointer-events-none select-none'
                }`}
              >
                {selectionStats ? (
                  <span className="truncate">
                    Selected: {selectionStats.words.toLocaleString()}{' '}
                    {selectionStats.words === 1 ? 'word' : 'words'} ·{' '}
                    {selectionStats.chars.toLocaleString()}{' '}
                    {selectionStats.chars === 1 ? 'char' : 'chars'}
                  </span>
                ) : (
                  <span>Selected: 0 words · 0 chars</span>
                )}
              </div>

              {focusMode && (
                <span className="hidden sm:inline text-[11px] text-[#6E6A61] dark:text-[#9CA39E] whitespace-nowrap shrink-0">
                  Press Esc to exit Focus Mode
                </span>
              )}
            </div>
          </div>

          {/* Smart Sidebar (Desktop Right / Mobile Stacked Below) */}
          {!focusMode && (
            <div className="lg:col-span-4 space-y-6">
              <SidebarPanels
                words={metrics.words}
                charsWithSpaces={metrics.charsWithSpaces}
                wordGoal={wordGoal}
                onWordGoalChange={handleWordGoalChange}
                keywordDensity={keywordDensity}
                excludeStopWords={excludeStopWords}
                onToggleStopWords={handleToggleStopWords}
              />

              <AdSlot variant="sidebar-bottom" />
            </div>
          )}
        </div>

        {/* Below-the-Fold Ad Banner & SEO FAQ */}
        {!focusMode && (
          <>
            <div className="my-8 max-w-[728px] mx-auto">
              <AdSlot variant="below-fold-banner" />
            </div>

            <FaqSection />
          </>
        )}
      </main>

      {/* Quiet Footer (Hidden in Focus Mode) */}
      {!focusMode && (
        <footer className="border-t border-[#E3DFD5] dark:border-[#323835] bg-[#FDFCF9] dark:bg-[#222624]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6E6A61] dark:text-[#9CA39E] text-center sm:text-left">
            <span>Word &amp; Character Counter · Client-side browser utility</span>
            <span>Zero server uploads · All calculations stay on your device</span>
          </div>
        </footer>
      )}

      {/* 5-Second Clear Undo Toast */}
      {undoText !== null && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 flex items-center justify-between sm:justify-start gap-3 px-4 py-2.5 sm:py-3 rounded-xl bg-[#2C2A26] dark:bg-[#2A302D] text-[#FDFCF9] dark:text-[#E6E4DD] border border-[#403D37] dark:border-[#3E4642] shadow-lg"
        >
          <span className="text-xs font-medium">Text cleared</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndoClear}
              className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 text-xs font-semibold rounded-md bg-[#4F6D5A] hover:bg-[#5E806A] dark:bg-[#7FA38B] dark:text-[#1A1D1B] dark:hover:bg-[#91B39D] text-[#FDFCF9] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleDismissUndo}
              aria-label="Dismiss notification"
              className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1 text-[#B6B1A7] hover:text-[#FDFCF9] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
