import type { CategoryId } from '../content';

export function AjeebhaWordmark({ compact = false }: { compact?: boolean }) {
  return <span className={`ajeebha-wordmark ${compact ? 'compact' : ''}`} aria-label="أجيبها">
    <span className="wordmark-type">أجيبها</span>
    <span className="wordmark-mark" aria-hidden="true"><i /><i /><i /></span>
  </span>;
}

export function WagerStamp({ value, label }: { value: number | string; label?: string }) {
  return <span className="wager-stamp" aria-label={label ? `${label}: ${value}` : String(value)}>
    <strong>{value}</strong>
    {label && <small>{label}</small>}
  </span>;
}

export function CategoryPhoto({ id, eager = false }: { id: CategoryId; eager?: boolean }) {
  const alt = {
    football: 'مرمى كرة قدم تحت أضواء الملعب',
    saudi: 'واجهة أثرية منحوتة في صخور العلا',
    screen: 'كلاكيت تصوير سينمائي',
    games: 'قطع شطرنج زجاجية في مشهد تنافسي',
    anime: 'رسم أصلي لشخصية أنمي وسط خطوط حركة',
    brands: 'ملصقات باركود ترمز للعلامات التجارية',
    food: 'طبق كبسة سعودي',
    general: 'كرة أرضية داخل مكتبة كبيرة',
    islamic: 'زخارف هندسية على قبة مسجد في الرياض',
  }[id];
  return <picture className="category-photo">
    <source
      type="image/webp"
      srcSet={`/category-photos/${id}-640.webp 640w, /category-photos/${id}-1280.webp 1280w`}
      sizes="(max-width: 860px) 50vw, 33vw"
    />
    <img src={`/category-photos/${id}-1280.webp`} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width="1280" height="720" />
  </picture>;
}
