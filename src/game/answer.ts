export interface AnswerSet {
  primaryAnswer: string;
  acceptedAnswers: readonly string[];
  rejectedCommonAnswers?: readonly string[];
}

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

function editDistanceAtMostOne(left: string, right: string): boolean {
  if (left === right) return true;
  if (Math.abs(left.length - right.length) > 1 || Math.min(left.length, right.length) < 5) return false;
  let a = 0;
  let b = 0;
  let edits = 0;
  while (a < left.length && b < right.length) {
    if (left[a] === right[b]) {
      a += 1;
      b += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (left.length > right.length) a += 1;
    else if (right.length > left.length) b += 1;
    else {
      a += 1;
      b += 1;
    }
  }
  return edits + (a < left.length || b < right.length ? 1 : 0) <= 1;
}

export function isAcceptedAnswer(input: string, answerSet: AnswerSet): boolean {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  const rejected = (answerSet.rejectedCommonAnswers ?? []).map(normalizeAnswer);
  if (rejected.includes(normalized)) return false;
  const accepted = [answerSet.primaryAnswer, ...answerSet.acceptedAnswers].map(normalizeAnswer);
  return accepted.some((candidate) => candidate === normalized || editDistanceAtMostOne(candidate, normalized));
}

