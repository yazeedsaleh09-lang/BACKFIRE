import { Link, useNavigate } from 'react-router-dom';
import { arabicNumber, t } from '../copy';
import { HeroCollage, Icon, WordmarkLink, type IconName } from './Brand';
import './home.css';

/** الأيقونات الأربع الزرقاء كما في screens/how-to-play.jpeg وdesign-source. */
const steps: readonly { title: string; detail: string; icon: IconName }[] = [
  { title: t.tutorial.step1, detail: t.tutorial.step1detail, icon: 'cards' },
  { title: t.tutorial.step2, detail: t.tutorial.step2detail, icon: 'stack' },
  { title: t.tutorial.step3, detail: t.tutorial.step3detail, icon: 'megaphone' },
  { title: t.tutorial.step4, detail: t.tutorial.step4detail, icon: 'trophy' },
];

/** الشاشة 25: شرح بأربع خطوات، ثم تجربة جولة لا تمسّ المباراة المحفوظة. */
export function HowTo({ onStartDemo }: { onStartDemo: () => void }) {
  const navigate = useNavigate();
  return <div className="screen howto">
    <header className="app-head">
      <WordmarkLink />
      <span aria-hidden="true" />
      <nav className="head-nav" aria-label="تنقّل أجيبها"><Link to="/">{t.finale.home}</Link></nav>
    </header>

    <main className="stage" id="main">
      <div className="center">
        <h1 className="title brush center">{t.tutorial.heading}</h1>
      </div>

      <ol className="tutorialGrid">
        {steps.map((step, index) => <li className="tutorialStep" key={step.title}>
          <span className="tutorialIcon" aria-hidden="true"><Icon name={step.icon} /></span>
          <div className="body">
            <span className="goldtext" aria-hidden="true">{arabicNumber(index + 1)}</span>
            <h2><span className="sr-only">الخطوة {arabicNumber(index + 1)}: </span>{step.title}</h2>
            <p>{step.detail}</p>
          </div>
        </li>)}
      </ol>

      <div className="center">
        <p className="oneScreen">{t.tutorial.oneScreen}</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => { onStartDemo(); navigate('/match'); }}>
            {t.tutorial.try}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
          </button>
          <Link className="btn outline" to="/setup">{t.tutorial.start}</Link>
        </div>
        <p className="footerNote">{t.tutorial.demoNote}</p>
      </div>
    </main>

    {/* قصاصتان زخرفيتان من الكولاج المقفل نفسه في الزاويتين السفليتين كما في how-to-play.jpeg. */}
    <div className="howto-fragment left" aria-hidden="true"><HeroCollage labels={false} /></div>
    <div className="howto-fragment right" aria-hidden="true"><HeroCollage labels={false} /></div>
  </div>;
}
