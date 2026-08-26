import { Link } from 'react-router-dom';
import { categories } from '../content';
import { copy } from '../copy';
import { AjeebhaWordmark, CategoryArt, ClueFan } from './Brand';

export function Landing({ saved, onDiscard }: { saved: boolean; onDiscard: () => void }) {
  const preview = categories.slice(0, 3);
  return <main className="landing-shell landing-v2" id="main">
    <nav className="site-nav" aria-label="التنقل الرئيسي">
      <Link to="/" className="wordmark-link"><AjeebhaWordmark compact /></Link>
      <Link className="nav-how" to="/how-to-play">كيف تلعب؟ <span aria-hidden="true">←</span></Link>
    </nav>
    <section className="show-hero">
      <div className="hero-copy">
        <p className="mode-line"><span aria-hidden="true" /> {copy.noPhones}</p>
        <h1>كل دليل<br />يرفع الرهان.</h1>
        <p className="hero-support">لعبة مجلس لفريقين: شوفوا أصعب دليل، زايدوا على الأقل، وجيبوها قبل ما تنقلب الجولة.</p>
        <div className="hero-actions">
          <Link className="button primary" to={saved ? '/match' : '/setup'}>{saved ? 'كمّلوا المباراة' : 'ابدأوا التحدّي'} <span aria-hidden="true">←</span></Link>
          <Link className="button secondary" to="/how-to-play">شوفوا الفكرة في دقيقة</Link>
        </div>
        {saved && <button className="text-button" onClick={() => window.confirm('تبدؤون من جديد؟ المباراة المحفوظة بتنحذف.') && onDiscard()}>ابدأوا مباراة جديدة</button>}
        <div className="hero-proof"><b>٩</b><span>فئات سعودية وعالمية</span><i /><b>بدون جوالات</b><span>لابتوب وشاشة وبس</span></div>
      </div>
      <div className="auction-showcase" aria-label="مثال حي للمزاد العكسي">
        <div className="showcase-rays" aria-hidden="true" />
        <div className="showcase-categories" aria-hidden="true">{preview.map((category, index) => <div key={category.id} className={`mini-cover cover-${index}`} data-category={category.id}><CategoryArt id={category.id} /><b>{category.name}</b></div>)}</div>
        <article className="showcase-clue">
          <header><span>السعودية</span><b>أصعب دليل</b></header>
          <p>شيء مرتبط برقم ٢٠٣٠، لكنه مو سنة ميلاده.</p>
          <ClueFan active={3} />
        </article>
        <div className="showcase-bid"><small>الصقور يقولون</small><b>أجيبها من</b><strong>٣</strong><span>أدلة · ٣ نقاط</span></div>
        <div className="showcase-call">المزايدة عليكم يا النشامى</div>
      </div>
    </section>
    <section className="landing-category-ticker" aria-label="فئات اللعبة">{categories.map((category) => <span key={category.id}><i data-category={category.id} />{category.name}</span>)}</section>
  </main>;
}
