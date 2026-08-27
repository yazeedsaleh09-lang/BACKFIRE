import { Link } from 'react-router-dom';

export function HowTo() {
  return <main className="page-shell how-page">
    <header className="page-header"><Link className="brand" to="/">أجيبها</Link><Link className="button secondary" to="/setup">ابدأ اللعبة</Link></header>
    <section className="how-intro"><p>تتعلمونها بأقل من دقيقة</p><h1>راهن أولًا، وبعدها شوف التلميحات</h1></section>
    <ol className="steps-list">
      <li><span>١</span><div><h2>الفئة تظهر وحدها</h2><p>شوفوا الفئة ومن يفتح المزاد. الهدف وكل التلميحات تظل مخفية.</p></div></li>
      <li><span>٢</span><div><h2>زايدوا من خمسة إلى واحد</h2><p>كل فريق ينزل للعدد الأقل أو يمرر. تلميح واحد يساوي ٥ نقاط، وخمسة تساوي نقطة.</p></div></li>
      <li><span>٣</span><div><h2>اكشفوا واحدًا كل مرة</h2><p>بعد تثبيت الرهان يظهر التلميح الأول، ثم قفل قراءة ثانيتين. جاوبوا أو اطلبوا التالي ضمن رهانكم.</p></div></li>
      <li className="cut-step"><span>٤</span><div><h2>أجيبها! إذا كنت واثق</h2><p>الخصم يوقف الوقت بعد انتهاء القفل. الصحيح يكسب قيمة الجولة ناقص نقطة؛ والخاطئ يخصم نقطة ويعيد الفريق الأساسي للوقت نفسه.</p></div></li>
      <li><span>٥</span><div><h2>الفرصة للفريق الآخر</h2><p>إذا أخفق الفريق الأساسي، يحاول الفريق الآخر مرة واحدة خلال ١٠ ثوانٍ بالتلميحات الظاهرة نفسها.</p></div></li>
    </ol>
    <div className="how-example"><div className="example-number">٢</div><div><b>أجيبها من تلميحين</b><p>قيمة الجولة المثبتة: ٤ نقاط</p></div></div>
  </main>;
}
