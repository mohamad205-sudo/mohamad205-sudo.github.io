"use strict";
/* مختبر التسميع القرآني — نسخة ويب لـ VS Code (v3)
   Quran text: Tanzil Uthmani via AlQuran Cloud API (CC BY 3.0, verbatim).
   Audio: Mishary Alafasy via Islamic Network CDN. Hafs only.
   v3 additions:
   - Error-type classification per word: نسيان (forgotten) / تجاوز (skipped ahead) / تبديل (substituted),
     shown in the result list and spoken in the audio correction.
   - Imam live auto-correction (EXPERIMENTAL): corrects only clear errors confirmed by the
     following words, never on silence; ambient-noise words are ignored. Test outside prayer
     and have a sheikh review it before any real prayer use. */
const API = "https://api.alquran.cloud/v1";
const AUDIO = "https://cdn.islamic.network/quran/audio/128/ar.alafasy/";
const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const $ = id => document.getElementById(id);

/* ---------- i18n: full UI translation in 6 languages.
   The Quran text itself always stays Arabic (verbatim Uthmani, unchanged);
   only interface text and surah names follow the selected language. ---------- */
const STRINGS = {
ar: {
  title: "مختبر التسميع القرآني",
  subtitle: "راجع حفظك زي ما بتسمع على الشيخ — المصحف مختفي لحد ما تخلص",
  langLabel: "اللغة:", profileLabel: "مستوى التسامح:",
  profileNative: "ناطق بالعربية (تدقيق أعلى)", profileLearner: "متعلم غير عربي (تسامح أكبر)",
  setupTitle: "اختر السورة والنطاق", surahLabel: "السورة:", loadingSurahs: "جاري تحميل السور…",
  fromAyah: "من آية:", toAyah: "إلى آية:",
  startBtn: "🎙️ بدء التسميع", manualBtn: "تسميع يدوي (من غير ميكروفون)",
  imamBtn: "وضع الإمام (تصحيح تلقائي أثناء القراءة — تجريبي)",
  recitingTitle: "جاري التسميع… المصحف مختفي",
  recitingHint: "سمّع من حفظك. النص مش ظاهر عشان تقيم نفسك بصدق.",
  stopBtn: "⏹️ إيقاف وعرض النتيجة", stopBtnImam: "⏹️ إنهاء الوضع وعرض التقرير (اضغط مطولاً)",
  stopping: "جاري الإيقاف…",
  imamNote: "وضع الإمام (تجريبي): التصحيح بيتم تلقائياً أثناء القراءة للخطأ الواضح المؤكد بس، ومش بيتدخل أبداً في السكوت لأخذ النفس، وبيتجاهل الأصوات المحيطة. جرّبه بره الصلاة الأول، وخلي شيخ يراجعه قبل أي استخدام في صلاة حقيقية. للإنهاء اضغط مطولاً على زر الإيقاف.",
  manualTitle: "تسميع يدوي",
  manualHint: "اسمع التلاوة الصحيحة، سمّع لنفسك، وبعدين اظهر النص وعلّم على الكلمات: دوس على الكلمة للتنقل بين صحيحة ← مشكوك فيها ← منسية.",
  manualReveal: "إظهار النص للتعليم", manualDone: "حفظ النتيجة",
  resultTitle: "النتيجة",
  errTypesNote: "أنواع الأخطاء: <b>نسيان</b> = كلمة أو كلمتين اتنسوا، <b>تجاوز</b> = تخطيت جزء أطول وكملت، <b>تبديل</b> = قلت كلمة مكان كلمة. الأصفر = مشكوك في سماعها (ممكن تكون صحيحة والميكروفون مسمعش كويس).",
  tashkeelNote: "تنبيه مهم: النص المعروض هو نص المصحف العثماني كما هو بالتشكيل من غير أي تغيير. الأداة دي بتتحقق من الكلمات بس (نسيان/تجاوز/تبديل)، ومش بتقدر تتحقق من التشكيل والتجويد — مراجعة التشكيل والنطق الدقيق تكون مع شيخ مقرئ.",
  playAudio: "🔊 سماع التلاوة الصحيحة", speakFeedbackBtn: "🗣️ تصحيح صوتي (صوت ذكاء اصطناعي)", againBtn: "تسميع جديد",
  heardTitle: "الكلمات زي ما قلتها",
  heardHint: "دي الكلمات اللي سمعها التعرف على الصوت منك، منفصلة عن المصحف اللي فوق، عشان تعرف قلت إيه بالظبط. (التعرف على الصوت بيرجع الكلمات من غير تشكيل.)",
  historyTitle: "سجل الجلسات والتقدم",
  footer1: "وسيلة مراجعة ومذاكرة فقط، لا تغني عن شيخ مقرئ ولا تصلح للإجازة. التعرف على الصوت ممكن يغلط.",
  footer2: "نص القرآن العثماني: Tanzil Project (tanzil.net) عبر AlQuran Cloud — CC BY 3.0، من غير أي تغيير في النص. التلاوة: مشاري راشد العفاسي عبر Islamic Network CDN. رواية حفص فقط في هذه النسخة.",
  footer3: "هذه النسخة بلا إعلانات وبلا دفع. خطة الربح المستقبلية لنسخة المتاجر: مجانية للمستخدم، من إعلانات مفلترة حلال فقط (محظورة أثناء التسميع والصلاة) أو تبرعات اختيارية أو رعاية مؤسسات أو لوحات معلمين للمدارس.",
  heardSoFar: "سمعت حتى الآن: {n} كلمة", correctionsSoFar: "تصحيحات أثناء القراءة: {n}", lastCorrection: "آخر تصحيح: {text}",
  srWarnStart: "متصفحك لا يدعم التعرف على الصوت. جرّب Chrome أو Edge، أو استخدم التسميع اليدوي.",
  srWarnInit: "تنبيه: متصفحك لا يدعم التعرف على الصوت (جرّب Chrome أو Edge). التسميع اليدوي متاح.",
  scoreText: "نتيجتك: {n}٪", heardEmpty: "(لم يُسمع نص — جرّب تقرب من الميكروفون)",
  errorsTitle: "أخطاؤك ونوع كل خطأ",
  noErrors: "لا توجد أخطاء واضحة. الكلمات الصفراء (إن وجدت) مشكوك في سماعها فقط.",
  errForgot: "نسيان", errSkipped: "تجاوز", errSubstituted: "تبديل",
  subItem: "قلت «{heard}» مكان «{word}» — آية {ayah}", errItem: "«{word}» — آية {ayah}",
  correctionsTitle: "تصحيحات تمت أثناء القراءة",
  ayah: "آية", meccan: "مكية", medinan: "مدنية",
  noSessions: "لا جلسات بعد", progressLine: "{name}: {n} جلسة، الأفضل {best}٪",
  manualSaved: "اتحفظت نتيجتك: {n}٪", pct: "٪",
  fbPerfect: "قراءتك صحيحة، أحسنت. واصل المراجعة.", fbScore: "نتيجتك {n} بالمئة.",
  fbForgotPre: "نسيت كلمة", fbSkippedPre: "تجاوزت كلمة", fbSubPre: "بدّلت كلمة", fbSubMid: "فقلت",
  fbAyah: "في الآية {ayah}", fbMore: "وهناك {n} أخطاء أخرى في القائمة.",
  fbListen: "اسمع التلاوة الصحيحة وكرر.", fbDoubtful: "وفيه {n} كلمات مشكوك في سماعها، راجعها مع شيخ.",
  tashkeelTitle: "فحص التشكيل (نص مكتوب)", tashkeelHint: "اكتب الآيات المختارة بالتشكيل زي ما حافظها (من غير البسملة)، وهنقارنها حرف حرف بالمصحف ونعلّم على أي حركة غلط. ده فحص للنص المكتوب بس، مش للنطق.",
  tashkeelPlaceholder: "اكتب الآيات هنا بالتشكيل…", tashkeelCheck: "افحص التشكيل", tashkeelScore: "نتيجة التشكيل: {n}٪",
  tashkeelPerfect: "التشكيل مضبوط بالكامل، أحسنت.", tashkeelWrongHaraka: "حركة غلط: كتبت «{typed}» والصح «{correct}»",
  tashkeelMissing: "حرف ناقص: «{unit}»", tashkeelExtra: "حروف زائدة: {units}", tashkeelEmpty: "اكتب النص الأول وبعدين افحص.",
  harTitle: "فحص الحركات من الصوت (تجريبي)", harHint: "بيستخدم نماذج قرآنية متخصصة بتطلع النص بالتشكيل، وبيقارنها بالمصحف. النتائج للمراجعة بس — النموذج ممكن يغلط، ولازم مراجعة شيخ. الصوت بيتبعت لـ Hugging Face عشان يتحول لنص.",
  harTokenLabel: "مفتاح Hugging Face (مجاني):", harTokenPh: "hf_...",
  harTokenHint: "اعمل حساب مجاني على huggingface.co وبعدين من Settings ← Access Tokens اعمل مفتاح Read والصقه هنا. المفتاح بيتحفظ على جهازك بس.",
  harModelLabel: "النموذج:", harModelWhisper: "Whisper قرآني (صغير)", harModelFast: "FastConformer قرآني",
  harRecord: "🎙️ سجّل وافحص", harRecording: "⏹️ إيقاف وإرسال", harSending: "جاري إرسال الصوت للنموذج…",
  harHeardTitle: "النموذج سمعك كده:", harScore: "تطابق الحركات مع المصحف: {n}٪",
  harReviewTitle: "مواضع للمراجعة مع شيخ (مش أخطاء مؤكدة):", harPerfect: "الحركات مطابقة للمصحف حسب النموذج.",
  harNoToken: "حط مفتاح Hugging Face الأول.", harError: "حصلت مشكلة: {msg}", harLoading: "النموذج بيجهز، هنحاول تاني…"
},
en: {
  title: "Quran Recitation Tester",
  subtitle: "Review your memorization like reciting to a sheikh — the mushaf stays hidden until you finish",
  langLabel: "Language:", profileLabel: "Tolerance level:",
  profileNative: "Native Arabic speaker (stricter)", profileLearner: "Non-Arab learner (more tolerance)",
  setupTitle: "Choose surah and range", surahLabel: "Surah:", loadingSurahs: "Loading surahs…",
  fromAyah: "From ayah:", toAyah: "To ayah:",
  startBtn: "🎙️ Start recitation", manualBtn: "Manual recitation (no microphone)",
  imamBtn: "Imam mode (auto-correction while reciting — experimental)",
  recitingTitle: "Reciting… the mushaf is hidden",
  recitingHint: "Recite from memory. The text is hidden so you can judge yourself honestly.",
  stopBtn: "⏹️ Stop and show result", stopBtnImam: "⏹️ End mode and show report (long-press)",
  stopping: "Stopping…",
  imamNote: "Imam mode (experimental): correction happens automatically during recitation only for a clear, confirmed error. It never intervenes during a pause for breath, and it ignores surrounding sounds. Test it outside prayer first, and have a sheikh review it before any real prayer use. To end, long-press the stop button.",
  manualTitle: "Manual recitation",
  manualHint: "Listen to the correct recitation, recite to yourself, then reveal the text and mark the words: tap a word to cycle correct ← doubtful ← forgotten.",
  manualReveal: "Reveal text for marking", manualDone: "Save result",
  resultTitle: "Result",
  errTypesNote: "Error types: <b>Forgotten</b> = one or two words forgotten, <b>Skipped</b> = you jumped over a longer stretch and continued, <b>Substituted</b> = you said a different word in place of the correct one. Yellow = doubtful hearing (it may be correct and the microphone didn't hear well).",
  tashkeelNote: "Important: the displayed text is the Uthmani mushaf text exactly as it is, with full tashkeel, unchanged. This tool only checks words (forgotten/skipped/substituted); it cannot verify tashkeel or tajweed — review of tashkeel and precise pronunciation should be with a qualified sheikh.",
  playAudio: "🔊 Listen to the correct recitation", speakFeedbackBtn: "🗣️ Audio correction (AI voice)", againBtn: "New recitation",
  heardTitle: "The words as you said them",
  heardHint: "These are the words speech recognition heard from you, shown separately from the mushaf above so you can see exactly what you said. (Speech recognition returns words without tashkeel.)",
  historyTitle: "Session history and progress",
  footer1: "A review and study aid only; it does not replace a qualified sheikh and is not valid for ijazah. Speech recognition can make mistakes.",
  footer2: "Uthmani Quran text: Tanzil Project (tanzil.net) via AlQuran Cloud — CC BY 3.0, text unchanged. Recitation: Mishary Rashid Alafasy via Islamic Network CDN. Hafs narration only in this version.",
  footer3: "This version has no ads and no payment. Future monetization plan for the store version: free for users, from filtered halal ads only (never during recitation or prayer), optional donations, institutional sponsorship, or teacher dashboards for schools.",
  heardSoFar: "Heard so far: {n} words", correctionsSoFar: "Corrections during recitation: {n}", lastCorrection: "last correction: {text}",
  srWarnStart: "Your browser does not support speech recognition. Try Chrome or Edge, or use manual recitation.",
  srWarnInit: "Note: your browser does not support speech recognition (try Chrome or Edge). Manual recitation is available.",
  scoreText: "Your score: {n}%", heardEmpty: "(No speech heard — try moving closer to the microphone)",
  errorsTitle: "Your errors and their types",
  noErrors: "No clear errors. Yellow words (if any) are only doubtful hearings.",
  errForgot: "Forgotten", errSkipped: "Skipped", errSubstituted: "Substituted",
  subItem: "You said «{heard}» instead of «{word}» — ayah {ayah}", errItem: "«{word}» — ayah {ayah}",
  correctionsTitle: "Corrections made during recitation",
  ayah: "ayah", meccan: "Meccan", medinan: "Medinan",
  noSessions: "No sessions yet", progressLine: "{name}: {n} sessions, best {best}%",
  manualSaved: "Your result was saved: {n}%", pct: "%",
  fbPerfect: "Your recitation is correct, well done. Keep reviewing.", fbScore: "Your score is {n} percent.",
  fbForgotPre: "You forgot the word", fbSkippedPre: "You skipped the word", fbSubPre: "You substituted the word", fbSubMid: "and said",
  fbAyah: "in ayah {ayah}", fbMore: "And there are {n} more errors in the list.",
  fbListen: "Listen to the correct recitation and repeat.", fbDoubtful: "And there are {n} words with doubtful hearing; review them with a sheikh.",
  tashkeelTitle: "Tashkeel checker (typed text)", tashkeelHint: "Type the selected ayahs with tashkeel as you memorized them (without the basmala); we compare letter by letter with the mushaf and mark any wrong haraka. This checks written text only, not pronunciation.",
  tashkeelPlaceholder: "Type the ayahs here with tashkeel…", tashkeelCheck: "Check tashkeel", tashkeelScore: "Tashkeel score: {n}%",
  tashkeelPerfect: "Tashkeel is fully correct, well done.", tashkeelWrongHaraka: "Wrong haraka: you wrote «{typed}», correct is «{correct}»",
  tashkeelMissing: "Missing letter: «{unit}»", tashkeelExtra: "Extra letters: {units}", tashkeelEmpty: "Type the text first, then check.",
  harTitle: "Harakat check from voice (experimental)", harHint: "Uses specialized Quran models that output diacritized text and compares it with the mushaf. Results are for review only — the model can err, and a sheikh's review is still needed. Audio is sent to Hugging Face for transcription.",
  harTokenLabel: "Hugging Face token (free):", harTokenPh: "hf_...",
  harTokenHint: "Create a free account at huggingface.co, then in Settings ← Access Tokens create a Read token and paste it here. The token is stored only on your device.",
  harModelLabel: "Model:", harModelWhisper: "Quran Whisper (small)", harModelFast: "Quran FastConformer",
  harRecord: "🎙️ Record and check", harRecording: "⏹️ Stop and send", harSending: "Sending audio to the model…",
  harHeardTitle: "The model heard you as:", harScore: "Harakat match with the mushaf: {n}%",
  harReviewTitle: "Places to review with a sheikh (not certain errors):", harPerfect: "Harakat match the mushaf according to the model.",
  harNoToken: "Enter your Hugging Face token first.", harError: "Something went wrong: {msg}", harLoading: "The model is loading, retrying…"
},
ur: {
  title: "قرآن سنانے کی جانچ",
  subtitle: "اپنا حفظ ایسے دہرائیں جیسے شیخ کو سنا رہے ہوں — مصحف آخر تک چھپا رہتا ہے",
  langLabel: "زبان:", profileLabel: "رواداری کی سطح:",
  profileNative: "عربی بولنے والا (زیادہ سخت جانچ)", profileLearner: "غیر عرب سیکھنے والا (زیادہ رعایت)",
  setupTitle: "سورہ اور حد منتخب کریں", surahLabel: "سورہ:", loadingSurahs: "سورتیں لوڈ ہو رہی ہیں…",
  fromAyah: "آیت سے:", toAyah: "آیت تک:",
  startBtn: "🎙️ سنانا شروع کریں", manualBtn: "دستی سنانا (مائیکروفون کے بغیر)",
  imamBtn: "امام موڈ (تلاوت کے دوران خودکار اصلاح — تجرباتی)",
  recitingTitle: "سنا رہے ہیں… مصحف چھپا ہے",
  recitingHint: "حفظ سے سنائیں۔ متن چھپا ہے تاکہ آپ خود کو ایمانداری سے جانچ سکیں۔",
  stopBtn: "⏹️ روکیں اور نتیجہ دیکھیں", stopBtnImam: "⏹️ موڈ ختم کریں اور رپورٹ دیکھیں (دیر تک دبائیں)",
  stopping: "روکا جا رہا ہے…",
  imamNote: "امام موڈ (تجرباتی): اصلاح تلاوت کے دوران خودکار ہوتی ہے، صرف واضح اور تصدیق شدہ غلطی پر۔ یہ سانس لینے کے وقفے میں کبھی مداخلت نہیں کرتا اور آس پاس کی آوازوں کو نظر انداز کرتا ہے۔ پہلے نماز سے باہر آزمائیں اور کسی شیخ سے جائزہ کروائیں۔ ختم کرنے کے لیے روکنے والے بٹن کو دیر تک دبائیں۔",
  manualTitle: "دستی سنانا",
  manualHint: "درست تلاوت سنیں، خود کو سنائیں، پھر متن ظاہر کر کے الفاظ پر نشان لگائیں: لفظ پر دبائیں تو درست ← مشکوک ← بھولا ہوا بدلتا ہے۔",
  manualReveal: "نشان لگانے کے لیے متن دکھائیں", manualDone: "نتیجہ محفوظ کریں",
  resultTitle: "نتیجہ",
  errTypesNote: "غلطیوں کی اقسام: <b>بھولنا</b> = ایک یا دو الفاظ بھول گئے، <b>چھوڑنا</b> = لمبا حصہ چھوڑ کر آگے بڑھ گئے، <b>بدلنا</b> = درست لفظ کی جگہ دوسرا لفظ کہا۔ پیلا = سننے میں مشکوک (ممکن ہے درست ہو اور مائیک نے ٹھیک نہ سنا ہو)۔",
  tashkeelNote: "اہم نوٹ: دکھایا گیا متن عثمانی مصحف کا متن ہے، مکمل تشكيل کے ساتھ، بغیر کسی تبدیلی کے۔ یہ آلہ صرف الفاظ جانچتا ہے (بھولنا/چھوڑنا/بدلنا)؛ یہ تشكيل یا تجوید کی جانچ نہیں کر سکتا — تشكيل اور درست تلفظ کا جائزہ کسی مستند شیخ سے کروائیں۔",
  playAudio: "🔊 درست تلاوت سنیں", speakFeedbackBtn: "🗣️ صوتی اصلاح (مصنوعی ذہانت کی آواز)", againBtn: "نیا سنانا",
  heardTitle: "الفاظ جیسے آپ نے کہے",
  heardHint: "یہ وہ الفاظ ہیں جو آواز کی شناخت نے آپ سے سنے، اوپر والے مصحف سے الگ دکھائے گئے ہیں تاکہ آپ دیکھ سکیں کہ آپ نے اصل میں کیا کہا۔ (آواز کی شناخت الفاظ بغیر تشكيل کے واپس کرتی ہے۔)",
  historyTitle: "نشستوں کی تاریخ اور پیش رفت",
  footer1: "یہ صرف دہرانے اور مطالعے کا ذریعہ ہے؛ یہ مستند شیخ کا متبادل نہیں اور اجازے کے لیے درست نہیں۔ آواز کی شناخت غلطی کر سکتی ہے۔",
  footer2: "عثمانی قرآنی متن: Tanzil Project (tanzil.net) بذریعہ AlQuran Cloud — CC BY 3.0، متن بغیر تبدیلی کے۔ تلاوت: مشاری راشد العفاسی بذریعہ Islamic Network CDN۔ اس نسخے میں صرف حفص روایت ہے۔",
  footer3: "اس نسخے میں نہ اشتہارات ہیں نہ ادائیگی۔ اسٹور نسخے کا مستقبل کا منصوبہ: صارف کے لیے مفت، صرف فلٹر شدہ حلال اشتہارات سے (سنانے یا نماز کے دوران کبھی نہیں)، اختیاری عطیات، اداروں کی سرپرستی، یا اسکولوں کے لیے اساتذہ کے ڈیش بورڈ۔",
  heardSoFar: "اب تک سنے گئے: {n} الفاظ", correctionsSoFar: "تلاوت کے دوران اصلاحات: {n}", lastCorrection: "آخری اصلاح: {text}",
  srWarnStart: "آپ کا براؤزر آواز کی شناخت کی حمایت نہیں کرتا۔ Chrome یا Edge آزمائیں، یا دستی سنانا استعمال کریں۔",
  srWarnInit: "نوٹ: آپ کا براؤزر آواز کی شناخت کی حمایت نہیں کرتا (Chrome یا Edge آزمائیں)۔ دستی سنانا دستیاب ہے۔",
  scoreText: "آپ کا اسکور: {n}٪", heardEmpty: "(کوئی آواز نہیں سنی گئی — مائیکروفون کے قریب ہونے کی کوشش کریں)",
  errorsTitle: "آپ کی غلطیاں اور ان کی اقسام",
  noErrors: "کوئی واضح غلطی نہیں۔ پیلے الفاظ (اگر ہوں) صرف سننے میں مشکوک ہیں۔",
  errForgot: "بھولنا", errSkipped: "چھوڑنا", errSubstituted: "بدلنا",
  subItem: "آپ نے «{word}» کی جگہ «{heard}» کہا — آیت {ayah}", errItem: "«{word}» — آیت {ayah}",
  correctionsTitle: "تلاوت کے دوران کی گئی اصلاحات",
  ayah: "آیت", meccan: "مکی", medinan: "مدنی",
  noSessions: "ابھی کوئی نشست نہیں", progressLine: "{name}: {n} نشستیں، بہترین {best}٪",
  manualSaved: "آپ کا نتیجہ محفوظ ہو گیا: {n}٪", pct: "٪",
  fbPerfect: "آپ کی تلاوت درست ہے، شاباش۔ دہراتے رہیں۔", fbScore: "آپ کا اسکور {n} فیصد ہے۔",
  fbForgotPre: "آپ لفظ بھول گئے", fbSkippedPre: "آپ نے لفظ چھوڑ دیا", fbSubPre: "آپ نے لفظ بدل دیا", fbSubMid: "اور کہا",
  fbAyah: "آیت {ayah} میں", fbMore: "اور فہرست میں {n} مزید غلطیاں ہیں۔",
  fbListen: "درست تلاوت سنیں اور دہرائیں۔", fbDoubtful: "اور {n} الفاظ سننے میں مشکوک ہیں؛ کسی شیخ سے جائزہ کروائیں۔",
  tashkeelTitle: "تشکیل کی جانچ (لکھا ہوا متن)", tashkeelHint: "منتخب آیات کو تشکیل کے ساتھ لکھیں جیسے آپ نے یاد کی ہیں (بسم اللہ کے بغیر)؛ ہم حرف بہ حرف مصحف سے موازنہ کر کے ہر غلط حرکت نشان زد کریں گے۔ یہ صرف لکھے ہوئے متن کی جانچ ہے، تلفظ کی نہیں۔",
  tashkeelPlaceholder: "آیات یہاں تشکیل کے ساتھ لکھیں…", tashkeelCheck: "تشکیل جانچیں", tashkeelScore: "تشکیل کا اسکور: {n}٪",
  tashkeelPerfect: "تشکیل مکمل درست ہے، شاباش۔", tashkeelWrongHaraka: "غلط حرکت: آپ نے «{typed}» لکھا، درست «{correct}» ہے",
  tashkeelMissing: "غائب حرف: «{unit}»", tashkeelExtra: "زائد حروف: {units}", tashkeelEmpty: "پہلے متن لکھیں، پھر جانچیں۔",
  harTitle: "آواز سے حرکات کی جانچ (تجرباتی)", harHint: "یہ خصوصی قرآنی ماڈلز استعمال کرتا ہے جو اعراب کے ساتھ متن دیتے ہیں اور مصحف سے موازنہ کرتا ہے۔ نتائج صرف جائزے کے لیے ہیں — ماڈل غلطی کر سکتا ہے، شیخ کا جائزہ پھر بھی ضروری ہے۔ آواز تحریر کے لیے Hugging Face کو بھیجی جاتی ہے۔",
  harTokenLabel: "Hugging Face ٹوکن (مفت):", harTokenPh: "hf_...",
  harTokenHint: "huggingface.co پر مفت اکاؤنٹ بنائیں، پھر Settings ← Access Tokens میں Read ٹوکن بنا کر یہاں چسپاں کریں۔ ٹوکن صرف آپ کے آلے پر محفوظ ہوتا ہے۔",
  harModelLabel: "ماڈل:", harModelWhisper: "قرآنی Whisper (چھوٹا)", harModelFast: "قرآنی FastConformer",
  harRecord: "🎙️ ریکارڈ کریں اور جانچیں", harRecording: "⏹️ روکیں اور بھیجیں", harSending: "آواز ماڈل کو بھیجی جا رہی ہے…",
  harHeardTitle: "ماڈل نے آپ کو یوں سنا:", harScore: "مصحف سے حرکات کی مطابقت: {n}٪",
  harReviewTitle: "شیخ کے ساتھ جائزے کی جگہیں (یقینی غلطیاں نہیں):", harPerfect: "ماڈل کے مطابق حرکات مصحف سے مطابق ہیں۔",
  harNoToken: "پہلے اپنا Hugging Face ٹوکن درج کریں۔", harError: "کچھ غلط ہوا: {msg}", harLoading: "ماڈل لوڈ ہو رہا ہے، دوبارہ کوشش…"
},
fr: {
  title: "Testeur de récitation coranique",
  subtitle: "Révisez votre mémorisation comme devant un cheikh — le mushaf reste caché jusqu'à la fin",
  langLabel: "Langue :", profileLabel: "Niveau de tolérance :",
  profileNative: "Arabophone (plus strict)", profileLearner: "Apprenant non arabe (plus de tolérance)",
  setupTitle: "Choisissez la sourate et l'intervalle", surahLabel: "Sourate :", loadingSurahs: "Chargement des sourates…",
  fromAyah: "Du verset :", toAyah: "Au verset :",
  startBtn: "🎙️ Commencer la récitation", manualBtn: "Récitation manuelle (sans micro)",
  imamBtn: "Mode imam (correction automatique pendant la récitation — expérimental)",
  recitingTitle: "Récitation en cours… le mushaf est caché",
  recitingHint: "Récitez de mémoire. Le texte est caché pour vous évaluer honnêtement.",
  stopBtn: "⏹️ Arrêter et voir le résultat", stopBtnImam: "⏹️ Terminer le mode et voir le rapport (appui long)",
  stopping: "Arrêt en cours…",
  imamNote: "Mode imam (expérimental) : la correction se fait automatiquement pendant la récitation, uniquement pour une erreur claire et confirmée. Elle n'intervient jamais pendant une pause pour respirer et ignore les sons environnants. Testez-le d'abord hors prière et faites-le vérifier par un cheikh avant tout usage en prière réelle. Pour terminer, appuyez longuement sur le bouton d'arrêt.",
  manualTitle: "Récitation manuelle",
  manualHint: "Écoutez la récitation correcte, récitez pour vous-même, puis affichez le texte et marquez les mots : touchez un mot pour alterner correct ← douteux ← oublié.",
  manualReveal: "Afficher le texte pour marquer", manualDone: "Enregistrer le résultat",
  resultTitle: "Résultat",
  errTypesNote: "Types d'erreurs : <b>Oubli</b> = un ou deux mots oubliés, <b>Saut</b> = vous avez sauté un passage plus long et continué, <b>Substitution</b> = vous avez dit un autre mot à la place du bon. Jaune = audition douteuse (peut être correct, le micro n'a pas bien entendu).",
  tashkeelNote: "Important : le texte affiché est le texte du mushaf uthmani tel quel, avec le tashkeel complet, sans aucun changement. Cet outil ne vérifie que les mots (oubli/saut/substitution) ; il ne peut pas vérifier le tashkeel ni le tajwid — la révision du tashkeel et de la prononciation précise doit se faire avec un cheikh qualifié.",
  playAudio: "🔊 Écouter la récitation correcte", speakFeedbackBtn: "🗣️ Correction audio (voix IA)", againBtn: "Nouvelle récitation",
  heardTitle: "Les mots tels que vous les avez dits",
  heardHint: "Ce sont les mots que la reconnaissance vocale a entendus de vous, affichés séparément du mushaf ci-dessus pour que vous voyiez exactement ce que vous avez dit. (La reconnaissance vocale renvoie les mots sans tashkeel.)",
  historyTitle: "Historique des sessions et progression",
  footer1: "Aide à la révision et à l'étude uniquement ; ne remplace pas un cheikh qualifié et n'est pas valable pour une ijaza. La reconnaissance vocale peut se tromper.",
  footer2: "Texte coranique uthmani : Tanzil Project (tanzil.net) via AlQuran Cloud — CC BY 3.0, texte inchangé. Récitation : Mishary Rashid Alafasy via Islamic Network CDN. Riwaya Hafs uniquement dans cette version.",
  footer3: "Cette version est sans publicité et sans paiement. Plan futur pour la version store : gratuit pour l'utilisateur, financé uniquement par des publicités halal filtrées (jamais pendant la récitation ou la prière), des dons facultatifs, le parrainage d'institutions ou des tableaux de bord pour enseignants.",
  heardSoFar: "Entendu jusqu'ici : {n} mots", correctionsSoFar: "Corrections pendant la récitation : {n}", lastCorrection: "dernière correction : {text}",
  srWarnStart: "Votre navigateur ne prend pas en charge la reconnaissance vocale. Essayez Chrome ou Edge, ou utilisez la récitation manuelle.",
  srWarnInit: "Note : votre navigateur ne prend pas en charge la reconnaissance vocale (essayez Chrome ou Edge). La récitation manuelle est disponible.",
  scoreText: "Votre score : {n}%", heardEmpty: "(Aucune voix entendue — essayez de vous rapprocher du micro)",
  errorsTitle: "Vos erreurs et leurs types",
  noErrors: "Aucune erreur claire. Les mots jaunes (s'il y en a) sont seulement des auditions douteuses.",
  errForgot: "Oubli", errSkipped: "Saut", errSubstituted: "Substitution",
  subItem: "Vous avez dit « {heard} » au lieu de « {word} » — verset {ayah}", errItem: "« {word} » — verset {ayah}",
  correctionsTitle: "Corrections faites pendant la récitation",
  ayah: "verset", meccan: "mecquoise", medinan: "médinoise",
  noSessions: "Aucune session pour l'instant", progressLine: "{name} : {n} sessions, meilleur {best}%",
  manualSaved: "Votre résultat a été enregistré : {n}%", pct: "%",
  fbPerfect: "Votre récitation est correcte, bravo. Continuez à réviser.", fbScore: "Votre score est de {n} pour cent.",
  fbForgotPre: "Vous avez oublié le mot", fbSkippedPre: "Vous avez sauté le mot", fbSubPre: "Vous avez remplacé le mot", fbSubMid: "par",
  fbAyah: "dans le verset {ayah}", fbMore: "Et il y a {n} autres erreurs dans la liste.",
  fbListen: "Écoutez la récitation correcte et répétez.", fbDoubtful: "Et il y a {n} mots à l'audition douteuse ; révisez-les avec un cheikh.",
  tashkeelTitle: "Vérificateur de tashkeel (texte écrit)", tashkeelHint: "Écrivez les versets choisis avec le tashkeel comme vous les avez mémorisés (sans la basmala) ; nous comparons lettre par lettre avec le mushaf et marquons chaque haraka incorrecte. Ceci vérifie le texte écrit uniquement, pas la prononciation.",
  tashkeelPlaceholder: "Écrivez les versets ici avec le tashkeel…", tashkeelCheck: "Vérifier le tashkeel", tashkeelScore: "Score de tashkeel : {n}%",
  tashkeelPerfect: "Le tashkeel est entièrement correct, bravo.", tashkeelWrongHaraka: "Haraka incorrecte : vous avez écrit «{typed}», correct : «{correct}»",
  tashkeelMissing: "Lettre manquante : «{unit}»", tashkeelExtra: "Lettres en trop : {units}", tashkeelEmpty: "Écrivez d'abord le texte, puis vérifiez.",
  harTitle: "Vérification des harakat par la voix (expérimental)", harHint: "Utilise des modèles coraniques spécialisés qui produisent un texte vocalisé et le compare au mushaf. Résultats à titre de révision uniquement — le modèle peut se tromper et l'avis d'un cheikh reste nécessaire. L'audio est envoyé à Hugging Face pour transcription.",
  harTokenLabel: "Jeton Hugging Face (gratuit) :", harTokenPh: "hf_...",
  harTokenHint: "Créez un compte gratuit sur huggingface.co, puis dans Settings ← Access Tokens créez un jeton Read et collez-le ici. Le jeton est stocké uniquement sur votre appareil.",
  harModelLabel: "Modèle :", harModelWhisper: "Whisper coranique (petit)", harModelFast: "FastConformer coranique",
  harRecord: "🎙️ Enregistrer et vérifier", harRecording: "⏹️ Arrêter et envoyer", harSending: "Envoi de l'audio au modèle…",
  harHeardTitle: "Le modèle vous a entendu ainsi :", harScore: "Correspondance des harakat avec le mushaf : {n}%",
  harReviewTitle: "Passages à revoir avec un cheikh (erreurs non certaines) :", harPerfect: "Les harakat correspondent au mushaf selon le modèle.",
  harNoToken: "Entrez d'abord votre jeton Hugging Face.", harError: "Un problème est survenu : {msg}", harLoading: "Le modèle se charge, nouvel essai…"
},
id: {
  title: "Penguji Hafalan Al-Qur'an",
  subtitle: "Ulangi hafalanmu seperti menyetor ke ustaz — mushaf tetap tersembunyi sampai selesai",
  langLabel: "Bahasa:", profileLabel: "Tingkat toleransi:",
  profileNative: "Penutur asli Arab (lebih ketat)", profileLearner: "Pembelajar non-Arab (lebih longgar)",
  setupTitle: "Pilih surah dan rentang ayat", surahLabel: "Surah:", loadingSurahs: "Memuat surah…",
  fromAyah: "Dari ayat:", toAyah: "Sampai ayat:",
  startBtn: "🎙️ Mulai setoran", manualBtn: "Setoran manual (tanpa mikrofon)",
  imamBtn: "Mode imam (koreksi otomatis saat membaca — eksperimental)",
  recitingTitle: "Sedang menyetor… mushaf tersembunyi",
  recitingHint: "Bacalah dari hafalan. Teks disembunyikan agar kamu bisa menilai diri dengan jujur.",
  stopBtn: "⏹️ Berhenti dan lihat hasil", stopBtnImam: "⏹️ Akhiri mode dan lihat laporan (tekan lama)",
  stopping: "Menghentikan…",
  imamNote: "Mode imam (eksperimental): koreksi dilakukan otomatis saat membaca, hanya untuk kesalahan yang jelas dan terkonfirmasi. Mode ini tidak pernah menyela saat jeda untuk bernapas dan mengabaikan suara di sekitar. Uji dulu di luar salat dan minta ustaz memeriksanya sebelum dipakai dalam salat sungguhan. Untuk mengakhiri, tekan lama tombol berhenti.",
  manualTitle: "Setoran manual",
  manualHint: "Dengarkan bacaan yang benar, baca untuk dirimu sendiri, lalu tampilkan teks dan tandai kata-katanya: ketuk kata untuk berganti benar ← ragu ← terlupa.",
  manualReveal: "Tampilkan teks untuk ditandai", manualDone: "Simpan hasil",
  resultTitle: "Hasil",
  errTypesNote: "Jenis kesalahan: <b>Lupa</b> = satu atau dua kata terlupa, <b>Terlewat</b> = kamu melompati bagian yang lebih panjang lalu lanjut, <b>Tertukar</b> = kamu mengucapkan kata lain menggantikan kata yang benar. Kuning = pendengaran ragu (mungkin benar, mikrofon tidak mendengar dengan baik).",
  tashkeelNote: "Penting: teks yang ditampilkan adalah teks mushaf Utsmani apa adanya dengan tashkeel lengkap, tanpa perubahan. Alat ini hanya memeriksa kata (lupa/terlewat/tertukar); alat ini tidak bisa memeriksa tashkeel atau tajwid — pemeriksaan tashkeel dan ketepatan pengucapan harus dengan ustaz yang qualified.",
  playAudio: "🔊 Dengarkan bacaan yang benar", speakFeedbackBtn: "🗣️ Koreksi suara (suara AI)", againBtn: "Setoran baru",
  heardTitle: "Kata-kata seperti yang kamu ucapkan",
  heardHint: "Ini kata-kata yang didengar pengenalan suara darimu, ditampilkan terpisah dari mushaf di atas agar kamu tahu persis apa yang kamu ucapkan. (Pengenalan suara mengembalikan kata tanpa tashkeel.)",
  historyTitle: "Riwayat sesi dan kemajuan",
  footer1: "Hanya alat bantu murajaah dan belajar; tidak menggantikan ustaz yang qualified dan tidak berlaku untuk ijazah. Pengenalan suara bisa keliru.",
  footer2: "Teks Al-Qur'an Utsmani: Tanzil Project (tanzil.net) melalui AlQuran Cloud — CC BY 3.0, teks tidak diubah. Bacaan: Mishary Rashid Alafasy melalui Islamic Network CDN. Hanya riwayat Hafs pada versi ini.",
  footer3: "Versi ini tanpa iklan dan tanpa pembayaran. Rencana monetisasi versi toko nanti: gratis untuk pengguna, hanya dari iklan halal yang tersaring (tidak pernah saat setoran atau salat), donasi sukarela, sponsor lembaga, atau dasbor guru untuk sekolah.",
  heardSoFar: "Terdengar sejauh ini: {n} kata", correctionsSoFar: "Koreksi saat membaca: {n}", lastCorrection: "koreksi terakhir: {text}",
  srWarnStart: "Browsermu tidak mendukung pengenalan suara. Coba Chrome atau Edge, atau gunakan setoran manual.",
  srWarnInit: "Catatan: browsermu tidak mendukung pengenalan suara (coba Chrome atau Edge). Setoran manual tersedia.",
  scoreText: "Nilaimu: {n}%", heardEmpty: "(Tidak ada suara terdengar — coba dekatkan ke mikrofon)",
  errorsTitle: "Kesalahanmu dan jenisnya",
  noErrors: "Tidak ada kesalahan yang jelas. Kata kuning (jika ada) hanya pendengaran yang ragu.",
  errForgot: "Lupa", errSkipped: "Terlewat", errSubstituted: "Tertukar",
  subItem: "Kamu mengucapkan «{heard}» menggantikan «{word}» — ayat {ayah}", errItem: "«{word}» — ayat {ayah}",
  correctionsTitle: "Koreksi yang dilakukan saat membaca",
  ayah: "ayat", meccan: "Makkiyah", medinan: "Madaniyah",
  noSessions: "Belum ada sesi", progressLine: "{name}: {n} sesi, terbaik {best}%",
  manualSaved: "Hasilmu tersimpan: {n}%", pct: "%",
  fbPerfect: "Bacaanmu benar, bagus. Teruslah murajaah.", fbScore: "Nilaimu {n} persen.",
  fbForgotPre: "Kamu lupa kata", fbSkippedPre: "Kamu melewatkan kata", fbSubPre: "Kamu menukar kata", fbSubMid: "dengan",
  fbAyah: "di ayat {ayah}", fbMore: "Dan ada {n} kesalahan lain di daftar.",
  fbListen: "Dengarkan bacaan yang benar dan ulangi.", fbDoubtful: "Dan ada {n} kata yang pendengarannya ragu; periksa dengan ustaz.",
  tashkeelTitle: "Pemeriksa tashkeel (teks tertulis)", tashkeelHint: "Ketik ayat yang dipilih dengan tashkeel seperti yang kamu hafal (tanpa basmala); kami membandingkan huruf demi huruf dengan mushaf dan menandai setiap harakat yang salah. Ini hanya memeriksa teks tertulis, bukan pengucapan.",
  tashkeelPlaceholder: "Ketik ayat di sini dengan tashkeel…", tashkeelCheck: "Periksa tashkeel", tashkeelScore: "Nilai tashkeel: {n}%",
  tashkeelPerfect: "Tashkeel sepenuhnya benar, bagus.", tashkeelWrongHaraka: "Harakat salah: kamu menulis «{typed}», yang benar «{correct}»",
  tashkeelMissing: "Huruf hilang: «{unit}»", tashkeelExtra: "Huruf berlebih: {units}", tashkeelEmpty: "Ketik teksnya dulu, lalu periksa.",
  harTitle: "Pemeriksaan harakat dari suara (eksperimental)", harHint: "Menggunakan model Al-Qur'an khusus yang menghasilkan teks berharakat dan membandingkannya dengan mushaf. Hasil hanya untuk ditinjau — model bisa salah, dan tinjauan ustaz tetap diperlukan. Audio dikirim ke Hugging Face untuk ditranskripsikan.",
  harTokenLabel: "Token Hugging Face (gratis):", harTokenPh: "hf_...",
  harTokenHint: "Buat akun gratis di huggingface.co, lalu di Settings ← Access Tokens buat token Read dan tempel di sini. Token hanya disimpan di perangkatmu.",
  harModelLabel: "Model:", harModelWhisper: "Whisper Qur'an (kecil)", harModelFast: "FastConformer Qur'an",
  harRecord: "🎙️ Rekam dan periksa", harRecording: "⏹️ Berhenti dan kirim", harSending: "Mengirim audio ke model…",
  harHeardTitle: "Model mendengarmu sebagai:", harScore: "Kecocokan harakat dengan mushaf: {n}%",
  harReviewTitle: "Bagian untuk ditinjau bersama ustaz (bukan kesalahan pasti):", harPerfect: "Harakat cocok dengan mushaf menurut model.",
  harNoToken: "Masukkan token Hugging Face dulu.", harError: "Terjadi masalah: {msg}", harLoading: "Model sedang dimuat, mencoba lagi…"
},
tr: {
  title: "Kur'an Ezber Testi",
  subtitle: "Ezberini hocaya dinletir gibi tekrar et — mushaf bitene kadar gizli kalır",
  langLabel: "Dil:", profileLabel: "Tolerans düzeyi:",
  profileNative: "Ana dili Arapça (daha sıkı)", profileLearner: "Arap olmayan öğrenci (daha fazla tolerans)",
  setupTitle: "Sure ve aralığı seç", surahLabel: "Sure:", loadingSurahs: "Sureler yükleniyor…",
  fromAyah: "Ayetten:", toAyah: "Ayete kadar:",
  startBtn: "🎙️ Dinletmeye başla", manualBtn: "Manuel dinletme (mikrofonsuz)",
  imamBtn: "İmam modu (okurken otomatik düzeltme — deneysel)",
  recitingTitle: "Dinletiliyor… mushaf gizli",
  recitingHint: "Ezberden oku. Kendini dürüstçe değerlendirebilmen için metin gizli.",
  stopBtn: "⏹️ Durdur ve sonucu göster", stopBtnImam: "⏹️ Modu bitir ve raporu göster (basılı tut)",
  stopping: "Durduruluyor…",
  imamNote: "İmam modu (deneysel): düzeltme okuma sırasında otomatik yapılır, yalnızca açık ve doğrulanmış bir hata için. Nefes almak için verilen arada asla müdahale etmez ve çevredeki sesleri yok sayar. Önce namaz dışında test et ve gerçek namazda kullanmadan önce bir hocaya kontrol ettir. Bitirmek için durdur düğmesine basılı tut.",
  manualTitle: "Manuel dinletme",
  manualHint: "Doğru kıraati dinle, kendi kendine oku, sonra metni gösterip kelimeleri işaretle: kelimeye dokunarak doğru ← şüpheli ← unutulan arasında geçiş yap.",
  manualReveal: "İşaretlemek için metni göster", manualDone: "Sonucu kaydet",
  resultTitle: "Sonuç",
  errTypesNote: "Hata türleri: <b>Unutma</b> = bir veya iki kelime unutuldu, <b>Atlama</b> = daha uzun bir bölümü atlayıp devam ettin, <b>Değiştirme</b> = doğru kelime yerine başka kelime söyledin. Sarı = şüpheli duyum (doğru olabilir, mikrofon iyi duymamıştır).",
  tashkeelNote: "Önemli: gösterilen metin, tam harekeli Osmanlı mushaf metninin aynısıdır, hiçbir değişiklik yapılmaz. Bu araç yalnızca kelimeleri kontrol eder (unutma/atlama/değiştirme); harekeyi veya tecvidi kontrol edemez — hareke ve doğru telaffuz kontrolü ehil bir hocayla yapılmalıdır.",
  playAudio: "🔊 Doğru kıraati dinle", speakFeedbackBtn: "🗣️ Sesli düzeltme (yapay zekâ sesi)", againBtn: "Yeni dinletme",
  heardTitle: "Söylediğin gibi kelimeler",
  heardHint: "Bunlar ses tanımanın senden duyduğu kelimelerdir; tam olarak ne söylediğini görebilmen için yukarıdaki mushaftan ayrı gösterilir. (Ses tanıma kelimeleri harekesiz döndürür.)",
  historyTitle: "Oturum geçmişi ve ilerleme",
  footer1: "Yalnızca tekrar ve çalışma yardımcısıdır; ehil bir hocanın yerini tutmaz ve icazet için geçerli değildir. Ses tanıma hata yapabilir.",
  footer2: "Osmanlı Kur'an metni: Tanzil Project (tanzil.net), AlQuran Cloud üzerinden — CC BY 3.0, metin değiştirilmez. Kıraat: Mishary Rashid Alafasy, Islamic Network CDN üzerinden. Bu sürümde yalnızca Hafs rivayeti vardır.",
  footer3: "Bu sürümde reklam ve ödeme yoktur. Mağaza sürümü için gelecek planı: kullanıcı için ücretsiz, yalnızca filtrelenmiş helal reklamlardan (dinletme veya namaz sırasında asla), isteğe bağlı bağışlardan, kurum sponsorluğundan veya okullar için öğretmen panellerinden.",
  heardSoFar: "Şimdiye kadar duyulan: {n} kelime", correctionsSoFar: "Okuma sırasındaki düzeltmeler: {n}", lastCorrection: "son düzeltme: {text}",
  srWarnStart: "Tarayıcın ses tanımayı desteklemiyor. Chrome veya Edge dene ya da manuel dinletmeyi kullan.",
  srWarnInit: "Not: tarayıcın ses tanımayı desteklemiyor (Chrome veya Edge dene). Manuel dinletme kullanılabilir.",
  scoreText: "Puanın: %{n}", heardEmpty: "(Ses duyulmadı — mikrofona yaklaşmayı dene)",
  errorsTitle: "Hataların ve türleri",
  noErrors: "Açık hata yok. Sarı kelimeler (varsa) yalnızca şüpheli duyumlardır.",
  errForgot: "Unutma", errSkipped: "Atlama", errSubstituted: "Değiştirme",
  subItem: "«{word}» yerine «{heard}» dedin — ayet {ayah}", errItem: "«{word}» — ayet {ayah}",
  correctionsTitle: "Okuma sırasında yapılan düzeltmeler",
  ayah: "ayet", meccan: "Mekkî", medinan: "Medenî",
  noSessions: "Henüz oturum yok", progressLine: "{name}: {n} oturum, en iyi %{best}",
  manualSaved: "Sonucun kaydedildi: %{n}", pct: "%",
  fbPerfect: "Kıraatin doğru, aferin. Tekrar etmeye devam et.", fbScore: "Puanın yüzde {n}.",
  fbForgotPre: "Şu kelimeyi unuttun:", fbSkippedPre: "Şu kelimeyi atladın:", fbSubPre: "Şu kelimeyi değiştirdin:", fbSubMid: "yerine",
  fbAyah: "{ayah}. ayette", fbMore: "Ve listede {n} hata daha var.",
  fbListen: "Doğru kıraati dinle ve tekrar et.", fbDoubtful: "Ve {n} kelimenin duyumu şüpheli; bir hocayla kontrol et.",
  tashkeelTitle: "Hareke kontrolü (yazılı metin)", tashkeelHint: "Seçili ayetleri ezberlediğin gibi harekeleriyle yaz (besmele olmadan); mushaf ile harf harf karşılaştırıp yanlış harekeleri işaretleriz. Bu yalnızca yazılı metni kontrol eder, telaffuzu değil.",
  tashkeelPlaceholder: "Ayetleri harekeleriyle buraya yaz…", tashkeelCheck: "Harekeleri kontrol et", tashkeelScore: "Hareke puanı: %{n}",
  tashkeelPerfect: "Harekeler tamamen doğru, aferin.", tashkeelWrongHaraka: "Yanlış hareke: «{typed}» yazdın, doğrusu «{correct}»",
  tashkeelMissing: "Eksik harf: «{unit}»", tashkeelExtra: "Fazla harfler: {units}", tashkeelEmpty: "Önce metni yaz, sonra kontrol et.",
  harTitle: "Sesten hareke kontrolü (deneysel)", harHint: "Harekeli metin üreten özel Kur'an modelleri kullanır ve mushaf ile karşılaştırır. Sonuçlar yalnızca gözden geçirme içindir — model hata yapabilir, hoca kontrolü yine gerekir. Ses, yazıya dökülmek üzere Hugging Face'e gönderilir.",
  harTokenLabel: "Hugging Face anahtarı (ücretsiz):", harTokenPh: "hf_...",
  harTokenHint: "huggingface.co adresinde ücretsiz hesap oluştur, sonra Settings ← Access Tokens bölümünden bir Read anahtarı oluşturup buraya yapıştır. Anahtar yalnızca cihazında saklanır.",
  harModelLabel: "Model:", harModelWhisper: "Kur'an Whisper (küçük)", harModelFast: "Kur'an FastConformer",
  harRecord: "🎙️ Kaydet ve kontrol et", harRecording: "⏹️ Durdur ve gönder", harSending: "Ses modele gönderiliyor…",
  harHeardTitle: "Model seni şöyle duydu:", harScore: "Harekelerin mushaf ile uyumu: %{n}",
  harReviewTitle: "Hocayla gözden geçirilecek yerler (kesin hata değil):", harPerfect: "Modele göre harekeler mushaf ile uyumlu.",
  harNoToken: "Önce Hugging Face anahtarını gir.", harError: "Bir sorun oluştu: {msg}", harLoading: "Model yükleniyor, tekrar deneniyor…"
}
};
const LOCALES = { ar: "ar-EG", en: "en-US", ur: "ur-PK", fr: "fr-FR", id: "id-ID", tr: "tr-TR" };
const ERR_LABEL = { "نسيان": "errForgot", "تجاوز": "errSkipped", "تبديل": "errSubstituted" };
let lang = "ar";
const t = k => (STRINGS[lang] && STRINGS[lang][k]) || STRINGS.ar[k] || k;
const tf = (k, vars) => { let s = t(k); for (const [key, v] of Object.entries(vars || {})) s = s.split("{" + key + "}").join(v); return s; };
function surahDisplayName(s) {
  if (lang === "ar") return s.name;
  if (lang === "en") return `${s.englishName} (${s.englishNameTranslation})`;
  return s.englishName;
}
function buildSurahOptions() {
  const sel = $("surah"); const cur = sel.value;
  sel.innerHTML = surahs.map(s =>
    `<option value="${s.number}">${s.number}. ${surahDisplayName(s)} (${s.numberOfAyahs} ${t("ayah")})</option>`).join("");
  if (cur) sel.value = cur;
}
function applyLang() {
  const rtl = lang === "ar" || lang === "ur";
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  if (surahs.length) { buildSurahOptions(); onSurahChange(); }
  renderHistory();
}

