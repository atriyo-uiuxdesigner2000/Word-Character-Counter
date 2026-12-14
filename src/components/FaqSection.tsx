import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does the Word & Character Counter protect my privacy?',
    answer:
      'Every calculation runs 100% locally inside your web browser using JavaScript. Your text is never transmitted over the network, stored on external servers, or shared with third parties. Drafts and preferences are saved only in your own browser’s localStorage.',
  },
  {
    question: 'How are reading time and speaking time calculated?',
    answer:
      'Reading time is estimated using an average adult silent reading speed of 200 words per minute (WPM). Speaking time is calculated at 130 WPM, the standard pace for clear presentations, podcasts, and speeches.',
  },
  {
    question: 'How are hyphenated words, emojis, and punctuation handled?',
    answer:
      'Hyphenated compounds (such as "well-known") and contractions ("don’t") count as single words. Standalone punctuation, extra whitespace, and emojis are excluded from the word count so punctuation-only inputs always return 0 words.',
  },
  {
    question: 'What are the character limits for Google SEO and social platforms?',
    answer:
      'Google typically truncates page titles around 60 characters and meta descriptions around 160 characters. Standard X (Twitter) posts allow up to 280 characters, Instagram captions allow up to 2,200 characters, and LinkedIn posts support up to 3,000 characters.',
  },
  {
    question: 'Does pasting from Microsoft Word or Google Docs keep messy styling?',
    answer:
      'No. The editor uses a clean plain-text input so pasted text automatically strips fonts, background colors, and HTML markup. You can also click "Clean Spaces" to collapse double spaces and excessive blank lines in one click.',
  },
  {
    question: 'Can it handle long essays, manuscripts, or 50,000+ words?',
    answer:
      'Yes. Core counts (words, characters, sentences, paragraphs, and reading time) run in a single fast pass over your text, while heavier keyword phrase analytics are debounced so typing and pasting long documents stay responsive.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="pt-8 border-t border-[#E3DFD5] dark:border-[#323835]"
    >
      <div className="max-w-3xl">
        <h2
          id="faq-heading"
          className="text-xl sm:text-2xl font-bold tracking-tight text-[#2C2A26] dark:text-[#E6E4DD]"
        >
          Frequently Asked Questions
        </h2>
        <p className="mt-2 text-sm text-[#6E6A61] dark:text-[#9CA39E]">
          Everything you need to know about private client-side word counting, platform limits, and keyword analysis.
        </p>

        <div className="mt-6 divide-y divide-[#E3DFD5] dark:divide-[#323835] border border-[#E3DFD5] dark:border-[#323835] rounded-xl bg-[#FDFCF9] dark:bg-[#222624] overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#E9EFEA]/70 dark:hover:bg-[#2C332F]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4F6D5A] dark:focus-visible:ring-[#7FA38B]"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#2C2A26] dark:text-[#E6E4DD]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6E6A61] dark:text-[#9CA39E] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm leading-relaxed text-[#6E6A61] dark:text-[#9CA39E]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
