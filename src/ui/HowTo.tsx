import { Link } from 'react-router-dom';

export function HowTo() {
  return <main className="page-shell how-page">
    <header className="page-header"><Link className="brand" to="/">أجيبها</Link><Link className="button secondary" to="/setup">ابدأ اللعبة</Link></header>
    <section className="how-intro"><p>تتعلمونها بأقل من دقيقة</p><h1>راهن أولًا، وبعدها شوف التلميحات</h1></section>
    <ol className="steps-list">
      <li><span>١</span><div><h2>اختاروا الفئة</h2><p>تظهر الفئة ومالكها ومن يفتح المزاد. الهدف والتلميحات تظل مخفية.</p></div></li>
      <li><span>٢</span><div><h2>زايدوا</h2><p>انزلوا من خمسة تلميحات إلى واحد. الأقل أصعب وقيمته أعلى.</p></div></li>
      <li><span>٣</span><div><h2>اكشفوا التلميحات</h2><p>بعد تثبيت الرهان يظهر تلميح واحد، ثم ٣٠ ثانية للفريق المسيطر. طلب التالي يفتح نافذة أجيبها! للخصم.</p></div></li>
      <li className="cut-step"><span>٤</span><div><h2>جاوبوا</h2><p>الفريق الأول يجاوب بصوته، ثم الفريق الثاني. بعد تثبيت الجوابين يكشف المنظّم الإجابة ويحكم.</p></div></li>
    </ol>
    <section className="scoring-examples" aria-label="أمثلة النقاط">
      <article><span>مثال الجولة العادية</span><h2>قيمة الرهان ٤</h2><div><b>فائز المزاد صحيح <strong>+٤</strong></b><i /><b>الخصم خطأ <strong>٠</strong></b></div></article>
      <article className="ajeebha-example"><span>مثال أجيبها!</span><h2>قيمة الرهان ٤</h2><div><b>المتحدي خطأ <strong>−١</strong></b><i /><b>الفريق النشط صحيح <strong>+٤</strong></b></div></article>
    </section>
  </main>;
}
