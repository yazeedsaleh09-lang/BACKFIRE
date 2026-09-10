import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { CategoryId } from '../content';

/** الشعار المعتمد: «أجيبها» بخط غروب مع النقطة والخط الكهرماني تحته. */
export function AjeebhaWordmark({ small = false, onDark = false }: { small?: boolean; onDark?: boolean }) {
  return <span className={`wordmark ${small ? 'sm' : ''} ${onDark ? 'on-dark' : ''}`}>
    <b>أجيبها</b>
    <i aria-hidden="true" />
  </span>;
}

export function WordmarkLink({ small = false, onDark = false }: { small?: boolean; onDark?: boolean }) {
  return <Link to="/" className="wordmark-link" aria-label="أجيبها، الصفحة الرئيسية">
    <AjeebhaWordmark small={small} onDark={onDark} />
  </Link>;
}

export type IconName =
  | 'arrow' | 'chevron' | 'gear' | 'people' | 'star' | 'clock' | 'coins' | 'bulb' | 'flag'
  | 'play' | 'pause' | 'image' | 'warning' | 'check' | 'close' | 'forward' | 'stopwatch'
  | 'sound' | 'motion' | 'expand' | 'pauseCircle' | 'replay' | 'palm' | 'ball'
  | 'cards' | 'stack' | 'megaphone' | 'trophy' | 'plusTwo' | 'lock' | 'arrowForward';