let surahs = [], current = null, recognition = null, transcript = "", timerInt = null, startedAt = 0, imamMode = false;
let starting = false, stopping = false, lastStopAt = 0;   // guards against double-taps

/* ---------- Arabic normalization (comparison only; display text is never altered) ---------- */
function normalize(s) {
  return (s || "")
    .replace(/[ً-ٰٟۖ-ۭـ]/g, "")          // diacritics, Quranic marks, tatweel
    .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\u0600-\u06FF\s]/g, " ").replace(/\s+/g, " ").trim();
}
const words = s => normalize(s).split(" ").filter(Boolean);

/* Append one final recognition result to the transcript, skipping words that
   repeat the transcript's tail. On Android Chrome the recognizer stops and
   restarts during recitation, and after a restart it often re-delivers the
   last phrase as a new final result, which used to inflate the transcript
   (and the heard-word counter) with duplicates. Returns the text actually
   added ("" when the result was a pure repeat). */
function appendFinal(rawText) {
  const pairs = (rawText || "").trim().split(/\s+/).filter(Boolean)
    .map(w => ({ raw: w, norm: normalize(w) }))
    .filter(p => p.norm);
  if (!pairs.length) return "";
  const curNorm = words(transcript);
  const newNorm = pairs.map(p => p.norm);
  let k = 0;
  const maxK = Math.min(curNorm.length, newNorm.length);
  outer:
  for (let cand = maxK; cand > 0; cand--) {
    for (let x = 0; x < cand; x++) {
      if (curNorm[curNorm.length - cand + x] !== newNorm[x]) continue outer;
    }
    k = cand; break;
  }
  const addPairs = pairs.slice(k);
  if (!addPairs.length) return "";
  const add = addPairs.map(p => p.raw).join(" ") + " ";
  transcript += add;
  return add;
}

