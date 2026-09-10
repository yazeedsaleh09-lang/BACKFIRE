/** الصياغة المعتمدة من حزمة التصميم (saudi-copy.json). هذا الملف هو مرجع النص أمام اللاعب. */
export const t = Object.freeze({
  home: {
    title: 'كم تلميح تحتاجون؟',
    description: 'فريقين يتحدّون بعض بالمعلومات. راهنوا على تلميحات أقل، وجيبوا الإجابة قبل ما تنقلب الجولة.',
    start: 'ابدأوا اللعب',
    how: 'كيف نلعب؟',
    categories: 'الفئات',
    resume: 'كمّلوا المباراة',
    storiesTitle: 'كل واحد عنده سالفة',
    storiesLead: 'اختاروا فئتكم وابدأوا التحدي، من الكورة إلى الثقافة إلى الأكل، وكلها سوالف تستاهل.',
    allCategories: 'شوفوا كل الفئات',
    simpleTitle: 'السالفة بسيطة',
    simpleLead: 'أربع خطوات وتكونون جاهزين للتحدي.',
    valueTitle: 'كل تلميح له حساب',
    valueLead: 'تلميحات أقل، نقاط أكثر',
    valueNote: 'الفريق الثاني يقدر يخطف الجولة بفرصة أجيبها!',
    faqTitle: 'قبل نبدأ',
    faqLead: 'أجوبة سريعة على أكثر الأسئلة شيوعًا.',
    ctaTitle: 'جاهزين للتحدّي؟',
    ctaAction: 'نجهّز للمباراة',
  },
  setup: {
    team1: 'الفريق الأول',
    team2: 'الفريق الثاني',
    teamPrompt: 'وش اسم فريقكم؟',
    rounds: 'عدد الجولات',
    roundsUnit: '{count} جولات',
    roundsOption: 'مباراة {count} جولات',
    emptyName: 'اكتبوا اسم الفريق عشان نكمل',
    sameName: 'اختاروا اسمًا مختلفًا للفريق الثاني',
    next: 'متابعة',
    back: 'رجوع',
    chooseCategories: 'اختاروا فئاتكم',
    selectionCount: 'الفئات المختارة: {count}',
    selectionRemaining: 'باقي {count} قبل ما نكمل',
    chooseAbilities: 'اختاروا قدراتكم',
    currentTeam: 'اختيارات {team}',
    ready: 'جاهزين؟',
    startMatch: 'ابدأوا المباراة',
    edit: 'تعديل',
    versus: 'ضد',
  },
  round: {
    category: 'الفئة',
    number: 'الجولة {round} من {total}',
    intro: 'هالجولة عن {category}',
    openAuction: 'افتحوا المزاد',
    turn: 'الدور لـ {team}',
    bidQuestion: 'بكم تجيبونها؟',
    auctionTitle: 'تلميحات أقل، تحدّي أكبر.',
    currentBid: 'الرهان الحالي',
    lowerIt: 'دوركم تنزلونها',
    waitingBid: 'ينتظرون رهانكم',
    whoOpens: 'من يبدأ التحدي؟',
    hintsWord: 'تلميحات',
    bidWorth: '{points} لو جبتوها',
    bidWith: 'نراهن بـ {hints}',
    bidOption: 'نراهن بـ {hints} تلميحات',
    turnMark: 'الدور',
    lockOpening: 'نثبت الرهان',
    thinkingTime: 'وقت التفكير',
    bid: '{hints} تلميحات',
    withdraw: 'ننسحب، المزاد لكم',
    noLowerBid: 'ما فيه أقل من تلميح واحد',
    lockBid: 'ثبّتوا الرهان',
    locked: 'تم الرهان',
    roundFor: 'الجولة لـ {team}',
    value: 'قيمة الجولة',
    points: '{value} نقاط',
    nextRound: 'الجولة الجاية',
  },
  clue: {
    progress: 'التلميح {current} من {purchased}',
    last: 'التلميح الأخير',
    lastDetail: 'آخر تلميح من رهانكم',
    next: 'التلميح التالي',
    first: 'نبدأ التلميح',
    answer: 'نجيبها',
    loading: 'نجهّز الوسيط…',
    slow: 'الوسيط يتأخر',
    mediaDone: 'اكتمل تشغيل الوسائط',
    backup: 'استخدم تلميحًا احتياطيًا',
    play: 'شغّل المقطع',
    pause: 'وقّف المقطع',
    thinking: 'وقت التفكير',
    revealed: 'مكشوف',
    current: 'الحالي',
    upcoming: 'التالي',
    purchased: 'ضمن الرهان',
    locked: 'مقفل',
    roundValue: 'قيمة الجولة {points}',
    seconds: '{seconds} ثانية',
  },
  abilities: {
    boost: 'نزيدها +٢',
    priority: 'الأولوية لنا',
    hint: 'تلميح زيادة',
    time: 'وقت زيادة',
    used: 'استخدمتوها',
    unavailable: 'مو متاحة الحين',
    available: 'متاحة',
    use: 'استخدموا القدرة',
    boostDetail: 'إذا جبتوها تزيد نقطتين، وإذا غلطتوا تنقص نقطة.',
    priorityDetail: 'التلميح الجاي بدون فرصة أجيبها للفريق الثاني.',
    hintDetail: 'تلميح إضافي مقابل نقطة، وقيمة الجولة ما تنزل عن نقطة.',
    timeDetail: 'زيدوا ١٥ ثانية على وقت التفكير.',
    noHint: 'ما بقى تلميح زيادة',
    title: 'قدرات {team}',
    open: 'قدرات',
    useShort: 'استخدم',
    onceEach: 'كل قدرة مرة في المباراة.',
    lockSelection: 'ثبّتوا الاختيار',
  },
  challenge: {
    title: '{team}، تجيبونها؟',
    prompt: 'فرصة تخطفون الجولة.',
    accept: 'أجيبها',
    pass: 'كمّلوا',
    stakes: 'إذا جبتوها +{value}، وإذا غلطتوا −١',
    held: 'أجيبها تفتح قبل أي تلميح جديد',
    correct: 'صح:',
    wrong: 'غلط: ناقص نقطة',
    seconds: 'ثوانٍ',
  },
  spoken: {
    title: 'قولوا إجابتكم',
    team: 'الإجابة عند {team}',
    commit: 'تمّت الإجابة',
    waiting: 'ننتظر إجابة الفريق الثاني',
    locked: 'ثبّتوا إجابتهم',
    next: 'التالي: {team}',
    inProgress: 'الإجابة جارية',
    prompt: 'قولوا إجابتكم بصوتكم يا {team}.',
  },
  judgment: {
    title: 'قرار المنظّم',
    question: 'مين جاوب صح أول؟',
    answer: 'الإجابة الصحيحة',
    accepted: 'الصيغ المقبولة',
    noAccepted: 'ما فيه صيغ إضافية مسجلة لهذا الجواب.',
    timedOutHint: 'انتهى الوقت بدون إجابة',
    nobody: 'محد',
    rule: 'اختاروا الفريق اللي قال الإجابة الصحيحة أول. وإذا ما جاوب أي فريق صح اختاروا محد.',
    duplicateCorrectAnswer: 'إذا كرر الفريق الثاني نفس الإجابة الصحيحة، تنحسب للأول اللي قالها وتُلغى إجابة الثاني.',
    status: 'الحكم',
    timedOut: 'خلص وقت {team}، ما قدروا يجاوبون.',
  },
  result: {
    correct: 'جبتوها!',
    steal: 'خطفتوها!',
    none: 'ما جت هالمرة',
    wrong: 'ما ضبطت هالمرة',
    gained: 'زادت {points}',
    lost: 'نقصت {points}',
    correctLine: 'جاوبتوا صح في وقتكم.',
    stealLine: 'جاوبتوا صح وخطفتوا الجولة.',
    penaltyOnly: 'محاولة أجيبها كانت غلط، وانخصمت نقطة.',
    noneLine: 'ولا فريق جاوب صح.',
    unchanged: 'مجموع الفريقين ما تغيّر في هذه الجولة.',
    answer: 'الإجابة',
    delta: 'فرق الجولة',
    total: 'المجموع',
    continue: 'الجولة الجاية',
    undo: 'تراجع عن الحكم',
    roundOver: 'انتهت الجولة',
    lastRound: 'شوفوا النتيجة',
    nobodyAnswered: 'الفريقين ما جاوبوا صح.',
    penaltyLine: '{team} خسروا نقطة.',
  },
  finale: {
    winner: 'المباراة لكم!',
    replay: 'نلعب مرة ثانية',
    home: 'الرئيسية',
    tie: 'تعادل!',
    tiebreak: 'نحتاج جولة فاصلة.',
    startTiebreak: 'ابدأوا الحسم',
    matchOver: 'نهاية المباراة',
    tiebreakRound: 'جولة الحسم',
    goodMatch: 'مباراة حلوة من الفريقين.',
    afterRounds: 'بعد {rounds} جولات من التحدي.',
  },
  host: {
    options: 'خيارات المنظم',
    pause: 'نوقف شوي؟',
    resume: 'كمّلوا',
    muteEffects: 'كتم تأثيرات اللعبة',
    questionSound: 'صوت السؤال',
    reducedMotion: 'خفّف الحركة',
    close: 'إغلاق',
    report: 'بلّغ عن السؤال',
    undoPrompt: 'نرجع للحكم؟',
    undoDetail: 'بنلغي آخر نتيجة ونرجع نراجع الإجابات.',
    confirmUndo: 'نرجع للحكم',
    cancel: 'إلغاء',
    sound: 'الصوت',
    motion: 'الحركة',
    fullscreen: 'ملء الشاشة',
    pauseMatch: 'إيقاف المباراة',
    questionProblem: 'مشكلة في السؤال؟',
    mediaProblem: 'الوسيط ما اشتغل؟',
    backToPlay: 'رجوع للعب',
    endMatch: 'إنهاء المباراة',
    on: 'شغال',
    off: 'مكتوم',
    light: 'خفيفة',
    full: 'كاملة',
    open: 'افتح',
    takeBreak: 'خذوا بريك',
    pauseTitle: 'خذوا راحتكم',
    pauseDetail: 'المباراة موقوفة، ونرجع من نفس المكان.',
    keepAsIs: 'خلّها مثل ما هي',
    undoLast: 'تراجع',
    redo: 'إعادة',
  },
  recovery: {
    title: 'نكمل مباراتكم؟',
    lead: 'لقينا مباراة محفوظة.',
    resume: 'نكمل من مكاننا',
    new: 'نبدأ من جديد',
    replaceTitle: 'نبدأ من جديد؟',
    replaceDetail: 'المباراة الجديدة تستبدل المباراة المحفوظة على هذا الجهاز.',
    replaceConfirm: 'إيه، نبدأ',
    replaceKeep: 'نحتفظ بمباراتنا',
    corrupt: 'ما قدرنا نفتح الحفظ',
    storageFull: 'ما قدرنا نحفظ المباراة على هالجهاز',
    unsaved: 'المباراة شغالة، بس آخر تغيير ما انحفظ',
  },
  errors: {
    image: 'الصورة ما فتحت',
    audio: 'المقطع الصوتي ما اشتغل',
    video: 'الفيديو ما اشتغل',
    retry: 'جرّبوا مرة ثانية',
    host: 'خيارات المنظم',
    offline: 'الاتصال انقطع',
    autoplay: 'اضغطوا تشغيل عشان يبدأ المقطع',
    noContent: 'ما بقى أسئلة كافية لهالاختيار',
    timeout: 'انتهى الوقت',
    mediaWait: 'بانتظار الوسيط',
    mediaDetail: 'جرّبوا مرة ثانية، أو افتحوا خيارات المنظم.',
    timeoutTitle: 'خلص الوقت',
    timeoutDetail: 'المنظّم بيثبت النتيجة.',
    reviewAnswers: 'نراجع الإجابات',
    blocked: 'هالخطوة مو متاحة الحين.',
  },
  tutorial: {
    title: 'كيف نلعب؟',
    heading: 'السالفة بسيطة',
    step1: 'جهّزوا فريقين',
    step1detail: 'اختاروا الفئات والقدرات.',
    step2: 'زايدوا على التلميحات',
    step2detail: 'تلميحات أقل، نقاط أكثر.',
    step3: 'جاوبوا بصوتكم',
    step3detail: 'الفريق الثاني له فرصة أجيبها!',
    step4: 'المنظّم يثبت النتيجة',
    step4detail: 'والجولة تكمل.',
    oneScreen: 'شاشة واحدة تجمعكم.',
    try: 'نجرّب جولة',
    start: 'نجهّز المباراة',
    demoBadge: 'جولة تجريبية',
    demoNote: 'الجولة التجريبية ما تأثر على مباراتكم المحفوظة.',
  },
} as const);

