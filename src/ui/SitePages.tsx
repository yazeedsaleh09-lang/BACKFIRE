import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { categoryById } from '../content';
import { t } from '../copy';
import { AjeebhaWordmark, CategoryCover, Icon } from './Brand';
import { categoryDisplayOrder } from './setupModel';
import './setup.css';

function SitePage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <main className="page-shell info-page" id="main">
    <header className="page-header"><Link to="/" aria-label="أجيبها، الرئيسية"><AjeebhaWordmark small /></Link><Link className="btn" to="/setup">ابدأوا مباراة</Link></header>
    <section className="info-hero"><h1>{title}</h1><p>{intro}</p></section>
    <div className="info-body">{children}</div>
    <footer className="site-footer"><SiteLinks /></footer>
  </main>;
}

export function SiteLinks() {
  return <nav aria-label="روابط أجيبها"><Link to="/how-to-play">كيف تلعب؟</Link><Link to="/faq">الأسئلة الشائعة</Link><Link to="/about">عن أجيبها</Link><Link to="/support">الدعم</Link><Link to="/privacy">الخصوصية</Link><Link to="/terms">الشروط</Link><Link to="/media-policy">مصادر الوسائط</Link><Link to="/install">تثبيت اللعبة</Link></nav>;
}

export function FaqPage() {
  return <SitePage title="أسئلة تنقال قبل أول مزاد" intro="الإجابات المختصرة اللي يحتاجها المنظّم واللاعبون.">
    <section className="faq-list">
      <details open><summary>هل كل لاعب يحتاج جوال؟</summary><p>لا. فريقان حول لابتوب واحد، والأفضل توصيله بالتلفزيون.</p></details>
      <details><summary>من يقرر صحة الإجابة؟</summary><p>الفريقان يجاوبون بصوتهم، والمنظّم يحدد صحيح أو خطأ بعد تثبيت الإجابتين. المحرك يحسب النقاط.</p></details>
      <details><summary>هل تعمل بدون إنترنت؟</summary><p>بعد فتح اللعبة مرة واحدة، تبقى الواجهة والمواد المحضّرة للمباراة متاحة دون اتصال.</p></details>
      <details><summary>وش يصير إذا تعطلت صورة أو مقطع؟</summary><p>اضغطوا «استخدم تلميحًا احتياطيًا». قبل أول تلميح تتبدل البطاقة، وبعده يظهر بديل الموضع نفسه.</p></details>
      <details><summary>كيف ينحسم التعادل؟</summary><p>تبدأ جولة كاملة بهدف غير مستخدم، وتتكرر جولات كسر التعادل إلى أن يتقدم فريق.</p></details>
    </section>
  </SitePage>;
}

export function AboutPage() {
  return <SitePage title="لعبة مجلس مبنية حول قرار واحد" intro="كم تلميح تحتاج عشان تجيبها؟">
    <section><h2>أجيبها باختصار</h2><p>لعبة عربية لفريقين تجمع المزاد والتلميحات المتدرجة والإجابات المنطوقة في شاشة مشتركة. ما فيها حسابات أو متجر أو جوالات للاعبين.</p></section>
    <section><h2>صممت للمجلس</h2><p>النص كبير، الدور واضح، والمنظّم يملك أدوات الاستعادة من غير ما تتحول اللعبة إلى لوحة إدارة.</p></section>
  </SitePage>;
}

export function SupportPage() {
  return <SitePage title="إذا علقت الجولة، الحل قريب" intro="ابدأوا بالخيارات داخل المباراة؛ الحفظ المحلي يحمي النقاط والدور.">
    <section><h2>داخل المباراة</h2><p>افتحوا «خيارات» للتوقف المؤقت، التراجع، إعادة الجولة، تبديل بطاقة معطوبة، أو الإبلاغ عن سؤال.</p></section>
    <section><h2>بلاغ تقني</h2><p>اكتبوا نوع الجهاز والمتصفح والخطوة التي توقفت عندها، ولا ترسلوا أسماء اللاعبين أو أي بيانات شخصية.</p><a className="btn outline" href="https://github.com/yazeedsaleh09-lang/BACKFIRE/issues" target="_blank" rel="noreferrer">افتحوا بلاغ دعم</a></section>
  </SitePage>;
}

