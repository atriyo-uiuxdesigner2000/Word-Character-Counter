import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import type { CaseMode } from '../utils/textTransform';

interface EditorToolbarProps {
  hasText: boolean;
  copied: boolean;
  savedLocally: boolean;
  storageAvailable: boolean;
  focusMode: boolean;
  onCopy: () => void;
  onCleanSpaces: () => void;
  onConvertCase: (mode: CaseMode) => void;
  onDownload: () => void;
  onToggleFocus: () => void;
  onClear: () => void;
}

const CASE_OPTIONS: { mode: CaseMode; label: string }[] = [
  { mode: 'sentence', label: 'Sentence case' },
  { mode: 'lower', label: 'lowercase' },
  { mode: 'upper', label: 'UPPERCASE' },
  { mode: 'title', label: 'Title Case' },
];

export function EditorToolbar({
  hasText,
  copied,
  savedLocally,
  storageAvailable,
  focusMode,
  onCopy,
  onCleanSpaces,
  onConvertCase,
  onDownload,
  onToggleFocus,
  onClear,
}: EditorToolbarProps) {
  const [caseOpen, setCaseOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!caseOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCaseOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCaseOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [caseOpen]);

  const btnBase =
    'inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer';
  const btnGhost = `${btnBase} text-[#2C2A26] dark:text-[#E6E4DD] hover:bg-[#E9EFEA] dark:hover:bg-[#2C332F]`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-[#E3DFD5] dark:border-[#323835] bg-[#F4F2EC]/65 dark:bg-[#1A1D1B]/55 rounded-t-xl">
      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={onCopy}
          disabled={!hasText}
          className={
            copied
              ? `${btnBase} bg-[#E9EFEA] text-[#4F6D5A] dark:bg-[#2C3830] dark:text-[#7FA38B]`
              : btnGhost
          }
          title="Copy text to clipboard"
        >
          {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>

        <button
          type="button"
          onClick={onCleanSpaces}
          disabled={!hasText}
          className={btnGhost}
          title="Remove extra spaces and excessive blank lines"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clean Spaces</span>
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setCaseOpen((prev) => !prev)}
            disabled={!hasText}
            aria-expanded={caseOpen}
            aria-haspopup="menu"
            className={btnGhost}
            title="Convert text case"
          >
            <Type className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Case</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
          </button>

          {caseOpen && (
            <div
              role="menu"
              aria-label="Case conversion options"
              className="absolute left-0 mt-1.5 w-44 py-1 bg-[#FDFCF9] dark:bg-[#222624] border border-[#E3DFD5] dark:border-[#323835] rounded-lg shadow-lg z-30"
            >
              {CASE_OPTIONS.map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onConvertCase(opt.mode);
                    setCaseOpen(false);
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 flex items-center text-left px-3 py-2 text-xs font-medium text-[#2C2A26] dark:text-[#E6E4DD] hover:bg-[#E9EFEA] dark:hover:bg-[#2C332F] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onDownload}
          disabled={!hasText}
          className={btnGhost}
          title="Download as .txt file"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Download .txt</span>
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasText}
          className={`${btnBase} text-[#A8443F] dark:text-[#D97C77] hover:bg-[#F5E8E7] dark:hover:bg-[#3A2625]`}
          title="Clear text"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {storageAvailable && (
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[#6E6A61] dark:text-[#9CA39E] whitespace-nowrap">
            {savedLocally ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#4F6D5A] dark:text-[#7FA38B]" aria-hidden="true" />
                <span>Saved locally</span>
              </>
            ) : (
              <span>Saving…</span>
            )}
          </span>
        )}

        <button
          type="button"
          onClick={onToggleFocus}
          className={`${btnBase} ${
            focusMode
              ? 'bg-[#4F6D5A] text-[#FDFCF9] hover:bg-[#435E4D] dark:bg-[#7FA38B] dark:text-[#1A1D1B] dark:hover:bg-[#6E927A]'
              : 'bg-[#FDFCF9] dark:bg-[#222624] text-[#2C2A26] dark:text-[#E6E4DD] border border-[#E3DFD5] dark:border-[#323835] hover:bg-[#E9EFEA] dark:hover:bg-[#2C332F]'
          }`}
          title={focusMode ? 'Exit Focus Mode (Esc)' : 'Enter distraction-free Focus Mode'}
        >
          {focusMode ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exit Focus</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Focus Mode</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
