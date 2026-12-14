import { useState } from 'react';
import { BarChart3, Target } from 'lucide-react';
import type { KeywordDensityResult, KeywordEntry } from '../utils/textAnalytics';

interface SidebarPanelsProps {
  words: number;
  charsWithSpaces: number;
  wordGoal: number;
  onWordGoalChange: (goal: number) => void;
  keywordDensity: KeywordDensityResult;
  excludeStopWords: boolean;
  onToggleStopWords: () => void;
}

interface LimitConfig {
  id: string;
  label: string;
  limit: number;
  unit: 'chars' | 'words';
}

const PLATFORM_LIMITS: LimitConfig[] = [
  { id: 'meta-title', label: 'Google Meta Title', limit: 60, unit: 'chars' },
  { id: 'meta-desc', label: 'Google Meta Description', limit: 160, unit: 'chars' },
  { id: 'x-post', label: 'X (Twitter) Post', limit: 280, unit: 'chars' },
  { id: 'instagram', label: 'Instagram Caption', limit: 2200, unit: 'chars' },
  { id: 'linkedin', label: 'LinkedIn Post', limit: 3000, unit: 'chars' },
];

function formatUnit(count: number, unit: 'chars' | 'words'): string {
  const abs = Math.abs(count);
  if (unit === 'chars') return abs === 1 ? 'char' : 'chars';
  return abs === 1 ? 'word' : 'words';
}

function getProgressMeta(current: number, limit: number, unit: 'chars' | 'words') {
  const safeLimit = Math.max(1, limit);
  const ratio = current / safeLimit;
  const pct = Math.min(100, Math.round(ratio * 100));
  const diff = safeLimit - current;

  let barColor = 'bg-[#4F6D5A] dark:bg-[#7FA38B]';
  let statusTextColor = 'text-[#6E6A61] dark:text-[#9CA39E]';
  let statusLabel = `${diff.toLocaleString()} ${formatUnit(diff, unit)} remaining`;

  if (current === 0) {
    barColor = 'bg-[#D6D1C6] dark:bg-[#3A413D]';
    statusLabel = `${safeLimit.toLocaleString()} ${formatUnit(safeLimit, unit)} remaining`;
  } else if (current > safeLimit) {
    const over = Math.abs(diff);
    barColor = 'bg-[#B84A4A] dark:bg-[#D97C77]';
    statusTextColor = 'text-[#A8443F] dark:text-[#D97C77] font-medium';
    statusLabel = `${over.toLocaleString()} ${formatUnit(over, unit)} over limit`;
  } else if (ratio >= 0.85) {
    barColor = 'bg-[#B77928] dark:bg-[#D49B4B]';
    statusTextColor = 'text-[#9A631B] dark:text-[#D49B4B] font-medium';
    statusLabel =
      diff === 0
        ? `0 ${formatUnit(0, unit)} remaining`
        : `${diff.toLocaleString()} ${formatUnit(diff, unit)} remaining`;
  }

  return { pct, barColor, statusTextColor, statusLabel };
}

