import { Link } from 'react-router-dom';

export function HowTo() {
  return <main className="page-shell how-page">
    <header className="page-header"><Link className="brand" to="/">أجيبها</Link><Link className="button secondary" to="/setup">ابدأ اللعبة</Link></header>
    <section className="how-intro"><p>تتعلمونها بأقل من دقيقة</p><h1>الدليل أولًا، بعدها يبدأ التحدي</h1></section>
    <ol className="steps-list">
      <li><span>١</span><div><h2>أصعب دليل يطلع أول</h2><p>شوفوه زين وقدّروا: تحتاجون خمسة أدلة؟ أو تجيبونها من دليل واحد؟</p></div></li>
      <li><span>٢</span><div><h2>زايدوا على عدد الأدلة</h2><p>اللي ينزل للعدد الأقل يثبت التحدي عليه. ممنوع تقولون الإجابة وقت المزاد.</p></div></li>
      <li><span>٣</span><div><h2>جاوبوا قبل يخلص الوقت</h2><p>تنكشف الأدلة اللي كسبتوها، وبعدها ٢٥ ثانية وإجابة نهائية واحدة.</p></div></li>
      <li className="cut-step"><span>٤</span><div><h2>اقطع… إذا كنت واثق</h2><p>بعد ١٢ ثانية يفتح القطع. لو جبتها تخطف الجولة؛ لو غلطت تخسر نقطتين وما تسرقها بعدها.</p></div></li>
      <li><span>٥</span><div><h2>فرصة خطف أخيرة</h2><p>إذا الفريق الأساسي خبّص، الخصم ياخذ دليل زيادة وعنده ١٠ ثواني.</p></div></li>
    </ol>
    <div className="how-example"><div className="example-number">٣</div><div><b>أجيبها من ٣</b><p>قيمة الجولة: ٣ نقاط</p></div></div>
  </main>;
}