export function PrivacyPage() {
  return <SitePage title="اللعبة تحفظ المباراة، مو أصحابها" intro="أجيبها لا تحتاج حسابًا ولا تجمع أسماء اللاعبين على خادم.">
    <section><h2>ما يُحفظ على الجهاز</h2><p>إعداد المباراة، حالتها، سجل الأسئلة الحديثة، مستوى الصوت، والبلاغات التي يختار المنظّم تصديرها. يمكن مسحها من إعدادات المتصفح.</p></section>
    <section><h2>التحليلات</h2><p>لا توجد تحليلات أو إعلانات أو أدوات تتبع في الإصدار الحالي.</p></section>
    <section><h2>البلاغات</h2><p>بلاغ السؤال يبقى محليًا إلى أن يصدّره المنظّم، ولا يتضمن أسماء الفرق أو اللاعبين.</p></section>
  </SitePage>;
}

export function TermsPage() {
  return <SitePage title="شروط استخدام واضحة" intro="العبوا بعدل، واحترموا المحتوى وقرار المنظّم.">
    <section><h2>الاستخدام</h2><p>أجيبها مقدمة للترفيه كما هي. لا تعيدوا نشر ملفات الوسائط أو بيعها منفصلة عن اللعبة.</p></section>
    <section><h2>المحتوى</h2><p>الأسئلة تراجع بمصادر موثقة، لكن يمكن أن يظهر خطأ. استخدموا «بلّغ عن السؤال» بدل تعطيل الجولة.</p></section>
    <section><h2>العلامات الخارجية</h2><p>الأسماء والشعارات والصور تعود لأصحابها، ويقتصر استخدامها على التلميح والتعريف ضمن اللعبة.</p></section>
  </SitePage>;
}

export function MediaPolicyPage() {
  return <SitePage title="كل وسيط له مصدر ومسار مراجعة" intro="لا نعتمد على نتائج البحث كإذن، ولا نربط ملفات خارجية مباشرة.">
    <section><h2>المصدر</h2><p>نسجل الرابط الأصلي والناشر وحالة الترخيص والتحويل والاستخدام داخل اللعبة لكل أصل شحن.</p></section>
    <section><h2>النسخة المحلية</h2><p>الصور والصوت والفيديو تحفظ محليًا بأسماء لا تكشف الإجابة، مع بديل نصي في موضع التلميح نفسه.</p></section>
    <section><h2>بوابة الإطلاق</h2><p>أي أصل بحالة ترخيص غير معروفة يمنع الموافقة التجارية حتى يستبدل أو يثبت الإذن.</p></section>
  </SitePage>;
}

export function InstallPage() {
  return <SitePage title="ثبتوها قبل ما يجتمع الفريقان" intro="التثبيت يجعل فتح اللعبة أسرع ويحافظ على الواجهة والمواد المحضّرة للمباراة.">
    <ol className="install-steps"><li><b>١</b><span>افتحوا أجيبها في المتصفح.</span></li><li><b>٢</b><span>اختاروا «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</span></li><li><b>٣</b><span>افتحوها مرة قبل الجلسة لتجهيز النسخة دون اتصال.</span></li></ol>
  </SitePage>;
}

export function OfflinePage() {
  return <SitePage title="الاتصال واقف، المباراة ما وقفت" intro="إذا فُتحت اللعبة من قبل، ارجعوا للمباراة المحفوظة وكملوا بالمواد المتاحة."><Link className="btn" to="/match">ارجعوا للمباراة</Link></SitePage>;
}

export function MaintenancePage() {
  return <SitePage title="نرتب الطاولة" intro="الخدمة تحت صيانة قصيرة. المباراة المحفوظة على جهازكم ما تنحذف."><Link className="btn outline" to="/">جرّبوا الرئيسية</Link></SitePage>;
}

export function RecoveryPage() {
  return <SitePage title="المباراة محفوظة على هذا الجهاز" intro="ارجعوا للمباراة، راجعوا حالة الاستعادة، ثم كملوا من الحد الآمن الذي يظهر لكم."><Link className="btn" to="/match">افتحوا الاستعادة</Link></SitePage>;
}

export function CategoriesPage() {
  return <SitePage title={t.home.categories} intro="تسع فئات، وكل هدف فيها خمسة تلميحات تتدرّج من الأصعب إلى الأسهل.">
    <div className="categories">
      {categoryDisplayOrder.flatMap((id) => categoryById.get(id) ?? []).map((category) => <div className="category" key={category.id}>
        <span className="categoryArt"><CategoryCover id={category.id} decorative /></span>
        <span className="categoryLabel">
          <span className="marker" aria-hidden="true"><Icon name="check" /></span>
          {category.name}
        </span>
      </div>)}
    </div>
  </SitePage>;
}

export function NotFoundPage() {
  return <SitePage title="هالطريق مو من اللعبة" intro="الصفحة غير موجودة، لكن البداية قريبة."><Link className="btn" to="/">ارجعوا للرئيسية</Link></SitePage>;
}
