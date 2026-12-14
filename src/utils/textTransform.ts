export type CaseMode = 'sentence' | 'lower' | 'upper' | 'title';

const MINOR_TITLE_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from',
  'in', 'into', 'nor', 'of', 'on', 'or', 'out', 'over',
  'per', 'the', 'to', 'up', 'via', 'with',
]);

export function cleanSpaces(text: string): string {
  if (!text) return '';
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t\u00A0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function convertCase(text: string, mode: CaseMode): string {
  if (!text) return '';

  switch (mode) {
    case 'lower':
      return text.toLowerCase();
    case 'upper':
      return text.toUpperCase();
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*|[.!?…]\s+|\n+\s*)(\p{L})/gu, (_match, prefix: string, letter: string) => {
          return `${prefix}${letter.toUpperCase()}`;
        });
    case 'title':
      return text
        .split('\n')
        .map((line) => {
          const tokens = line.split(/(\s+)/);
          const wordIndices: number[] = [];
          for (let i = 0; i < tokens.length; i++) {
            if (tokens[i] && !/^\s+$/.test(tokens[i])) {
              wordIndices.push(i);
            }
          }
          const firstWordIdx = wordIndices[0];
          const lastWordIdx = wordIndices[wordIndices.length - 1];

          return tokens
            .map((token, idx) => {
              if (!token || /^\s+$/.test(token)) return token;
              const lower = token.toLowerCase();
              const plain = lower.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
              const isEdgeWord = idx === firstWordIdx || idx === lastWordIdx;
              if (!isEdgeWord && MINOR_TITLE_WORDS.has(plain)) {
                return lower;
              }
              return lower.replace(/\p{L}/u, (ch) => ch.toUpperCase());
            })
            .join('');
        })
        .join('\n');
  }
}

export function downloadTextFile(text: string, filename = 'document.txt'): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
