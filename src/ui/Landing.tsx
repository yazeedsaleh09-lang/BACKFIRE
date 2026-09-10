import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryById, type CategoryId } from '../content';
import { arabicNumber, t } from '../copy';
import { CategoryCover, HeroCollage, Icon, WordmarkLink, type IconName } from './Brand';
import { Dialog } from './Dialog';
import './home.css';

/** ترتيب التيزر من اليمين لليسار كما في screens/home-below-hero.png. */
const teaserIds: readonly CategoryId[] = ['food', 'general', 'football'];

const steps: readonly { title: string; detail: string; icon: IconName }[] = [
  { title: t.tutorial.step1, detail: 'سمّوا الفريقين واختاروا الفئات والقدرات.', icon: 'people' },
  { title: t.tutorial.step2, detail: 'اللي يراهن بتلميحات أقل يلعب الجولة.', icon: 'bulb' },
  { title: t.tutorial.step3, detail: 'قولوا الإجابة، وللفريق الثاني فرصة أجيبها في وقتها.', icon: 'megaphone' },
  { title: t.tutorial.step4, detail: 'يحدد مين جاوب صح أول، والمباراة تكمل.', icon: 'trophy' },
];

const notes: readonly { count: number; label: string; points: string }[] = [
  { count: 1, label: 'تلميح واحد', points: '٥ نقاط' },
  { count: 2, label: 'تلميحين', points: '٤ نقاط' },
  { count: 3, label: 'تلميحات', points: '٣ نقاط' },
];

const categoryName = (id: CategoryId) => categoryById.get(id)?.name ?? id;

/** الشاشة 01: الهيرو المقفل، ثم أقسام ما بعد الهيرو كما في المرجع المعتمد. */
export function Landing({ saved, onDiscard, onStartDemo }: { saved: boolean; onDiscard: () => void; onStartDemo: () => void }) {
  const navigate = useNavigate();
  const [confirmNew, setConfirmNew] = useState(false);

  /* أقسام ما بعد الهيرو تدخل مرة عند الظهور (MOTION: 160ms). بلا observer يبقى المحتوى ظاهرًا. */
  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.home .home-section'));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const section of sections) {
      if (section.getBoundingClientRect().top > window.innerHeight) section.classList.add('pending');
      observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return <div className="screen home">
    <header className="app-head">
      <WordmarkLink />
      <span aria-hidden="true" />
      <nav className="head-nav" aria-label="تنقّل أجيبها">
        <Link to="/categories-guide">{t.home.categories}</Link>
        <Link to="/how-to-play">{t.home.how}</Link>
      </nav>
    </header>

    <main id="main">
      <section className="hero">
        <div className="hero-copy">
          <h1 className="title brush">كم تلميح<br />تحتاجون؟</h1>
          <div className="actions">
            <Link className="btn lg" to={saved ? '/match' : '/setup'}>
              {saved ? t.home.resume : t.home.start}
              <span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
            </Link>
            {saved && <button type="button" className="textlink" onClick={() => setConfirmNew(true)}>{t.recovery.new}</button>}
          </div>
        </div>
        <HeroCollage eager />
      </section>

      <section className="home-section" aria-labelledby="home-stories">
        <h2 className="title brush center" id="home-stories">{t.home.storiesTitle}</h2>
        <p className="sub">{t.home.storiesLead}</p>
        <div className="teaser-grid">
          {teaserIds.map((id) => <article className="teaser" key={id}>
            <CategoryCover id={id} decorative />
            <span className="teaser-label">{categoryName(id)}</span>
          </article>)}
        </div>
        <div className="actions">
          <Link className="btn outline" to="/categories-guide">
            <Icon name="chevron" className="btn-icon" />{t.home.allCategories}
          </Link>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-simple">
        <h2 className="title brush center" id="home-simple">{t.home.simpleTitle}</h2>
        <p className="sub">{t.home.simpleLead}</p>
        <ol className="stepRow">
          {steps.map((step, index) => <li className="stepItem" key={step.title}>
            <span className="stepHead">
              <span className="stepNo" aria-hidden="true">{arabicNumber(index + 1)}</span>
              <Icon name={step.icon} />
            </span>
            <h3><span className="sr-only">الخطوة {arabicNumber(index + 1)}: </span>{step.title}</h3>
            <p>{step.detail}</p>
          </li>)}
        </ol>
        <div className="actions">
          <button type="button" className="btn" onClick={() => { onStartDemo(); navigate('/match'); }}>
            {t.tutorial.try}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
          </button>
        </div>
        <p className="footerNote center">{t.tutorial.demoNote}</p>
      </section>

      <section className="home-section value" aria-labelledby="home-value">
        <div className="split">
          <div className="valueCopy">
            <h2 className="title brush" id="home-value">{t.home.valueTitle}</h2>
            <p className="valueLead">{t.home.valueLead}</p>
            <p className="sub">{t.home.valueNote}</p>
          </div>
          <ul className="notes">
            {notes.map((note) => <li className="note" key={note.count}>
              <b>{arabicNumber(note.count)}</b>
              <span>{note.label}</span>
              <small>{note.points}</small>
            </li>)}
          </ul>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-faq">
        <h2 className="title brush center" id="home-faq">{t.home.faqTitle}</h2>
        <p className="sub">{t.home.faqLead}</p>
        <div className="faq-list">
          <details open>
            <summary>نحتاج جوالات؟</summary>
            <p>لا، شاشة واحدة تجمعكم والمنظّم يتحكّم باللعبة.</p>
          </details>
          <details>
            <summary>كيف نحسب النقاط؟</summary>
            <p>تلميحات أقل تعطي نقاطًا أكثر. قيمة الجولة ظاهرة، وبعض القدرات تؤثر فيها.</p>
          </details>
          <details>
            <summary>نقدر نكمل المباراة بعدين؟</summary>
            <p>على نفس الجهاز والمتصفح إذا بقيت بيانات الحفظ.</p>
          </details>
        </div>
      </section>

      <section className="home-section center" aria-labelledby="home-cta">
        <h2 className="title brush center" id="home-cta">{t.home.ctaTitle}</h2>
        <div className="actions">
          <Link className="btn" to="/setup">
            {t.home.ctaAction}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
          </Link>
        </div>
      </section>
    </main>

    {/* الحفظ لا يُمسح بضغطة واحدة: تأكيد صريح كما في حالة «استبدال الحفظ». */}
    {confirmNew && <Dialog titleText={t.recovery.replaceTitle} onClose={() => setConfirmNew(false)}>
      <p className="dialog-lead">{t.recovery.replaceDetail}</p>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={() => { setConfirmNew(false); onDiscard(); navigate('/setup'); }}>
          {t.recovery.replaceConfirm}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
        <button type="button" className="btn outline" onClick={() => setConfirmNew(false)}>{t.recovery.replaceKeep}</button>
      </div>
    </Dialog>}

    <footer className="site-footer">
      <WordmarkLink small />
      <nav aria-label="روابط أجيبها">
        <Link to="/how-to-play">{t.home.how}</Link>
        <Link to="/categories-guide">{t.home.categories}</Link>
        <Link to="/faq">الأسئلة الشائعة</Link>
        <Link to="/media-policy">مصادر الوسائط</Link>
      </nav>
    </footer>
  </div>;
}
