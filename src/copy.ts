export const copy = {
  product: 'أجيبها',
  promise: 'كم تلميح تحتاج عشان تجيبها؟',
  support: 'زايد على التلميحات، خاطر بالنقاط، وإذا خبصت… الفرصة للفريق الآخر.',
  noPhones: 'فريقان · لابتوب وشاشة · بدون جوالات',
  auctionWarning: 'ممنوع تقولون الإجابة وقت المزاد',
  offline: 'النت ضعيف، بس تقدرون تكملون',
  saved: 'لحظة، المباراة محفوظة',
  noSaved: 'ما عندكم مباراة محفوظة',
} as const;

export function arabicNumber(value: number): string {
  return String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}
