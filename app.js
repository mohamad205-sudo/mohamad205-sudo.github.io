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
  $("surah").innerHTML = surahs.map(s =>
    `<option value="${s.number}">${s.number}. ${s.name} — ${s.englishName} (${s.numberOfAyahs} آية)</option>`).join("");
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
  $("surahInfo").textContent = `${s.name} — ${s.englishName} (${s.englishNameTranslation}) — ${s.numberOfAyahs} آية — ${s.revelationType === "Meccan" ? "مكية" : "مدنية"}`;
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
  if (el) el.textContent = `تصحيحات أثناء القراءة: ${imam.corrections.length} — آخر تصحيح: ${text}`;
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
  $("liveInfo").textContent = imamMode ? "تصحيحات أثناء القراءة: 0" : "سمعت حتى الآن: 0 كلمة";
  $("stopBtn").disabled = false;
  $("stopBtn").textContent = imamMode ? "⏹️ إنهاء الوضع وعرض التقرير (اضغط مطولاً)" : "⏹️ إيقاف وعرض النتيجة";
  startedAt = Date.now();
  timerInt = setInterval(() => {
    const s = Math.floor((Date.now() - startedAt) / 1000);
    $("timer").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }, 500);
  if (!srSupported()) {
    $("srWarn").hidden = false;
    $("srWarn").textContent = "متصفحك لا يدعم التعرف على الصوت. جرّب Chrome أو Edge، أو استخدم التسميع اليدوي.";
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
    if (!imamMode) $("liveInfo").textContent = `سمعت حتى الآن: ${words(transcript).length} كلمة`;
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
  btn.disabled = true; btn.textContent = "جاري الإيقاف…";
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
const arNum = n => n.toLocaleString("ar-EG");
function renderResult(data, expWords, wordAyah, status, errors, score) {
  $("result").hidden = false; $("setup").hidden = false;
  $("score").textContent = `نتيجتك: ${score}٪`;
  // The words exactly as heard from the reciter, shown separately from the
  // mushaf above so he can see what he actually said. Neutral display:
  // nothing here is marked as an error (errors live in the mushaf display).
  const heard = transcript.trim().split(/\s+/).filter(Boolean);
  $("heardWords").innerHTML = heard.length
    ? heard.map(w => `<span class="hw">${w}</span>`).join(" ")
    : "(لم يُسمع نص — جرّب تقرب من الميكروفون)";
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
    el.innerHTML = `<p class="ok">لا توجد أخطاء واضحة. الكلمات الصفراء (إن وجدت) مشكوك في سماعها فقط.</p>`;
  } else {
    el.innerHTML = "<h3>أخطاؤك ونوع كل خطأ</h3><ul>" + errors.map(e => {
      const w = expWords[e.i], ay = arNum(wordAyah[e.i]);
      return e.type === "تبديل"
        ? `<li><b>تبديل</b>: قلت «${e.heard}» مكان «${w}» — آية ${ay}</li>`
        : `<li><b>${e.type}</b>: «${w}» — آية ${ay}</li>`;
    }).join("") + "</ul>";
  }
  if (imamMode && imam && imam.corrections.length) {
    el.innerHTML += `<h3>تصحيحات تمت أثناء القراءة</h3><ul>` +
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
function speakFeedback(score, expWords, wordAyah, status, errors) {
  const doubtful = expWords.filter((_, i) => status[i] === "doubtful");
  let text;
  if (!errors.length) {
    text = "قراءتك صحيحة، أحسنت. واصل المراجعة.";
  } else {
    const parts = errors.slice(0, 6).map(e => {
      const w = expWords[e.i], ay = wordAyah[e.i];
      if (e.type === "تبديل") return `بدّلت كلمة ${w} فقلت ${e.heard} في الآية ${ay}`;
      if (e.type === "تجاوز") return `تجاوزت كلمة ${w} في الآية ${ay}`;
      return `نسيت كلمة ${w} في الآية ${ay}`;
    });
    text = `نتيجتك ${score} بالمئة. ${parts.join(". ")}.`;
    if (errors.length > 6) text += ` وهناك ${errors.length - 6} أخطاء أخرى في القائمة.`;
    text += " اسمع التلاوة الصحيحة وكرر.";
  }
  if (doubtful.length) text += ` وفيه ${doubtful.length} كلمات مشكوك في سماعها، راجعها مع شيخ.`;
  const u = new SpeechSynthesisUtterance(text); u.lang = "ar-SA"; speechSynthesis.speak(u);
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
  $("manual").hidden = true; $("setup").hidden = false; alert("اتحفظت نتيجتك: " + score + "٪");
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
    const name = surahs[s.surah - 1] ? surahs[s.surah - 1].name : s.surah;
    return `<li>${new Date(s.date).toLocaleString("ar-EG")} — ${name} (${s.from}–${s.to}) — ${s.score}٪</li>`;
  }).join("") || "<li>لا جلسات بعد</li>";
  const bySurah = {};
  all.forEach(s => { (bySurah[s.surah] = bySurah[s.surah] || []).push(s.score); });
  $("progress").innerHTML = Object.entries(bySurah).map(([n, scores]) =>
    `<p>${surahs[n - 1] ? surahs[n - 1].name : n}: ${scores.length} جلسة، الأفضل ${Math.max(...scores)}٪</p>`).join("");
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
$("lang").onchange = e => {
  const en = e.target.value === "en";
  document.documentElement.lang = en ? "en" : "ar"; document.documentElement.dir = en ? "ltr" : "rtl";
};
if (!srSupported()) { $("srWarn").hidden = false; $("srWarn").textContent = "تنبيه: متصفحك لا يدعم التعرف على الصوت (جرّب Chrome أو Edge). التسميع اليدوي متاح."; }
loadSurahs().then(renderHistory);