/* ---------- Word alignment (LCS diff) + error-type classification ----------
   Returns { status, errors }.
   status[i]: "correct" | "doubtful" | "missed"
   errors: [{ i, type: "نسيان"|"تجاوز"|"تبديل", heard? }]
   - تبديل: a different heard word stands in place of the expected word.
   - تجاوز: a run of 3+ consecutive missed words (skipped ahead over a stretch).
   - نسيان: 1–2 missed words (forgotten), or the recitation stopped there. */
function align(expected, heardRaw) {
  const E = expected.map(normalize), H = heardRaw.map(normalize);
  const n = E.length, m = H.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = E[i] === H[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const status = new Array(n).fill("missed");
  const matchedJ = new Array(n).fill(-1);   // expected i -> heard j
  const extraJ = [];                        // heard j not matched to any expected word
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (E[i] === H[j]) { status[i] = "correct"; matchedJ[i] = j; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;       // expected word not heard
    else { extraJ.push(j); j++; }                      // extra heard word
  }
  while (j < m) { extraJ.push(j); j++; }
  // Near-miss (small edit distance) -> doubtful, not missed
  const used = new Set();
  status.forEach((st, idx) => {
    if (st !== "missed") return;
    for (let k = 0; k < H.length; k++) {
      if (used.has(k) || matchedJ.includes(k)) continue;
      if (lev(E[idx], H[k]) <= 2) { status[idx] = "doubtful"; used.add(k); break; }
    }
  });
  // Classify each missed word.
  const errors = [];
  const extraUsed = new Set();
  let runStart = -1;
  const flushRun = end => {
    if (runStart < 0) return;
    const len = end - runStart;
    for (let k = runStart; k < end; k++) {
      // Substitution? an unused extra heard word between the surrounding matched heard words.
      const prevJ = k > 0 ? lastMatchedBefore(matchedJ, k) : -1;
      const nextJ = firstMatchedAfter(matchedJ, k, m);
      const sub = extraJ.find(x => !extraUsed.has(x) && x > prevJ && x < nextJ && !used.has(x));
      if (sub !== undefined) {
        extraUsed.add(sub);
        errors.push({ i: k, type: "تبديل", heard: heardRaw[sub] });
      } else {
        // A run reaching the very end means the recitation stopped there (forgot the rest).
        errors.push({ i: k, type: (end === n || len < 3) ? "نسيان" : "تجاوز" });
      }
    }
    runStart = -1;
  };
  for (let k = 0; k <= n; k++) {
    if (k < n && status[k] === "missed") { if (runStart < 0) runStart = k; }
    else flushRun(k);
  }
  return { status, errors };
}
function lastMatchedBefore(matchedJ, k) { for (let x = k - 1; x >= 0; x--) if (matchedJ[x] >= 0) return matchedJ[x]; return -1; }
function firstMatchedAfter(matchedJ, k, m) { for (let x = k + 1; x < matchedJ.length; x++) if (matchedJ[x] >= 0) return matchedJ[x]; return m; }
function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[b.length];
}