export function SidebarPanels({
  words,
  charsWithSpaces,
  wordGoal,
  onWordGoalChange,
  keywordDensity,
  excludeStopWords,
  onToggleStopWords,
}: SidebarPanelsProps) {
  const [activeTab, setActiveTab] = useState<'limits' | 'keywords'>('limits');
  const [ngramTab, setNgramTab] = useState<1 | 2 | 3>(1);
  const [goalInput, setGoalInput] = useState<string>(String(wordGoal));

  const handleGoalInputChange = (raw: string) => {
    setGoalInput(raw);
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      onWordGoalChange(Math.min(1_000_000, parsed));
    }
  };

  const handleGoalBlur = () => {
    const parsed = Number.parseInt(goalInput, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setGoalInput(String(wordGoal));
    } else {
      const clamped = Math.min(1_000_000, parsed);
      setGoalInput(String(clamped));
      onWordGoalChange(clamped);
    }
  };

  const activeKeywords: KeywordEntry[] =
    ngramTab === 1
      ? keywordDensity.oneWord
      : ngramTab === 2
      ? keywordDensity.twoWord
      : keywordDensity.threeWord;

  const goalMeta = getProgressMeta(words, wordGoal, 'words');

  return (
    <section
      id="limits"
      aria-label="Writing goals, platform limits, and keyword density"
      className="bg-[#FDFCF9] dark:bg-[#222624] border border-[#E3DFD5] dark:border-[#323835] rounded-xl overflow-hidden"
    >
      {/* Primary Sidebar Tabs */}
      <div
        role="tablist"
        aria-label="Analysis tools"
        className="grid grid-cols-2 border-b border-[#E3DFD5] dark:border-[#323835] bg-[#F4F2EC]/70 dark:bg-[#1A1D1B]/60 p-1 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'limits'}
          onClick={() => setActiveTab('limits')}
          className={`flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B] ${
            activeTab === 'limits'
              ? 'bg-[#4F6D5A] text-[#FDFCF9] dark:bg-[#7FA38B] dark:text-[#1A1D1B] shadow-xs'
              : 'text-[#6E6A61] dark:text-[#9CA39E] hover:text-[#2C2A26] dark:hover:text-[#E6E4DD] hover:bg-[#E9EFEA]/60 dark:hover:bg-[#2C332F]/60'
          }`}
        >
          <Target className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Limits &amp; Goal</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'keywords'}
          onClick={() => setActiveTab('keywords')}
          className={`flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B] ${
            activeTab === 'keywords'
              ? 'bg-[#4F6D5A] text-[#FDFCF9] dark:bg-[#7FA38B] dark:text-[#1A1D1B] shadow-xs'
              : 'text-[#6E6A61] dark:text-[#9CA39E] hover:text-[#2C2A26] dark:hover:text-[#E6E4DD] hover:bg-[#E9EFEA]/60 dark:hover:bg-[#2C332F]/60'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Keyword Density</span>
        </button>
      </div>

      {/* Tab 1: Platform Limits & Custom Goal */}
      {activeTab === 'limits' ? (
        <div className="p-4 space-y-5">
          {/* Custom Word Goal */}
          <div className="pb-4 border-b border-[#E3DFD5] dark:border-[#323835] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="custom-word-goal"
                className="text-xs font-semibold text-[#2C2A26] dark:text-[#E6E4DD]"
              >
                Custom Word Goal
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="custom-word-goal"
                  type="number"
                  min={1}
                  max={1000000}
                  inputMode="numeric"
                  value={goalInput}
                  onChange={(e) => handleGoalInputChange(e.target.value)}
                  onBlur={handleGoalBlur}
                  className="w-24 sm:w-20 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 sm:px-2 sm:py-1 text-right text-base sm:text-xs font-mono tabular-nums rounded-md border border-[#E3DFD5] dark:border-[#323835] bg-[#F4F2EC] dark:bg-[#1A1D1B] text-[#2C2A26] dark:text-[#E6E4DD] focus:outline-none focus:ring-2 focus:ring-[#4F6D5A] dark:focus:ring-[#7FA38B]"
                />
                <span className="text-xs text-[#6E6A61] dark:text-[#9CA39E]">words</span>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-[#ECE8DF] dark:bg-[#1A1D1B] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${goalMeta.barColor}`}
                style={{ width: `${goalMeta.pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="font-mono text-[#6E6A61] dark:text-[#9CA39E]">
                {words.toLocaleString()} / {wordGoal.toLocaleString()}
              </span>
              <span className={goalMeta.statusTextColor}>{goalMeta.statusLabel}</span>
            </div>
          </div>

          {/* Platform Character Limits */}
          <div className="space-y-4">
            {PLATFORM_LIMITS.map((platform) => {
              const meta = getProgressMeta(charsWithSpaces, platform.limit, 'chars');
              return (
                <div key={platform.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#2C2A26] dark:text-[#E6E4DD] truncate">
                      {platform.label}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-[#6E6A61] dark:text-[#9CA39E] shrink-0">
                      {charsWithSpaces.toLocaleString()} / {platform.limit.toLocaleString()}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#ECE8DF] dark:bg-[#1A1D1B] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${meta.barColor}`}
                      style={{ width: `${meta.pct}%` }}
                    />
                  </div>

                  <div className="flex justify-end text-[11px] tabular-nums">
                    <span className={meta.statusTextColor}>{meta.statusLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Tab 2: Keyword Density Analyzer */
        <div className="p-4 space-y-4">
          {/* N-gram Sub-tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#1A1D1B]">
            {([1, 2, 3] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setNgramTab(n)}
                className={`flex-1 min-h-[40px] sm:min-h-0 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  ngramTab === n
                    ? 'bg-[#FDFCF9] dark:bg-[#2C332F] text-[#2C2A26] dark:text-[#E6E4DD] shadow-xs'
                    : 'text-[#6E6A61] dark:text-[#9CA39E] hover:text-[#2C2A26] dark:hover:text-[#E6E4DD]'
                }`}
              >
                {n}-Word
              </button>
            ))}
          </div>

          {/* Stop Words Toggle */}
          <div className="flex items-center justify-between gap-3 py-1">
            <span className="text-xs font-medium text-[#2C2A26] dark:text-[#E6E4DD]">
              Exclude common stop words
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={excludeStopWords}
              aria-label="Exclude common stop words"
              onClick={onToggleStopWords}
              className={`relative inline-flex h-6 w-11 sm:h-5 sm:w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B] ${
                excludeStopWords
                  ? 'bg-[#4F6D5A] dark:bg-[#7FA38B]'
                  : 'bg-[#D6D1C6] dark:bg-[#3A413D]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 sm:h-3.5 sm:w-3.5 rounded-full bg-[#FDFCF9] dark:bg-[#1A1D1B] transition-transform duration-150 ${
                  excludeStopWords ? 'translate-x-6 sm:translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Top 10 List */}
          {activeKeywords.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#E3DFD5] dark:border-[#323835] rounded-lg px-4">
              <p className="text-xs text-[#6E6A61] dark:text-[#9CA39E]">
                {keywordDensity.totalWordsAnalyzed === 0
                  ? 'Start typing or paste text to inspect top keywords and phrases.'
                  : `No ${ngramTab}-word phrases found with current filter settings.`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E3DFD5] dark:divide-[#323835] border border-[#E3DFD5] dark:border-[#323835] rounded-lg overflow-hidden">
              {activeKeywords.map((item, idx) => (
                <div
                  key={item.phrase}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs bg-[#FDFCF9] dark:bg-[#222624] hover:bg-[#E9EFEA]/70 dark:hover:bg-[#2C332F]/70 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono tabular-nums text-[11px] text-[#6E6A61] dark:text-[#9CA39E] w-4 shrink-0">
                      {idx + 1}.
                    </span>
                    <span className="font-medium text-[#2C2A26] dark:text-[#E6E4DD] truncate">
                      {item.phrase}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                    <span className="text-[11px] font-semibold text-[#2C2A26] dark:text-[#E6E4DD]">
                      {item.count}
                    </span>
                    <span className="px-1.5 py-0.5 text-[11px] rounded bg-[#E9EFEA] dark:bg-[#2C352F] text-[#4F6D5A] dark:text-[#7FA38B]">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
