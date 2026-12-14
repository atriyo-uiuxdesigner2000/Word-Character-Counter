export interface CoreMetrics {
  words: number;
  charsWithSpaces: number;
  charsWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTime: string;
  speakingTime: string;
}

export interface KeywordEntry {
  phrase: string;
  count: number;
  percentage: number;
}

export interface KeywordDensityResult {
  oneWord: KeywordEntry[];
  twoWord: KeywordEntry[];
  threeWord: KeywordEntry[];
  totalWordsAnalyzed: number;
}

const UNICODE_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const WORD_EXTRACT_REGEX = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', "aren't", 'as', 'at', 'be', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'by', 'can', "can't", 'cannot', 'could',
  "couldn't", 'did', "didn't", 'do', 'does', "doesn't", 'doing', "don't", 'down',
  'during', 'each', 'few', 'for', 'from', 'further', 'had', "hadn't", 'has',
  "hasn't", 'have', "haven't", 'having', 'he', "he'd", "he'll", "he's", 'her',
  'here', "here's", 'hers', 'herself', 'him', 'himself', 'his', 'how', "how's",
  'i', "i'd", "i'll", "i'm", "i've", 'if', 'in', 'into', 'is', "isn't", 'it',
  "it's", 'its', 'itself', 'just', "let's", 'me', 'more', 'most', "mustn't", 'my',
  'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or',
  'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
  "shan't", 'she', "she'd", "she'll", "she's", 'should', "shouldn't", 'so',
  'some', 'such', 'than', 'that', "that's", 'the', 'their', 'theirs', 'them',
  'themselves', 'then', 'there', "there's", 'these', 'they', "they'd", "they'll",
  "they're", "they've", 'this', 'those', 'through', 'to', 'too', 'under', 'until',
  'up', 'very', 'was', "wasn't", 'we', "we'd", "we'll", "we're", "we've", 'were',
  "weren't", 'what', "what's", 'when', "when's", 'where', "where's", 'which',
  'while', 'who', "who's", 'whom', 'why', "why's", 'will', 'with', "won't",
  'would', "wouldn't", 'you', "you'd", "you'll", "you're", "you've", 'your',
  'yours', 'yourself', 'yourselves',
]);

function isWhitespaceCode(code: number): boolean {
  return (
    code === 32 || // space
    code === 9 || // \t
    code === 10 || // \n
    code === 13 || // \r
    code === 11 || // \v
    code === 12 || // \f
    code === 160 || // nbsp
    code === 8203 || // zero-width space
    code === 8239 || // narrow nbsp
    code === 12288 // ideographic space
  );
}

function isDigitCode(code: number): boolean {
  return code >= 48 && code <= 57;
}

function isWordCharAt(text: string, index: number, code: number): boolean {
  // Fast ASCII check
  if (
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    (code >= 48 && code <= 57) // 0-9
  ) {
    return true;
  }
  if (code < 128) return false;

  // Handle UTF-16 surrogate pair
  if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
    const next = text.charCodeAt(index + 1);
    if (next >= 0xdc00 && next <= 0xdfff) {
      const cp = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
      return UNICODE_LETTER_OR_DIGIT.test(String.fromCodePoint(cp));
    }
  }
  return UNICODE_LETTER_OR_DIGIT.test(text[index]);
}

function isSentenceBoundaryFollow(code: number): boolean {
  if (code === -1) return true;
  return (
    isWhitespaceCode(code) ||
    code === 34 || // "
    code === 39 || // '
    code === 8221 || // ”
    code === 8217 || // ’
    code === 41 || // )
    code === 93 || // ]
    code === 125 // }
  );
}

export function formatDuration(words: number, wpm: number): string {
  if (words <= 0 || wpm <= 0) return '0 sec';
  const totalSeconds = Math.round((words / wpm) * 60);
  if (totalSeconds < 60) return '< 1 min';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return secs === 0 ? `${mins} min` : `${mins} min ${secs} sec`;
}

