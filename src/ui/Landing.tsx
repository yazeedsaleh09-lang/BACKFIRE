import { Link } from 'react-router-dom';
import { categories } from '../content';
import { copy } from '../copy';

export function Landing({ saved, onDiscard }: { saved: boolean; onDiscard: () => void }) {
  return <main className="landing-shell" id="main">
    <nav className="site-nav" aria-label="التنقل الرئيسي"><Link className="brand" to="/">أجيبها<span aria-hidden="true">◆</span></Link><Link to="/how-to-play">كيف تلعب؟</Link></nav>
    <section className="hero">
      <div className="hero-copy">
        <p className="mode-line">{copy.noPhones}</p>
        <h1>{copy.promise}</h1>
        <p className="hero-support">{copy.support}</p>
        <div className="hero-actions">
          <Link className="button primary" to={saved ? '/match' : '/setup'}>{saved ? 'كمّلوا المباراة' : 'ابدأ اللعبة'}</Link>
          <Link className="button secondary" to="/how-to-play">كيف تلعب؟</Link>
        </div>
        {saved && <button className="text-button" onClick={() => window.confirm('تبدؤون من جديد؟ المباراة المحفوظة بتنحذف.') && onDiscard()}>ابدأ من جديد</button>}
      </div>
      <div className="hero-stage" aria-label="مثال للمزاد">
        <div className="stage-category">السعودية</div>
        <div className="stage-clue"><span>الدليل ١</span>شيء مرتبط برقم ٢٠٣٠، لكنه مو سنة ميلاده</div>
        <div className="stage-bid"><small>أجيبها من</small><strong>٣</strong></div>
        <p>{copy.auctionWarning}</p>
      </div>
    </section>
    <section className="how-strip" aria-label="شرح سريع">
      <article><b>شوفوا أول دليل</b><span>أصعب دليل يطلع قبل المزاد.</span></article>
      <article><b>زايدوا</b><span>الأقل أدلة هو اللي يحاول.</span></article>
      <article><b>جاوبوا</b><span>٢٥ ثانية وإجابة واحدة.</span></article>
      <article><b>اقطع أو اخطف</b><span>الخصم يقدر يقلب الجولة.</span></article>
    </section>
    <section className="category-preview"><h2>تسع فئات، وكل مباراة غير</h2><div className="category-ribbon">{categories.map((category) => <span key={category.id}>{category.name}</span>)}</div></section>
  </main>;
}

