import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const origin = process.argv[2] ?? 'http://127.0.0.1:4173';
const output = 'artifacts/font-audit';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const responses = new Map();

page.on('response', (response) => {
  if (response.url().includes('/fonts/')) responses.set(response.url().split('/').at(-1), response.status());
});

await mkdir(output, { recursive: true });
await page.goto(origin, { waitUntil: 'load' });
await page.setContent(`<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:'Ajeebha Ghroob';src:url('${origin}/fonts/itfGhroob-Light.otf') format('opentype');font-weight:300;font-display:block}
@font-face{font-family:'Ajeebha Ghroob';src:url('${origin}/fonts/itfGhroob-Regular.otf') format('opentype');font-weight:400;font-display:block}
@font-face{font-family:'Ajeebha Ghroob';src:url('${origin}/fonts/itfGhroob-Medium.otf') format('opentype');font-weight:500;font-display:block}
@font-face{font-family:'Ajeebha Ghroob';src:url('${origin}/fonts/itfGhroob-Bold.otf') format('opentype');font-weight:700;font-display:block}
*{box-sizing:border-box} body{margin:0;padding:54px 72px;background:#f7f0df;color:#10163a;font-family:'Ajeebha Ghroob',sans-serif}
header{display:flex;align-items:end;justify-content:space-between;border-block-end:4px solid #10163a;padding-block-end:22px;margin-block-end:26px}
h1{margin:0;font-size:66px;line-height:.9} header p{margin:0;color:#087548;font-size:24px;font-weight:700}
main{display:grid;gap:14px}.row{min-height:156px;padding:24px 32px;display:grid;grid-template-columns:170px 1fr auto;align-items:center;gap:28px;background:#fffaf0;border-inline-start:12px solid #1268f3;box-shadow:0 12px 28px rgb(16 22 58 / 13%)}
.row:nth-child(2){border-color:#087548}.row:nth-child(3){border-color:#f6a623}.row:nth-child(4){border-color:#10163a}.meta{font-size:20px;color:#596279}.sample{font-size:46px;line-height:1.2;white-space:nowrap}.nums{direction:ltr;unicode-bidi:isolate;font-size:34px;color:#1268f3}.light{font-weight:300}.regular{font-weight:400}.medium{font-weight:500}.bold{font-weight:700}
</style></head><body><header><div><p>عينة الخط المحلي</p><h1>أجيبها · Ghroob</h1></div><p>العربية والأرقام من مسافة التلفزيون</p></header><main>
<section class="row light"><span class="meta">Light · 300</span><span class="sample">كل تلميح يرفع الرهان.</span><span class="nums">١٢٣٤٥٦٧٨٩٠</span></section>
<section class="row regular"><span class="meta">Regular · 400</span><span class="sample">الإجابة الصحيحة تظهر بعد حسم الجولة.</span><span class="nums">٥ + ٣ = ٨</span></section>
<section class="row medium"><span class="meta">Medium · 500</span><span class="sample">كم تلميح يكفيكم عشان تجيبونها؟</span><span class="nums">٢٥ ثانية</span></section>
<section class="row bold"><span class="meta">Bold · 700</span><span class="sample">أجيبها! الجولة التالية</span><span class="nums">+٣ · −١</span></section>
</main></body></html>`);

await Promise.all([300, 400, 500, 700].map((weight) => page.evaluate((value) => globalThis.document.fonts.load(`${value} 48px "Ajeebha Ghroob"`), weight)));
await page.screenshot({ path: `${output}/arabic-font-specimen.png`, fullPage: true });

const proof = await page.evaluate(() => ({
  fontStatus: globalThis.document.fonts.status,
  checks: Object.fromEntries([300, 400, 500, 700].map((weight) => [weight, globalThis.document.fonts.check(`${weight} 48px "Ajeebha Ghroob"`)])),
  computedFamily: globalThis.getComputedStyle(globalThis.document.body).fontFamily,
  computedRows: [...globalThis.document.querySelectorAll('.row')].map((row) => ({ family: globalThis.getComputedStyle(row).fontFamily, weight: globalThis.getComputedStyle(row).fontWeight })),
}));

await writeFile(`${output}/font-load-proof.json`, `${JSON.stringify({ ...proof, responses: Object.fromEntries(responses) }, null, 2)}\n`);
await browser.close();
process.stdout.write(`${JSON.stringify({ ...proof, responses: Object.fromEntries(responses) }, null, 2)}\n`);
