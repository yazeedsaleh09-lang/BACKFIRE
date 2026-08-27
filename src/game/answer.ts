export interface AnswerSet {
  primaryAnswer: string;
  acceptedAnswers: readonly string[];
  rejectedCommonAnswers?: readonly string[];
}

export type AnswerVerdict = 'accepted' | 'rejected' | 'review';

const arabicDigits = '٠١٢٣٤٥٦٧٨٩';

export function normalizeAnswer(value: string): string {
  return [...value]
    .map((character) => {
      const digit = arabicDigits.indexOf(character);
      return digit >= 0 ? String(digit) : character;
    })
    .join('')
    .normalize('NFKC')
    .toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/[ـ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function classifyAnswer(input: string, answerSet: AnswerSet): AnswerVerdict {
  const normalized = normalizeAnswer(input);
  if (!normalized) return 'rejected';
  const rejected = (answerSet.rejectedCommonAnswers ?? []).map(normalizeAnswer);
  if (rejected.includes(normalized)) return 'rejected';
  const accepted = [answerSet.primaryAnswer, ...answerSet.acceptedAnswers].map(normalizeAnswer);
  return accepted.includes(normalized) ? 'accepted' : 'review';
}

export function isAcceptedAnswer(input: string, answerSet: AnswerSet): boolean {
  return classifyAnswer(input, answerSet) === 'accepted';
}