const paths: Record<IconName, ReactNode> = {
  arrow: <><path d="M15 5 8 12l7 7" /><path d="M17 12H8" /></>,
  chevron: <path d="M14 6 8 12l6 6" />,
  gear: <><path d="M19.4 13.1a7.6 7.6 0 0 0 0-2.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.8-1.1L14.8 3h-3.9l-.4 2.8c-.7.2-1.3.6-1.8 1.1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2.2l-2 1.6 2 3.4 2.4-1c.5.5 1.1.9 1.8 1.1l.4 2.8h3.9l.4-2.8c.7-.2 1.3-.6 1.8-1.1l2.4 1 2-3.4z" /><circle cx="12.9" cy="12" r="2.7" /></>,
  people: <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" /><path d="M16 6.2a3 3 0 0 1 0 5.6M17 14.4c2 .7 3.5 2.4 3.5 4.6" /></>,
  star: <path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z" />,
  clock: <><circle cx="12" cy="12" r="8.4" /><path d="M12 7.2V12l3.2 2" /></>,
  coins: <><ellipse cx="12" cy="7" rx="7" ry="2.8" /><path d="M5 7v4.2c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V7" /><path d="M5 11.6v4.2c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-4.2" /></>,
  bulb: <><path d="M9 17h6" /><path d="M10 20h4" /><path d="M12 3.4a5.6 5.6 0 0 0-3.3 10.1c.5.4.8 1 .8 1.6h5c0-.6.3-1.2.8-1.6A5.6 5.6 0 0 0 12 3.4z" /></>,
  flag: <><path d="M6 21V4" /><path d="M6 5h12l-2.6 3.6L18 12H6" /></>,
  play: <path className="solid" d="M8 5.6 19 12 8 18.4z" />,
  pause: <><path d="M9.5 5.5v13M14.5 5.5v13" /></>,
  image: <><rect x="3.2" y="5" width="17.6" height="14" rx="2" /><circle cx="15.5" cy="9.5" r="1.6" /><path d="m4 17 5-5.4 4.4 4.6 2.4-2.2L20.6 18" /></>,
  warning: <><path d="M12 4.2 21 19.6H3z" /><path d="M12 10v4.2" /><path d="M12 17.1v.1" /></>,
  check: <path d="m5 12.6 4.6 4.4L19 7.4" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  forward: <><path d="M4 6.4 12 12l-8 5.6z" /><path d="M12 6.4 20 12l-8 5.6z" /></>,
  stopwatch: <><circle cx="12" cy="13.4" r="7.4" /><path d="M12 9.6v3.8l2.6 1.6" /><path d="M9.6 2.8h4.8" /><path d="M12 2.8v2.6" /><path d="m18.4 6.6 1.6-1.6" /></>,
  sound: <><path d="M4.6 9.4h3.2L12 5.8v12.4l-4.2-3.6H4.6z" /><path d="M15.6 9.6a3.6 3.6 0 0 1 0 4.8" /><path d="M18 7.4a7 7 0 0 1 0 9.2" /></>,
  motion: <><circle cx="14.6" cy="4.6" r="1.8" /><path d="M8.4 21l2.4-5.4-2.6-2.2.8-4.6 3.6-1.4 3 2.6 2.8.8" /><path d="m12.6 13.4 2.8 2.2.8 5.4" /><path d="m9.4 8.8-3.8 1.6-1.4 3.2" /></>,
  expand: <path d="M9 4.4H4.4V9M15 4.4h4.6V9M9 19.6H4.4V15M15 19.6h4.6V15" />,
  pauseCircle: <><circle cx="12" cy="12" r="8.4" /><path d="M10.2 9.2v5.6M13.8 9.2v5.6" /></>,
  replay: <><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20.4 4.2v4.4H16" /></>,
  palm: <><path d="M12 21v-8.6" /><path d="M12 12.4C10 9.6 6.8 8.8 4.4 10.2 6 6.8 9.6 6 12 8.2c.6-3 3.6-4.6 6.4-3.4-2.2.6-3.4 2-3.6 3.8 2.4-1.4 5 .2 5.2 2.8-1.8-1.6-4.6-1.4-6 .8" /></>,
  ball: <><circle cx="12" cy="12" r="8.4" /><path d="m12 7.2 3.6 2.6-1.4 4.3h-4.4L8.4 9.8z" /><path d="M12 3.6v3.6M19.9 9.6l-4.3 3.2M17 19.6l-2.8-5.5M7 19.6l2.8-5.5M4.1 9.6l4.3 3.2" /></>,
  cards: <><rect x="3.4" y="6.4" width="8.6" height="12.2" rx="1.6" transform="rotate(-9 7.7 12.5)" /><rect x="12.4" y="5.4" width="8.6" height="12.2" rx="1.6" transform="rotate(7 16.7 11.5)" /></>,
  stack: <><rect x="4.4" y="5.6" width="15.2" height="11.6" rx="1.8" /><path d="M6.4 19.2h13.2M8.4 21.2h11.2" /><path d="M10.4 10.2a1.9 1.9 0 1 1 2.4 1.9v1.2" /><path d="M12.8 14.9v.1" /></>,
  megaphone: <><path d="M4.6 10.2v3.6a1.6 1.6 0 0 0 1.6 1.6h1.6l9-4.8V6.4l-9 4.8H6.2" /><path d="M7.8 15.4 9 20.4h2.6l-1-4.4" /><path d="M19.2 8.6a3.4 3.4 0 0 1 0 6.8" /></>,
  trophy: <><path d="M8 4.4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6h-3v1.6A3.4 3.4 0 0 0 8.4 11M16 6h3v1.6A3.4 3.4 0 0 1 15.6 11" /><path d="M12 13.4v3.4M9 20.2h6M10 16.8h4v3.4h-4z" /></>,
  plusTwo: <><path d="M4 12h5M6.5 9.5v5" /><path d="M13.4 9.4a2.6 2.6 0 0 1 4.6 1.7c0 2.2-4.6 3.4-4.6 5.5H20" /></>,
  lock: <><rect x="5" y="10.6" width="14" height="9.8" rx="2" /><path d="M8.6 10.6V8.2a3.4 3.4 0 0 1 6.8 0v2.4" /></>,
  /* سهم فيزيائي نحو اليمين لانتقال المجموع القديم ← الجديد داخل حاوية LTR. */
  arrowForward: <><path d="M9 5l7 7-7 7" /><path d="M7 12h9" /></>,
};