export function analyzeCoreMetrics(text: string): CoreMetrics {
  const len = text.length;
  if (len === 0) {
    return {
      words: 0,
      charsWithSpaces: 0,
      charsWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTime: '0 sec',
      speakingTime: '0 sec',
    };
  }

  let words = 0;
  let charsWithSpaces = 0;
  let charsWithoutSpaces = 0;
  let sentences = 0;
  let paragraphs = 0;

  let inWord = false;
  let pendingJoiner = false;
  let hasWordInSentence = false;
  let inSentenceEnd = false;
  let lineHasWord = false;

  for (let i = 0; i < len; i++) {
    const code = text.charCodeAt(i);

    // Skip low surrogates in character counting (already counted via high surrogate)
    const isLowSurrogate = code >= 0xdc00 && code <= 0xdfff;
    if (!isLowSurrogate) {
      charsWithSpaces++;
      if (!isWhitespaceCode(code)) {
        charsWithoutSpaces++;
      }
    }

    // Paragraph tracking on newlines
    if (code === 10) {
      if (lineHasWord) {
        paragraphs++;
        lineHasWord = false;
      }
      inWord = false;
      pendingJoiner = false;
      continue;
    }

    if (code === 13) {
      // Handle standalone \r (classic Mac line endings) if not followed by \n
      if (i + 1 >= len || text.charCodeAt(i + 1) !== 10) {
        if (lineHasWord) {
          paragraphs++;
          lineHasWord = false;
        }
      }
      inWord = false;
      pendingJoiner = false;
      continue;
    }

    if (isWordCharAt(text, i, code)) {
      if (!inWord) {
        words++;
        inWord = true;
      }
      pendingJoiner = false;
      hasWordInSentence = true;
      inSentenceEnd = false;
      lineHasWord = true;
      continue;
    }

    // Hyphen (-) or apostrophe (' / ’) inside a word
    if ((code === 45 || code === 39 || code === 8217) && inWord && !pendingJoiner) {
      pendingJoiner = true;
      continue;
    }

    inWord = false;
    pendingJoiner = false;

    // Sentence boundary check: . (46), ! (33), ? (63), … (8230)
    if (code === 46 || code === 33 || code === 63 || code === 8230) {
      if (code === 46) {
        const prevCode = i > 0 ? text.charCodeAt(i - 1) : -1;
        const nextCode = i + 1 < len ? text.charCodeAt(i + 1) : -1;
        // Skip decimals like 3.14 or domains like site.com
        if (isDigitCode(prevCode) && isDigitCode(nextCode)) {
          continue;
        }
        if (nextCode !== -1 && !isSentenceBoundaryFollow(nextCode) && nextCode !== 46 && nextCode !== 33 && nextCode !== 63) {
          continue;
        }
      }

      if (hasWordInSentence && !inSentenceEnd) {
        sentences++;
        hasWordInSentence = false;
        inSentenceEnd = true;
      }
    } else if (!isWhitespaceCode(code)) {
      inSentenceEnd = false;
    }
  }

  if (hasWordInSentence) {
    sentences++;
  }
  if (lineHasWord) {
    paragraphs++;
  }

  return {
    words,
    charsWithSpaces,
    charsWithoutSpaces,
    sentences,
    paragraphs,
    readingTime: formatDuration(words, 200),
    speakingTime: formatDuration(words, 130),
  };
}

function getTopNGrams(
  tokens: string[],
  n: 1 | 2 | 3,
  excludeStopWords: boolean,
  totalWords: number
): KeywordEntry[] {
  if (tokens.length < n || totalWords === 0) return [];

  const counts = new Map<string, number>();

  if (n === 1) {
    for (let i = 0; i < tokens.length; i++) {
      const w = tokens[i];
      if (excludeStopWords && STOP_WORDS.has(w)) continue;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  } else if (n === 2) {
    for (let i = 0; i <= tokens.length - 2; i++) {
      const w1 = tokens[i];
      const w2 = tokens[i + 1];
      if (excludeStopWords && (STOP_WORDS.has(w1) || STOP_WORDS.has(w2))) {
        continue;
      }
      const phrase = `${w1} ${w2}`;
      counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
    }
  } else {
    for (let i = 0; i <= tokens.length - 3; i++) {
      const w1 = tokens[i];
      const w2 = tokens[i + 1];
      const w3 = tokens[i + 2];
      if (
        excludeStopWords &&
        (STOP_WORDS.has(w1) || STOP_WORDS.has(w3) || (STOP_WORDS.has(w1) && STOP_WORDS.has(w2) && STOP_WORDS.has(w3)))
      ) {
        continue;
      }
      const phrase = `${w1} ${w2} ${w3}`;
      counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
    }
  }

  if (counts.size === 0) return [];

  const entries: KeywordEntry[] = [];
  const denominator = Math.max(1, totalWords - (n - 1));

  counts.forEach((count, phrase) => {
    entries.push({
      phrase,
      count,
      percentage: Math.min(100, Number(((count / denominator) * 100).toFixed(1))),
    });
  });

  entries.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.phrase.localeCompare(b.phrase);
  });

  return entries.slice(0, 10);
}

export function analyzeKeywordDensity(text: string, excludeStopWords: boolean): KeywordDensityResult {
  if (!text.trim()) {
    return {
      oneWord: [],
      twoWord: [],
      threeWord: [],
      totalWordsAnalyzed: 0,
    };
  }

  const normalized = text.toLowerCase().replace(/’/g, "'");
  const matches = normalized.match(WORD_EXTRACT_REGEX);
  if (!matches || matches.length === 0) {
    return {
      oneWord: [],
      twoWord: [],
      threeWord: [],
      totalWordsAnalyzed: 0,
    };
  }

  const totalWords = matches.length;

  return {
    oneWord: getTopNGrams(matches, 1, excludeStopWords, totalWords),
    twoWord: getTopNGrams(matches, 2, excludeStopWords, totalWords),
    threeWord: getTopNGrams(matches, 3, excludeStopWords, totalWords),
    totalWordsAnalyzed: totalWords,
  };
}