/** يعوّض {vars} داخل النص المعتمد كنص عادي، بلا HTML. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

export function arabicNumber(value: number): string {
  return String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}

/** جمع عربي صحيح: نقطة، نقطتان، نقاط. القالب المعتمد للأعداد ٣ فأكثر. */
export function pointsLabel(value: number): string {
  const count = Math.abs(value);
  if (count === 1) return 'نقطة';
  if (count === 2) return 'نقطتان';
  return `${arabicNumber(count)} نقاط`;
}

/** جمع عربي صحيح للثواني: ثانية، ثانيتان، ثوانٍ، ثم ثانية للأعداد الكبيرة. */
export function secondsLabel(value: number): string {
  if (value === 1) return 'ثانية واحدة';
  if (value === 2) return 'ثانيتان';
  if (value >= 3 && value <= 10) return `${arabicNumber(value)} ثوانٍ`;
  return `${arabicNumber(value)} ثانية`;
}

/** وحدة الثواني وحدها، للحلقة التي تفصل الرقم عن الكلمة. */
export function secondsUnit(value: number): string {
  if (value === 1) return 'ثانية';
  if (value === 2) return 'ثانيتان';
  if (value >= 3 && value <= 10) return 'ثوانٍ';
  return 'ثانية';
}

/** جمع عربي صحيح للتلميحات: تلميح، تلميحان، تلميحات. */
export function hintsLabel(value: number): string {
  if (value === 1) return 'تلميح واحد';
  if (value === 2) return 'تلميحان';
  return `${arabicNumber(value)} تلميحات`;
}

/** رقم موقّع للعرض مع عزل الاتجاه في الواجهة. */
export function signedArabic(value: number): string {
  if (value === 0) return arabicNumber(0);
  return `${value > 0 ? '+' : '−'}${arabicNumber(Math.abs(value))}`;
}

export const copy = {
  product: 'أجيبها',
  promise: t.home.title,
  support: t.home.description,
  offline: t.errors.offline,
} as const;