export function Icon({ name, className = '', title }: { name: IconName; className?: string; title?: string }) {
  return <svg
    className={`icon icon-${name} ${className}`}
    viewBox="0 0 24 24"
    role={title ? 'img' : undefined}
    aria-hidden={title ? undefined : true}
    aria-label={title}
    focusable="false"
  >
    {title && <title>{title}</title>}
    {paths[name]}
  </svg>;
}

/** الكولاج المعتمد كما سُلّم، مع تسميات الفئات كنص حي فوقه. */
/** إحداثيات فيزيائية من الحافة اليسرى لإطار الكولاج 1672×940. */
/* مقاسة من home-hero.png داخل صندوق الكولاج (١١٣١×٧٦٣ عند 1672). */
const collageLabels: readonly { text: readonly string[]; x: number; y: number; tone: 'ink' | 'paper' }[] = [
  { text: ['علوم', 'اكتشافات', 'مستقبل'], x: 58.5, y: 16.4, tone: 'ink' },
  { text: ['ثقافات', 'شعوب', 'حكايات'], x: 8.6, y: 48, tone: 'paper' },
  { text: ['تاريخ', 'أماكن', 'شخصيات'], x: 93.5, y: 52, tone: 'ink' },
  { text: ['رياضة', 'أبطال', 'لحظات'], x: 70.5, y: 71.7, tone: 'paper' },
];

export function HeroCollage({ eager = false, labels = true }: { eager?: boolean; labels?: boolean }) {
  return <div className="hero-collage">
    <picture>
      <source type="image/webp" srcSet="/brand/hero-collage-1000.webp 1000w, /brand/hero-collage.webp 1672w" sizes="(max-width: 900px) 92vw, 68vw" />
      <img
        src="/brand/hero-collage.png"
        alt="كولاج أجيبها: تمثال ورقيّ، كرة أرضية، كتب قديمة، كرة قدم، ونخيل أمام قلعة طينية"
        width="1672"
        height="940"
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : undefined}
      />
    </picture>
    {labels && <div className="collage-labels" aria-hidden="true">
      {collageLabels.map((label) => <span
        key={label.text.join('-')}
        className={`collage-label tone-${label.tone}`}
        style={{ '--x': `${label.x}%`, '--y': `${label.y}%` } as CSSProperties}
      >{label.text.map((line) => <b key={line}>{line}</b>)}</span>)}
    </div>}
  </div>;
}

const categoryAlt: Record<CategoryId, string> = {
  football: 'لاعب كرة قدم على ورق أزرق ممزق',
  saudi: 'قلعة طينية سعودية على ورق أزرق ممزق',
  screen: 'كلاكيت تصوير على ورق أزرق ممزق',
  games: 'يد تحكم ألعاب على ورق أزرق ممزق',
  anime: 'شخصية أنمي على ورق أزرق ممزق',
  brands: 'شعارات تجارية على ورق أزرق ممزق',
  food: 'طبق كبسة ودلة قهوة على ورق أزرق ممزق',
  general: 'كرة أرضية وكتب قديمة على ورق أزرق ممزق',
  islamic: 'مصحف وقبة مسجد على ورق أزرق ممزق',
};

/** غلاف الفئة المعتمد: بطاقة الكولاج المستخرجة من screens/categories-locked.png (٤٨٤×١٥٦)
 *  عبر scripts/extract-category-covers.py؛ شريط التسمية داخل الصورة نظيف والنص الحي فوقه. */
export function CategoryCover({ id, eager = false, decorative = false }: { id: CategoryId; eager?: boolean; decorative?: boolean }) {
  return <picture className="category-cover">
    <source type="image/webp" srcSet={`/category-covers/${id}.webp`} />
    <img
      src={`/category-covers/${id}.png`}
      alt={decorative ? '' : categoryAlt[id]}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      width="484"
      height="156"
    />
  </picture>;
}