/* ---------- Typed-text tashkeel checker ----------
   Compares typed text against the mushaf letter by letter, harakat
   included. This checks WRITTEN text only: speech recognition returns
   undiacritized words, so spoken harakat cannot be verified yet
   (future phase: a specialized diacritized Quran model). */
const DIAC_RE = /[\u064B-\u065F]/;
function toUnits(text) {
  const units = [];
  for (const ch of text || "") {
    if (ch === "\u0640") continue;                          // tatweel
    if (/[\u06D6-\u06ED\u06DD\u06DE]/.test(ch)) continue;   // waqf / annotation marks
    if (ch === "\u0670") { units.push({ base: "ا", dia: "" }); continue; } // superscript alef = alef
    if (/\s/.test(ch)) continue;
    if (DIAC_RE.test(ch)) { if (units.length) units[units.length - 1].dia += ch; continue; }
    units.push({ base: ch, dia: "" });
  }
  units.forEach(u => u.dia = [...u.dia].sort().join(""));
  return units;
}
const normBase = c => c.replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ة/g, "ه");
function checkTashkeel(expectedText, typedText) {
  const E = toUnits(expectedText), T = toUnits(typedText);
  const n = E.length, m = T.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = normBase(E[i].base) === normBase(T[j].base) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const res = [], extra = [];
  let i = 0, j = 0, ok = 0;
  while (i < n && j < m) {
    if (normBase(E[i].base) === normBase(T[j].base)) {
      const good = E[i].dia === T[j].dia;
      res.push({ unit: E[i], typed: T[j], st: good ? "ok" : "haraka" });
      if (good) ok++;
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) { res.push({ unit: E[i], st: "missing" }); i++; }
    else { extra.push(T[j]); j++; }
  }
  while (i < n) { res.push({ unit: E[i], st: "missing" }); i++; }
  while (j < m) { extra.push(T[j]); j++; }
  return { res, extra, score: n ? Math.round(100 * ok / n) : 0 };
}
const unitStr = u => u.base + u.dia;
async function runTashkeelCheck() {
  const typed = $("tashkeelInput").value.trim();
  const box = $("tashkeelResult");
  if (!typed) { box.innerHTML = `<p class="warn">${t("tashkeelEmpty")}</p>`; return; }
  const data = await fetchRange(+$("surah").value, +$("fromAyah").value, +$("toAyah").value);
  const expText = data.ayahs.map(a => a.text).join(" ");
  const { res, extra, score } = checkTashkeel(expText, typed);
  // Render the mushaf text word by word, coloring each letter unit.
  let html = `<p class="score">${tf("tashkeelScore", { n: score })}</p><div class="mushaf">`;
  let k = 0;
  expText.split(/\s+/).filter(Boolean).forEach(w => {
    const cnt = toUnits(w).length;
    let spans = "";
    for (let x = 0; x < cnt && k < res.length; x++, k++) {
      const r = res[k];
      spans += r.st === "ok" ? unitStr(r.unit)
        : `<span class="${r.st === "haraka" ? "tk-bad" : "tk-miss"}">${unitStr(r.unit)}</span>`;
    }
    html += `<span class="w">${spans}</span> `;
  });
  html += "</div>";
  const bad = res.filter(r => r.st !== "ok");
  if (!bad.length && !extra.length) {
    html += `<p>${t("tashkeelPerfect")}</p>`;
  } else {
    html += "<ul>";
    bad.forEach(r => {
      html += r.st === "haraka"
        ? `<li>${tf("tashkeelWrongHaraka", { typed: unitStr(r.typed), correct: unitStr(r.unit) })}</li>`
        : `<li>${tf("tashkeelMissing", { unit: unitStr(r.unit) })}</li>`;
    });
    if (extra.length) html += `<li>${tf("tashkeelExtra", { units: extra.map(unitStr).join(" ") })}</li>`;
    html += "</ul>";
  }
  box.innerHTML = html;
}

