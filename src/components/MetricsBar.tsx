import type { CoreMetrics } from '../utils/textAnalytics';

interface MetricsBarProps {
  metrics: CoreMetrics;
}

export function MetricsBar({ metrics }: MetricsBarProps) {
  const items = [
    { label: 'Words', value: metrics.words.toLocaleString(), primary: true },
    { label: 'Characters', value: metrics.charsWithSpaces.toLocaleString(), primary: true },
    { label: 'No spaces', value: metrics.charsWithoutSpaces.toLocaleString(), primary: false },
    { label: 'Sentences', value: metrics.sentences.toLocaleString(), primary: false },
    { label: 'Paragraphs', value: metrics.paragraphs.toLocaleString(), primary: false },
    { label: 'Reading time', value: metrics.readingTime, primary: false, title: 'Estimated at 200 WPM' },
    { label: 'Speaking time', value: metrics.speakingTime, primary: false, title: 'Estimated at 130 WPM' },
  ];

  return (
    <section
      aria-label="Live text statistics"
      className="border border-[#E3DFD5] dark:border-[#323835] rounded-xl overflow-hidden bg-[#E3DFD5] dark:bg-[#323835]"
    >
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-px">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <div
              key={item.label}
              title={item.title}
              className={`bg-[#FDFCF9] dark:bg-[#222624] px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 flex justify-between gap-0.5 min-w-0 ${
                isLast
                  ? 'col-span-3 sm:col-span-1 flex-row items-center sm:flex-col sm:items-start'
                  : 'flex-col'
              }`}
            >
              <span className="text-[11px] sm:text-xs font-medium text-[#6E6A61] dark:text-[#9CA39E] truncate">
                {item.label}
              </span>
              <span
                className={`font-mono tabular-nums tracking-tight truncate ${
                  item.primary
                    ? 'text-sm sm:text-xl font-semibold text-[#4F6D5A] dark:text-[#7FA38B]'
                    : 'text-xs sm:text-lg font-semibold text-[#2C2A26] dark:text-[#E6E4DD]'
                }`}
              >
                {item.value}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
