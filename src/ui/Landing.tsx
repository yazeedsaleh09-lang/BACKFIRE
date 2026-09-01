import { Link } from 'react-router-dom';
import { categories } from '../content';
import { copy } from '../copy';
import { AjeebhaWordmark, CategoryPhoto, WagerStamp } from './Brand';
import { SiteLinks } from './SitePages';

export function Landing({ saved, onDiscard }: { saved: boolean; onDiscard: () => void }) {
  const preview = ['anime', 'saudi', 'football'].map((id) => categories.find((category) => category.id === id)!);
  return <main className="landing-shell landing-v2" id="main">
    <nav className="site-nav" aria-label="التنقل الرئيسي">
      <Link to="/" className="wordmark-link"><AjeebhaWordmark compact /></Link>
      <div className="nav-actions"><Link to="/faq">الأسئلة</Link><Link className="nav-how" to="/how-to-play">كيف تلعب؟ <span aria-hidden="true">←</span></Link></div>
    </nav>
    <section className="show-hero">
      <div className="hero-copy">
        <p className="mode-line"><span aria-hidden="true" /> {copy.noPhones}</p>
        <h1>كل تلميح يرفع الرهان.</h1>
        <p className="hero-support">لعبة مجلس لفريقين: زايدوا بلا تلميحات، ثبّتوا المخاطرة، وجيبوها قبل ما تنقلب الجولة.</p>
        <div className="hero-actions">
          <Link className="button primary" to={saved ? '/match' : '/setup'}>{saved ? 'كمّلوا المباراة' : 'ابدأوا التحدّي'} <span aria-hidden="true">←</span></Link>
          <Link className="button secondary" to="/how-to-play">شوفوا الفكرة في دقيقة</Link>
        </div>
        {saved && <button className="text-button" onClick={() => window.confirm('تبدؤون من جديد؟ المباراة المحفوظة بتنحذف.') && onDiscard()}>ابدأوا مباراة جديدة</button>}
        <div className="hero-proof"><b>٩ فئات</b><span>٢٢٥ هدفًا · ١٬١٢٥ تلميحًا</span><i /><b>فريقان</b><span>وشاشة وحدة</span></div>
      </div>
      <div className="auction-showcase" aria-label="مثال بعد تثبيت المزاد وكشف أول تلميح">
        <div className="showcase-categories" aria-hidden="true">{preview.map((category, index) => <div key={category.id} className={`mini-cover cover-${index}`} data-category={category.id}><CategoryPhoto id={category.id} eager /><b>{category.name}</b><span>{['١', '٢', '٣'][index]}</span></div>)}</div>
        <article className="showcase-clue">
          <header><span>السعودية</span><b>التلميح ١ من ٥</b></header>
          <p>شيء مرتبط برقم ٢٠٣٠، لكنه مو سنة ميلاده.</p>
          <div className="showcase-evidence"><i className="revealed">١</i><i>٢</i><i>٣</i><i>٤</i><i>٥</i></div>
        </article>
        <div className="showcase-bid"><small>الصقور ثبتوا الرهان</small><WagerStamp value="٣" label="تلميحات" /><b>٣ نقاط لو جابوها</b></div>
        <div className="showcase-call"><span>بعد انتهاء المزاد</span><b>التلميح الأول مكشوف</b></div>
      </div>
    </section>
    <section className="landing-category-ticker" aria-label="فئات اللعبة">{categories.map((category) => <span key={category.id}>{category.name}</span>)}</section>
    <section className="landing-hook">
      <h2>المزاد يحدد المخاطرة. صوتكم يحسمها.</h2>
      <div><article><b>زايدوا</b><p>اختاروا أقل عدد تلميحات تقدرون تجيبون منه.</p></article><article><b>فكروا</b><p>كل تلميح يعطي الفريق المسيطر وقته، وبعده تظهر لحظة أجيبها!</p></article><article><b>جاوبوا</b><p>الإجابات منطوقة، والمنظّم يحكم بعد تثبيت جواب الفريقين.</p></article></div>
    </section>
    <section className="landing-abilities"><div><h2>أربع قدرات. كل وحدة تغير قرارًا.</h2><p>دبل النقاط، الأولوية لنا، تلميح زيادة، وغيّر الهدف. تختارون اثنتين لكل فريق وتستخدم كل واحدة مرة.</p></div><Link className="button secondary" to="/how-to-play">شوفوا القواعد والأمثلة</Link></section>
    <section className="landing-install"><h2>جهزوها قبل الجلسة</h2><p>ثبتوا أجيبها وافتحوها مرة، ثم تبقى الواجهة والمواد المحضّرة للمباراة جاهزة حتى لو ضعف الاتصال.</p><Link className="button primary" to="/install">طريقة التثبيت</Link></section>
    <footer className="site-footer"><AjeebhaWordmark compact /><SiteLinks /></footer>
  </main>;
}