/* ---------- Harakat check from voice (EXPERIMENTAL) ----------
   Records the recitation, sends it to a specialized Quran ASR model on
   Hugging Face (user's own free token), gets diacritized text back and
   compares it with the mushaf using checkTashkeel. Differences are shown
   as places to REVIEW with a sheikh, never as certain errors: the model
   can mishear, especially on phone microphones. Audio leaves the device
   to Hugging Face for transcription (stated in the UI). */
function encodeWav16k(samples, sampleRate) {
  // Downsample to 16 kHz mono PCM16 WAV (what both models expect).
  const ratio = sampleRate / 16000;
  const outLen = Math.floor(samples.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) out[i] = samples[Math.floor(i * ratio)];
  const buf = new ArrayBuffer(44 + outLen * 2);
  const v = new DataView(buf);
  const wstr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  wstr(0, "RIFF"); v.setUint32(4, 36 + outLen * 2, true); wstr(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  wstr(36, "data"); v.setUint32(40, outLen * 2, true);
  for (let i = 0; i < outLen; i++) {
    const s = Math.max(-1, Math.min(1, out[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
async function blobToWav16k(blob) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
  const ch0 = audio.getChannelData(0);
  let mono = ch0;
  if (audio.numberOfChannels > 1) {
    const ch1 = audio.getChannelData(1);
    mono = new Float32Array(ch0.length);
    for (let i = 0; i < ch0.length; i++) mono[i] = (ch0[i] + ch1[i]) / 2;
  }
  const wav = encodeWav16k(mono, audio.sampleRate);
  ctx.close();
  return wav;
}
async function hfTranscribe(model, token, wavBlob, statusEl) {
  const url = `https://router.huggingface.co/hf-inference/models/${model}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "audio/wav" },
      body: wavBlob,
    });
    if (r.status === 503) {  // model loading
      let wait = 20;
      try { const j = await r.json(); wait = Math.min(60, Math.ceil(j.estimated_time || 20)); } catch (_) {}
      statusEl.textContent = t("harLoading");
      await new Promise(res => setTimeout(res, wait * 1000));
      continue;
    }
    if (!r.ok) {
      let msg = `HTTP ${r.status}`;
      try { const j = await r.json(); if (j.error) msg = typeof j.error === "string" ? j.error : JSON.stringify(j.error); } catch (_) {}
      throw new Error(msg);
    }
    const j = await r.json();
    if (j.error) throw new Error(typeof j.error === "string" ? j.error : JSON.stringify(j.error));
    return (j.text || "").trim();
  }
  throw new Error("model loading timeout");
}
let harRecorder = null, harChunks = [];
async function harToggleRecord() {
  const btn = $("harRecord"), statusEl = $("harStatus"), box = $("harResult");
  if (harRecorder && harRecorder.state === "recording") { harRecorder.stop(); return; }
  const token = $("hfToken").value.trim();
  if (!token) { statusEl.textContent = t("harNoToken"); return; }
  localStorage.setItem("hf_token", token);
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) { statusEl.textContent = tf("harError", { msg: e.message }); return; }
  harChunks = [];
  harRecorder = new MediaRecorder(stream);
  harRecorder.ondataavailable = e => { if (e.data.size) harChunks.push(e.data); };
  harRecorder.onstop = async () => {
    stream.getTracks().forEach(tr => tr.stop());
    btn.textContent = t("harRecord"); btn.disabled = true;
    statusEl.textContent = t("harSending");
    try {
      const wav = await blobToWav16k(new Blob(harChunks, { type: harRecorder.mimeType || "audio/webm" }));
      const heard = await hfTranscribe($("harModel").value, token, wav, statusEl);
      const data = await fetchRange(+$("surah").value, +$("fromAyah").value, +$("toAyah").value);
      const expText = data.ayahs.map(a => a.text).join(" ");
      const { res, extra, score } = checkTashkeel(expText, heard);
      let html = `<p><b>${t("harHeardTitle")}</b></p><div class="mushaf">${heard}</div>`;
      html += `<p class="score">${tf("harScore", { n: score })}</p><div class="mushaf">`;
      let k = 0;
      expText.split(/\s+/).filter(Boolean).forEach(w => {
        const cnt = toUnits(w).length;
        let spans = "";
        for (let x = 0; x < cnt && k < res.length; x++, k++) {
          const r = res[k];
          spans += r.st === "ok" ? unitStr(r.unit)
            : `<span class="${r.st === "haraka" ? "tk-bad" : "tk-miss"}">${unitStr(r.unit)}</span>`;
        }
        html += `<span class="w">${spans}</span> `;
      });
      html += "</div>";
      const bad = res.filter(r => r.st !== "ok");
      if (!bad.length && !extra.length) {
        html += `<p>${t("harPerfect")}</p>`;
      } else {
        html += `<p><b>${t("harReviewTitle")}</b></p><ul>`;
        bad.forEach(r => {
          html += r.st === "haraka"
            ? `<li>${tf("tashkeelWrongHaraka", { typed: unitStr(r.typed), correct: unitStr(r.unit) })}</li>`
            : `<li>${tf("tashkeelMissing", { unit: unitStr(r.unit) })}</li>`;
        });
        if (extra.length) html += `<li>${tf("tashkeelExtra", { units: extra.map(unitStr).join(" ") })}</li>`;
        html += "</ul>";
      }
      box.innerHTML = html;
      statusEl.textContent = "";
    } catch (e) {
      statusEl.textContent = tf("harError", { msg: e.message });
    }
    btn.disabled = false;
  };
  harRecorder.start();
  btn.textContent = t("harRecording");
  statusEl.textContent = "";
}

/* ---------- Data ----------
   The full Tanzil Uthmani text ships with the site in quran-uthmani.json
   (114 surahs / 6236 ayahs, verbatim, CC BY 3.0), so surahs and text always
   load even if the external API is unreachable. API is only a fallback. */
let localQuran = null;
async function loadLocalQuran() {
  if (localQuran) return localQuran;
  const r = await fetch("quran-uthmani.json");
  if (!r.ok) throw new Error("local quran file missing");
  localQuran = await r.json();
  return localQuran;
}
async function loadSurahs() {
  // Fast path: the small metadata file (~19 KB) populates the surah list
  // immediately; the full text (~1.6 MB) loads lazily in the background.
  try {
    const r = await fetch("surahs-meta.json");
    if (!r.ok) throw new Error("meta missing");
    surahs = (await r.json()).surahs;
  } catch (_) {
    try {
      const q = await loadLocalQuran();
      surahs = q.surahs.map(s => ({ ...s, numberOfAyahs: s.ayahs.length }));
    } catch (_) {
      const r = await fetch(API + "/surah"); const j = await r.json();
      surahs = j.data;
    }
  }
  buildSurahOptions();
  onSurahChange();
  setReady(true);
  // Prefetch the full text while the user picks a surah, so starting is instant.
  const idle = window.requestIdleCallback || (cb => setTimeout(cb, 300));
  idle(() => loadLocalQuran().catch(() => {}));
}
function setReady(ready) {
  ["startBtn", "manualBtn", "imamBtn"].forEach(id => { const b = $(id); if (b) b.disabled = !ready; });
  const sel = $("surah"); if (sel) sel.disabled = !ready;
  document.body.classList.toggle("loading", !ready);
}
function onSurahChange() {
  const s = surahs[+$("surah").value - 1]; if (!s) return;
  $("toAyah").max = s.numberOfAyahs; $("fromAyah").max = s.numberOfAyahs;
  if (+$("toAyah").value > s.numberOfAyahs) $("toAyah").value = s.numberOfAyahs;
  $("surahInfo").textContent = `${surahDisplayName(s)} — ${s.numberOfAyahs} ${t("ayah")} — ${s.revelationType === "Meccan" ? t("meccan") : t("medinan")}`;
}
async function fetchRange(surah, from, to) {
  let all;
  try {
    const q = await loadLocalQuran();
    all = q.surahs[surah - 1].ayahs;
  } catch (_) {
    const r = await fetch(`${API}/surah/${surah}/quran-uthmani`); const j = await r.json();
    all = j.data.ayahs;
  }
  let ayahs = all.filter(a => a.numberInSurah >= from && a.numberInSurah <= to).map(a => ({ ...a }));
  let basmala = null;
  if (from === 1 && surah !== 1 && surah !== 9 && ayahs.length) {
    // API prefixes the basmala (4 words) to ayah 1 text; separate it as an uncounted header.
    const t = ayahs[0].text.replace(/^﻿/, "").trim();
    if (normalize(t).startsWith(normalize(BASMALA))) {
      basmala = BASMALA;
      ayahs[0] = { ...ayahs[0], text: t.split(/\s+/).slice(4).join(" ") || t };
    }
  }
  ayahs = ayahs.map(a => ({ ...a, text: a.text.replace(/^﻿/, "").trim() }));
  return { basmala, ayahs };
}
function expectedOf(data) {
  const exp = [], ay = [];
  data.ayahs.forEach(a => a.text.split(/\s+/).filter(Boolean).forEach(w => { exp.push(w); ay.push(a.numberInSurah); }));
  return { exp, ay };
}

/* ---------- Imam live auto-correction (EXPERIMENTAL) ----------
   Mirrors the Flutter prototype: a correction is spoken ONLY for a clear error
   (skipped/substituted word) confirmed by the word that follows it. Silence
   never triggers anything (no timers). Words matching nothing near the
   current position are ignored as ambient noise. */
let imam = null;
function imamInit(expWords) {
  imam = {
    raw: expWords, norm: expWords.map(normalize), pos: 0,
    pend: null,           // { need: index expected next to confirm, missed: [raw words], resume: index }
    corrections: [], lastCorr: 0
  };
}
function nearMatch(a, b) { return a === b || (a.length >= 4 && lev(a, b) <= 1); }
function imamSpeak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text); u.lang = "ar-SA"; u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch (_) {}
}
function imamCorrect(missedRaw) {
  const now = Date.now();
  if (now - imam.lastCorr < 4000) return;    // cooldown: never interrupt twice in a row
  imam.lastCorr = now;
  const text = missedRaw.join(" ");
  imam.corrections.push(text);
  imamSpeak(text);
  const el = $("liveInfo");
  if (el) el.textContent = `${tf("correctionsSoFar", { n: imam.corrections.length })} — ${tf("lastCorrection", { text })}`;
}
function imamWord(wRaw) {
  if (!imam) return;
  const w = normalize(wRaw); if (!w) return;
  const { norm, pos } = imam;
  // A pending error is confirmed only if this word matches what should follow the gap.
  if (imam.pend) {
    const p = imam.pend; imam.pend = null;
    if (p.need < norm.length && nearMatch(w, norm[p.need])) {
      imamCorrect(p.missed);
      imam.pos = p.need + 1;
      return;
    }
    if (pos < norm.length && nearMatch(w, norm[pos])) { imam.pos = pos + 1; return; }  // self-corrected
    // otherwise: treat as noise and fall through to normal processing
  }
  if (pos >= norm.length) return;
  if (nearMatch(w, norm[pos])) { imam.pos = pos + 1; return; }
  // Skipped ahead? word matches an expected word within the next 6.
  for (let k = pos + 1; k < Math.min(pos + 7, norm.length); k++) {
    if (nearMatch(w, norm[k])) {
      if (k === norm.length - 1) {
        // He already said the final word, so the skip is proven; no next word will come.
        imamCorrect(imam.raw.slice(pos, k));
        imam.pos = k + 1;
      } else {
        imam.pend = { need: k + 1, missed: imam.raw.slice(pos, k) };
        imam.pos = k;   // wait for confirmation before correcting
      }
      return;
    }
  }
  // Unmatched word: possible substitution — pend it, confirm with the next word.
  imam.pend = { need: pos + 1, missed: [imam.raw[pos]] };
}
function imamFeed(text) { words(text).forEach(imamWord); }

/* ---------- Speech recognition ---------- */
function srSupported() { return "SpeechRecognition" in window || "webkitSpeechRecognition" in window; }
async function startRecitation(imam) {
  if (starting || recognition) return;             // already starting or reciting
  if (Date.now() - lastStopAt < 1200) return;      // ignore taps right after a stop
  starting = true;
  imamMode = !!imam; transcript = "";
  $("setup").hidden = true; $("result").hidden = true; $("manual").hidden = true; $("reciting").hidden = false;
  $("imamNote").hidden = !imamMode;
  $("liveInfo").textContent = imamMode ? tf("correctionsSoFar", { n: 0 }) : tf("heardSoFar", { n: 0 });
  $("stopBtn").disabled = false;
  $("stopBtn").textContent = imamMode ? t("stopBtnImam") : t("stopBtn");
  startedAt = Date.now();
  timerInt = setInterval(() => {
    const s = Math.floor((Date.now() - startedAt) / 1000);
    $("timer").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }, 500);
  if (!srSupported()) {
    $("srWarn").hidden = false;
    $("srWarn").textContent = t("srWarnStart");
    stopRecitation(true); return;
  }
  if (imamMode) {
    // Live correction needs the expected words before listening starts.
    try {
      current = await fetchRange(+$("surah").value, +$("fromAyah").value, +$("toAyah").value);
      imamInit(expectedOf(current).exp);
    } catch (_) { imam = null; }
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = "ar-SA"; recognition.continuous = true; recognition.interimResults = true;
  recognition.onresult = e => {
    // e.results is cumulative for the whole session; only append finals
    // from e.resultIndex onward, otherwise earlier words repeat every event.
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) {
        // appendFinal drops words re-delivered after a recognizer restart,
        // so the transcript (and counter) never counts the same words twice.
        const added = appendFinal(e.results[i][0].transcript);
        if (imamMode && added) imamFeed(added);
      }
    }
    if (!imamMode) $("liveInfo").textContent = tf("heardSoFar", { n: words(transcript).length });
  };
  recognition.onend = () => { if (!$("reciting").hidden) { try { recognition.start(); } catch (_) {} } };
  recognition.onerror = () => {};
  try { recognition.start(); } catch (_) {}
  starting = false;
}
async function stopRecitation(silent) {
  if (stopping) return;                            // one stop only, however many taps
  stopping = true; lastStopAt = Date.now();
  const btn = $("stopBtn");
  btn.disabled = true; btn.textContent = t("stopping");
  clearInterval(timerInt);
  if (recognition) { recognition.onend = null; try { recognition.stop(); } catch (_) {} recognition = null; }
  try { speechSynthesis.cancel(); } catch (_) {}
  $("reciting").hidden = true;
  if (silent) { $("setup").hidden = false; stopping = false; starting = false; return; }
  const surah = +$("surah").value, from = +$("fromAyah").value, to = +$("toAyah").value;
  current = await fetchRange(surah, from, to);
  const { exp: expectedWords, ay: wordAyah } = expectedOf(current);
  const { status, errors } = align(expectedWords, words(transcript));
  const profile = $("profile").value;
  // Learner profile: doubtful pronunciation is guidance, not a hard error.
  const scoreOf = st => st === "correct" ? 1 : st === "doubtful" ? (profile === "learner" ? 0.8 : 0.5) : 0;
  const score = expectedWords.length ? Math.round(100 * status.reduce((a, s) => a + scoreOf(s), 0) / expectedWords.length) : 0;
  renderResult(current, expectedWords, wordAyah, status, errors, score);
  saveSession({ surah, from, to, score, transcript, date: new Date().toISOString(),
    missed: expectedWords.filter((_, i) => status[i] === "missed"),
    doubtful: expectedWords.filter((_, i) => status[i] === "doubtful"),
    errors: errors.map(e => ({ word: expectedWords[e.i], type: e.type, heard: e.heard || null, ayah: wordAyah[e.i] })),
    corrections: imamMode && imam ? imam.corrections.slice() : [] });
  stopping = false;
}
const arNum = n => n.toLocaleString(LOCALES[lang] || "ar-EG");
function renderResult(data, expWords, wordAyah, status, errors, score) {
  $("result").hidden = false; $("setup").hidden = false;
  $("score").textContent = tf("scoreText", { n: score });
  // The words exactly as heard from the reciter, shown separately from the
  // mushaf above so he can see what he actually said. Neutral display:
  // nothing here is marked as an error (errors live in the mushaf display).
  const heard = transcript.trim().split(/\s+/).filter(Boolean);
  $("heardWords").innerHTML = heard.length
    ? heard.map(w => `<span class="hw">${w}</span>`).join(" ")
    : t("heardEmpty");
  let html = data.basmala ? `<span class="basmala">${data.basmala}</span>` : "";
  let wi = 0;
  data.ayahs.forEach(a => {
    const ws = a.text.split(/\s+/).filter(Boolean);
    html += ws.map(w => `<span class="w ${status[wi++]}">${w}</span>`).join(" ");
    html += ` <span class="ayahnum">﴿${arNum(a.numberInSurah)}﴾</span> `;
  });
  $("mushaf").innerHTML = html;
  // Error-type list: نسيان / تجاوز / تبديل, with ayah numbers.
  const el = $("errorList");
  if (!errors.length) {
    el.innerHTML = `<p class="ok">${t("noErrors")}</p>`;
  } else {
    el.innerHTML = `<h3>${t("errorsTitle")}</h3><ul>` + errors.map(e => {
      const w = expWords[e.i], ay = arNum(wordAyah[e.i]);
      return e.type === "تبديل"
        ? `<li><b>${t(ERR_LABEL[e.type])}</b>: ${tf("subItem", { heard: e.heard, word: w, ayah: ay })}</li>`
        : `<li><b>${t(ERR_LABEL[e.type])}</b>: ${tf("errItem", { word: w, ayah: ay })}</li>`;
    }).join("") + "</ul>";
  }
  if (imamMode && imam && imam.corrections.length) {
    el.innerHTML += `<h3>${t("correctionsTitle")}</h3><ul>` +
      imam.corrections.map(c => `<li>${c}</li>`).join("") + "</ul>";
  }
  $("playAudio").onclick = () => playAyahs(data.ayahs.map(a => a.number));
  $("speakFeedback").onclick = () => speakFeedback(score, expWords, wordAyah, status, errors);
}
function playAyahs(globalNumbers) {
  let i = 0; const audio = new Audio();
  const next = () => { if (i >= globalNumbers.length) return; audio.src = AUDIO + globalNumbers[i++] + ".mp3"; audio.play().catch(() => {}); };
  audio.onended = next; next();
}
/* Spoken feedback: the error type and explanations are spoken in the
   user's UI language, while the Quran words themselves are always
   pronounced with an Arabic voice. Segments play one after another. */
const TTS_LANG = { ar: "ar-SA", en: "en-US", ur: "ur-PK", fr: "fr-FR", id: "id-ID", tr: "tr-TR" };
function speakSegments(segs) {
  let i = 0;
  const next = () => {
    if (i >= segs.length) return;
    const s = segs[i++];
    const u = new SpeechSynthesisUtterance(s.text);
    u.lang = s.ar ? "ar-SA" : (TTS_LANG[lang] || "ar-SA");
    u.onend = next; u.onerror = next;
    speechSynthesis.speak(u);
  };
  try { speechSynthesis.cancel(); } catch (_) {}
  next();
}
function speakFeedback(score, expWords, wordAyah, status, errors) {
  const doubtful = expWords.filter((_, i) => status[i] === "doubtful");
  const segs = [];
  if (!errors.length) {
    segs.push({ text: t("fbPerfect") });
  } else {
    segs.push({ text: tf("fbScore", { n: score }) });
    errors.slice(0, 6).forEach(e => {
      const w = expWords[e.i], ay = wordAyah[e.i];
      if (e.type === "تبديل") {
        segs.push({ text: t("fbSubPre") }, { text: w, ar: true }, { text: t("fbSubMid") }, { text: e.heard, ar: true }, { text: tf("fbAyah", { ayah: ay }) });
      } else if (e.type === "تجاوز") {
        segs.push({ text: t("fbSkippedPre") }, { text: w, ar: true }, { text: tf("fbAyah", { ayah: ay }) });
      } else {
        segs.push({ text: t("fbForgotPre") }, { text: w, ar: true }, { text: tf("fbAyah", { ayah: ay }) });
      }
    });
    if (errors.length > 6) segs.push({ text: tf("fbMore", { n: errors.length - 6 }) });
    segs.push({ text: t("fbListen") });
  }
  if (doubtful.length) segs.push({ text: tf("fbDoubtful", { n: doubtful.length }) });
  speakSegments(segs);
}

/* ---------- Manual mode ---------- */
let manualState = [];
$("manualBtn").onclick = async () => {
  $("setup").hidden = true; $("manual").hidden = false; $("manualText").hidden = true;
  current = await fetchRange(+$("surah").value, +$("fromAyah").value, +$("toAyah").value);
};
$("manualReveal").onclick = () => {
  let html = current.basmala ? `<span class="basmala">${current.basmala}</span>` : ""; manualState = [];
  current.ayahs.forEach(a => {
    html += a.text.split(/\s+/).filter(Boolean).map(w => { manualState.push("correct"); return `<span class="w correct">${w}</span>`; }).join(" ");
    html += ` <span class="ayahnum">﴿${arNum(a.numberInSurah)}﴾</span> `;
  });
  $("manualText").innerHTML = html; $("manualText").hidden = false;
  [...$("manualText").querySelectorAll(".w")].forEach((el, i) => el.onclick = () => {
    manualState[i] = manualState[i] === "correct" ? "doubtful" : manualState[i] === "doubtful" ? "missed" : "correct";
    el.className = "w " + manualState[i];
  });
};
$("manualDone").onclick = () => {
  const score = manualState.length ? Math.round(100 * manualState.reduce((a, s) => a + (s === "correct" ? 1 : s === "doubtful" ? 0.5 : 0), 0) / manualState.length) : 0;
  saveSession({ surah: +$("surah").value, from: +$("fromAyah").value, to: +$("toAyah").value, score, transcript: "(تسميع يدوي)", date: new Date().toISOString(), missed: [], doubtful: [], errors: [], corrections: [] });
  $("manual").hidden = true; $("setup").hidden = false; alert(tf("manualSaved", { n: score }));
};

/* ---------- Storage / history ---------- */
const KEY = "tasmee_sessions";
function saveSession(s) {
  const all = JSON.parse(localStorage.getItem(KEY) || "[]"); all.unshift(s);
  localStorage.setItem(KEY, JSON.stringify(all.slice(0, 200))); renderHistory();
}
function renderHistory() {
  const all = JSON.parse(localStorage.getItem(KEY) || "[]");
  $("sessions").innerHTML = all.map(s => {
    const name = surahs[s.surah - 1] ? surahDisplayName(surahs[s.surah - 1]) : s.surah;
    return `<li>${new Date(s.date).toLocaleString(LOCALES[lang] || "ar-EG")} — ${name} (${s.from}–${s.to}) — ${s.score}${t("pct")}</li>`;
  }).join("") || `<li>${t("noSessions")}</li>`;
  const bySurah = {};
  all.forEach(s => { (bySurah[s.surah] = bySurah[s.surah] || []).push(s.score); });
  $("progress").innerHTML = Object.entries(bySurah).map(([n, scores]) =>
    `<p>${tf("progressLine", { name: surahs[n - 1] ? surahDisplayName(surahs[n - 1]) : n, n: scores.length, best: Math.max(...scores) })}</p>`).join("");
}

/* ---------- Wire up ---------- */
$("surah").onchange = onSurahChange;
$("startBtn").onclick = () => startRecitation(false);
$("imamBtn").onclick = () => startRecitation(true);
let pressTimer = null;
// Normal mode: a single click stops (click is the most reliable tap event
// on mobile browsers). Imam mode keeps the deliberate long-press so prayer
// is never ended by an accidental tap.
$("stopBtn").addEventListener("click", () => { if (!imamMode) stopRecitation(false); });
$("stopBtn").addEventListener("pointerdown", () => { if (imamMode) pressTimer = setTimeout(() => stopRecitation(false), 1200); });
["pointerup", "pointercancel", "pointerleave"].forEach(ev =>
  $("stopBtn").addEventListener(ev, () => clearTimeout(pressTimer)));
$("againBtn").onclick = () => { $("result").hidden = true; window.scrollTo({ top: 0, behavior: "smooth" }); };
$("tashkeelCheck").onclick = () => runTashkeelCheck();
$("harRecord").onclick = () => harToggleRecord();
$("hfToken").value = localStorage.getItem("hf_token") || "";
$("hfToken").onchange = () => localStorage.setItem("hf_token", $("hfToken").value.trim());
$("lang").onchange = e => {
  lang = e.target.value;
  try { localStorage.setItem("tasmee_lang", lang); } catch (_) {}
  applyLang();
};
lang = (() => { try { return localStorage.getItem("tasmee_lang") || "ar"; } catch (_) { return "ar"; } })();
if (!STRINGS[lang]) lang = "ar";
$("lang").value = lang;
applyLang();
if (!srSupported()) { $("srWarn").hidden = false; $("srWarn").textContent = t("srWarnInit"); }
loadSurahs().then(renderHistory);
