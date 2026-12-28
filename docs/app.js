const STORAGE_KEY = "kal_karunga_demo_tasks_v1";

const EXAMPLES = [
  { lang: "tanglish", label: "Tanglish", text: "Naalaiku kaalaila amma ku call pannanum" },
  { lang: "hinglish", label: "Hinglish", text: "Kal subah maa ko call karna hai" },
  { lang: "tanglish", label: "Tanglish", text: "Innikku maalaila 6 manikku doctor appointment" },
  { lang: "hinglish", label: "Hinglish", text: "Aaj shaam 6:30 gym jana hai" },
  { lang: "tanglish", label: "Tanglish", text: "Naalaiku iravula 9 manikku tablet podanum" },
  { lang: "hinglish", label: "Hinglish", text: "Kal raat 8 baje bijli bill bharna hai" },
];

const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
  chhe: 6, chhah: 6, che: 6, saat: 7, sat: 7, aath: 8, ath: 8,
  nau: 9, das: 10, gyarah: 11, barah: 12,
  onnu: 1, oru: 1, rendu: 2, moonu: 3, naalu: 4, nalu: 4,
  anju: 5, aaru: 6, aru: 6, ezhu: 7, ettu: 8, ombodhu: 9,
  onbadhu: 9, pathu: 10, pathinonnu: 11, pannendu: 12,
};

const TANGLISH_HINTS = /\b(naalaikku|naalaiku|nalaikku|nalaiku|naalai|nalai|innikku|inikku|innaikku|indru|kaalai|kaalaila|kalai|kalaila|saayangaalam|sayangaalam|maalai|maalaila|malai|malaila|iravu|iravula|manikku|maniku|mani|pannanum|podanum|poganum|vaanganum|sollanum|paakkanum|amma|appa|enna|inga|anga|illa|illai|ippo)\b/i;
const HINGLISH_HINTS = /\b(kal|aaj|aj|subah|suba|shaam|sham|raat|rat|raatri|baje|karna|karni|jana|jaana|lena|dena|bharna|padhna|dekhna|bolna|hai|hain|nahi|nahin|maa|papa|bhai|yaar|abhi)\b/i;

const NEGATED_TOMORROW = /\b(?:kal|naalaikku|naalaiku|nalaikku|nalaiku|tomorrow)\s+(?:nahi|nahin|na|illa|illai|not)\b/gi;
const TOMORROW_WORDS = /\b(?:tomorrow|tmrw|tmr|kal|naalaikku|nalaikku|naalaiku|nalaiku|naalai|nalai)\b/i;
const TODAY_WORDS = /\b(?:today|aaj|aj|innikku|inikku|innaikku|indru)\b/i;
const MORNING_WORDS = /\b(?:morning|subah|suba|kaalai|kaalaila|kalai|kalaila)\b/i;
const EVENING_WORDS = /\b(?:evening|shaam|sham|saayangaalam|sayangaalam|saayangalam|maalai|maalaila|malai|malaila)\b/i;
const NIGHT_WORDS = /\b(?:night|raat|rat|raatri|iravu|iravula)\b/i;

const TIME_MARKER_SOURCE = "(?:am|pm|a\\.m\\.|p\\.m\\.|baje|bj|manikku|maniku|mani)";
const DIGIT_COLON_TIME = /(?<!\d)(\d{1,2})\s*[:.]\s*(\d{2})(?:\s*(am|pm|a\.m\.|p\.m\.))?(?!\d)/i;
const DIGIT_MARKER_TIME = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(${TIME_MARKER_SOURCE})\\b`, "i");
const WORD_NAMES_ALT = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length).join("|");
const WORD_MARKER_TIME = new RegExp(`\\b(${WORD_NAMES_ALT})\\s*(${TIME_MARKER_SOURCE})\\b`, "i");

const exampleChips = document.getElementById("exampleChips");
const taskForm = document.getElementById("taskForm");
const taskText = document.getElementById("taskText");
const charCount = document.getElementById("charCount");
const dueAt = document.getElementById("dueAt");
const reminderLanguage = document.getElementById("reminderLanguage");
const heardBox = document.getElementById("heardBox");
const heardPhrase = document.getElementById("heardPhrase");
const heardDetail = document.getElementById("heardDetail");
const statusBox = document.getElementById("statusBox");
const taskList = document.getElementById("taskList");
const taskCount = document.getElementById("taskCount");
const clearDoneBtn = document.getElementById("clearDoneBtn");
const statActive = document.getElementById("statActive");
const statDue = document.getElementById("statDue");
const statDuePill = document.getElementById("statDuePill");
const statDone = document.getElementById("statDone");

const pageLoadedAt = Date.now();
const spokenKeys = new Set();

let tasks = [];
let userPickedStyle = false;
let speakingTaskId = null;
let previewTimer = null;

function createSvgIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");

  const addPath = (d) => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  };
  const addCircle = (cx, cy, r) => {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", cx);
    c.setAttribute("cy", cy);
    c.setAttribute("r", r);
    svg.appendChild(c);
  };
  const addPoly = (pts) => {
    const p = document.createElementNS(ns, "polygon");
    p.setAttribute("points", pts);
    svg.appendChild(p);
  };

  if (kind === "clock") {
    addCircle("12", "12", "9");
    addPath("M12 7v5l3 2");
  } else if (kind === "speaker") {
    addPoly("11 5 6 9 2 9 2 15 6 15 11 19 11 5");
    addPath("M15.5 8.5a5 5 0 0 1 0 7");
    addPath("M18.8 5.2a9.5 9.5 0 0 1 0 13.6");
  } else if (kind === "stop") {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "6");
    rect.setAttribute("y", "6");
    rect.setAttribute("width", "12");
    rect.setAttribute("height", "12");
    rect.setAttribute("rx", "2");
    svg.appendChild(rect);
  } else if (kind === "check") {
    addPath("M20 6 9 17l-5-5");
  } else if (kind === "info") {
    addCircle("12", "12", "9");
    addPath("M12 16v-4");
    addPath("M12 8h.01");
  } else if (kind === "error") {
    addCircle("12", "12", "9");
    addPath("m15 9-6 6");
    addPath("m9 9 6 6");
  } else if (kind === "bell") {
    addPath("M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9");
    addPath("M13.73 21a2 2 0 0 1-3.46 0");
  }
  return svg;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function dueKey(task) {
  return `${task.id}|${task.dueAt}`;
}

function updateCharCount() {
  charCount.textContent = `${taskText.value.length}/300`;
}

function toLocalInputValue(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultDueDate() {
  const d = new Date(Date.now() + 30 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  return d;
}

function parseDueMs(iso) {
  if (!iso) return NaN;
  return new Date(iso).getTime();
}

function formatDueDisplay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();
  const timeText = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `today at ${timeText}`;
  if (isTomorrow) return `tomorrow at ${timeText}`;
  const dateText = d.toLocaleDateString([], { day: "numeric", month: "short" });
  return `${dateText} at ${timeText}`;
}

function detectLanguageStyle(text) {
  if (!text || !text.trim()) return null;
  if (TANGLISH_HINTS.test(text) || /[\u0b80-\u0bff]/.test(text)) return "tanglish";
  if (HINGLISH_HINTS.test(text) || /[\u0900-\u097f]/.test(text)) return "hinglish";
  return null;
}

function parseClockTime(text) {
  let match = DIGIT_COLON_TIME.exec(text);
  if (match) {
    const hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    const rawAmpm = (match[3] || "").toLowerCase().replace(/\./g, "");
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return {
        hour,
        minute,
        ampm: rawAmpm === "am" || rawAmpm === "pm" ? rawAmpm : null,
        phrase: match[0].trim(),
      };
    }
  }

  match = DIGIT_MARKER_TIME.exec(text);
  if (match) {
    const hour = parseInt(match[1], 10);
    const marker = match[2].toLowerCase().replace(/\./g, "");
    if (hour >= 0 && hour <= 23) {
      return {
        hour,
        minute: 0,
        ampm: marker === "am" || marker === "pm" ? marker : null,
        phrase: match[0].trim(),
      };
    }
  }

  match = WORD_MARKER_TIME.exec(text);
  if (match) {
    const word = match[1].toLowerCase();
    const marker = match[2].toLowerCase().replace(/\./g, "");
    const hour = NUMBER_WORDS[word];
    if (hour !== undefined) {
      return {
        hour,
        minute: 0,
        ampm: marker === "am" || marker === "pm" ? marker : null,
        phrase: match[0].trim(),
      };
    }
  }

  return null;
}

function applyPeriodToHour(hour, ampm, period) {
  if (ampm === "am") return hour === 12 ? 0 : hour;
  if (ampm === "pm") return hour === 12 ? 12 : hour + 12;
  if (hour >= 13 || hour === 0) return hour;
  if (period === "morning") return hour === 12 ? 12 : hour;
  if (period === "evening") return hour === 12 ? 12 : hour + 12;
  if (period === "night") {
    if (hour >= 5 && hour <= 11) return hour + 12;
    return hour === 12 ? 0 : hour;
  }
  if (hour >= 1 && hour <= 7) return hour + 12;
  return hour;
}

function parseTimeWords(text) {
  const cleaned = (text || "").trim();
  if (!cleaned) return { found: false };

  const now = new Date();
  now.setSeconds(0, 0);

  const cleanedForDay = cleaned.replace(NEGATED_TOMORROW, " ");
  let dayKind = null;
  let dayPhrase = "";
  const mTmr = TOMORROW_WORDS.exec(cleanedForDay);
  const mTod = TODAY_WORDS.exec(cleanedForDay);
  if (mTmr) {
    dayKind = "tomorrow";
    dayPhrase = mTmr[0].trim();
  } else if (mTod) {
    dayKind = "today";
    dayPhrase = mTod[0].trim();
  }

  let period = null;
  let periodPhrase = "";
  const mMor = MORNING_WORDS.exec(cleaned);
  const mEve = EVENING_WORDS.exec(cleaned);
  const mNig = NIGHT_WORDS.exec(cleaned);
  if (mMor) {
    period = "morning";
    periodPhrase = mMor[0].trim();
  } else if (mEve) {
    period = "evening";
    periodPhrase = mEve[0].trim();
  } else if (mNig) {
    period = "night";
    periodPhrase = mNig[0].trim();
  }

  const clock = parseClockTime(cleaned);
  if (!dayKind && !period && !clock) {
    return { found: false };
  }

  let hour = 9;
  let minute = 0;
  let clockPhrase = "";
  if (clock) {
    hour = applyPeriodToHour(clock.hour, clock.ampm, period);
    minute = clock.minute;
    clockPhrase = clock.phrase;
  } else if (period === "evening") {
    hour = 18;
  } else if (period === "night") {
    hour = 21;
  }

  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  if (dayKind === "tomorrow") {
    target.setDate(target.getDate() + 1);
  }

  let movedToTomorrow = false;
  let passedToday = false;
  if (target.getTime() <= now.getTime()) {
    if (!dayKind) {
      target.setDate(target.getDate() + 1);
      movedToTomorrow = true;
    } else if (dayKind === "today") {
      passedToday = true;
    }
  }

  const heardParts = [dayPhrase, periodPhrase, clockPhrase].filter(Boolean);
  return {
    found: true,
    dueAt: toLocalInputValue(target),
    heardTime: heardParts.join(" "),
    movedToTomorrow,
    passedToday,
  };
}

function buildReminderWords(text, dueIso, style) {
  const cleanText = (text || "").trim();
  const dueLabel = formatDueDisplay(dueIso);
  if (style === "tanglish") {
    return `Naalaiku illa, ippo pannanum! ${cleanText}, due ${dueLabel}. Start pannunga!`;
  }
  return `Arre yaar, kal nahi, abhi karna hai! ${cleanText}, due ${dueLabel}. Chalo shuru karo!`;
}

function showStatus(message, kind = "info") {
  statusBox.textContent = "";
  const icon = createSvgIcon(kind === "ok" ? "check" : kind === "error" ? "error" : "info");
  icon.classList.add("status-icon");
  const msgSpan = document.createElement("span");
  msgSpan.textContent = message;
  statusBox.appendChild(icon);
  statusBox.appendChild(msgSpan);
  statusBox.className = `status show ${kind}`;
}

function updateActiveChip(currentText) {
  const normalized = currentText.trim().toLowerCase();
  exampleChips.querySelectorAll(".chip").forEach((btn) => {
    const isMatch = normalized.length > 0 && btn.dataset.text.trim().toLowerCase() === normalized;
    btn.classList.toggle("is-active", isMatch);
    btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
  });
}

function updateHeardPreview(options = {}) {
  const raw = taskText.value.trim();
  updateActiveChip(raw);
  updateCharCount();

  if (!raw) {
    heardBox.classList.remove("is-detected");
    heardPhrase.textContent = "Pick an example or type a task above.";
    heardDetail.textContent = "Your words and the spotted time show up here before you save.";
    return;
  }

  const detectedStyle = detectLanguageStyle(raw);
  if (detectedStyle && (!userPickedStyle || options.forceStyle)) {
    reminderLanguage.value = detectedStyle;
  }

  const styleName = reminderLanguage.value === "tanglish" ? "Tanglish" : "Hinglish";
  const parsed = parseTimeWords(raw);
  heardPhrase.textContent = `"${raw}"`;

  if (parsed.found) {
    heardBox.classList.add("is-detected");
    if (options.updateDue !== false) {
      dueAt.value = parsed.dueAt;
    }
    const dueLabel = formatDueDisplay(dueAt.value);
    if (parsed.passedToday) {
      heardDetail.textContent = `${styleName}. Spotted "${parsed.heardTime}". That time passed today, so you can pick a new time below.`;
    } else if (parsed.movedToTomorrow) {
      heardDetail.textContent = `${styleName}. Spotted "${parsed.heardTime}". That time passed today, so I set ${dueLabel}.`;
    } else {
      heardDetail.textContent = `${styleName}. Spotted "${parsed.heardTime}". Reminder set for ${dueLabel}.`;
    }
  } else {
    heardBox.classList.remove("is-detected");
    const dueLabel = formatDueDisplay(dueAt.value);
    heardDetail.textContent = `${styleName}. No time words spotted yet. Reminder stays at ${dueLabel}.`;
  }
}

function renderExamples() {
  exampleChips.textContent = "";
  for (const item of EXAMPLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.dataset.text = item.text;
    btn.dataset.lang = item.lang;
    btn.setAttribute("aria-pressed", "false");

    const langSpan = document.createElement("span");
    langSpan.className = "chip-lang";
    langSpan.textContent = item.label;

    const textSpan = document.createElement("span");
    textSpan.className = "chip-text";
    textSpan.textContent = item.text;

    btn.appendChild(langSpan);
    btn.appendChild(textSpan);
    btn.addEventListener("click", () => {
      taskText.value = item.text;
      reminderLanguage.value = item.lang;
      userPickedStyle = false;
      updateHeardPreview({ updateDue: true, forceStyle: true });
      showStatus(
        `Loaded "${item.text}". Check the spotted time and tap Save task and hear reminder.`,
        "info"
      );
      taskText.focus();
    });

    exampleChips.appendChild(btn);
  }
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    showStatus("Your browser blocked saving tasks on this page.", "error");
  }
}

function pickBrowserVoice(langCode) {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const prefix = langCode.split("-")[0].toLowerCase();
  return (
    voices.find((v) => v.lang && v.lang.toLowerCase() === langCode.toLowerCase()) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in") ||
    voices.find((v) => v.default) ||
    voices[0]
  );
}

function stopSpeech() {
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser cancel quirk
    }
  }
  speakingTaskId = null;
}

function speakReminder(task, options = {}) {
  const isAuto = Boolean(options.auto);
  if (!isAuto && speakingTaskId === task.id) {
    stopSpeech();
    renderTasks();
    showStatus("Playback stopped.", "info");
    return;
  }

  const textToSpeak = buildReminderWords(task.text, task.dueAt, task.style);
  const langCode = task.style === "tanglish" ? "ta-IN" : "hi-IN";

  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    showStatus(
      `Browser voice is not available here. Reminder words: "${textToSpeak}"`,
      "info"
    );
    return;
  }

  stopSpeech();
  speakingTaskId = task.id;
  renderTasks();

  const utterance = new SpeechSynthesisUtterance(textToSpeak);
  const voice = pickBrowserVoice(langCode);
  utterance.lang = voice && voice.lang ? voice.lang : langCode;
  if (voice) utterance.voice = voice;
  utterance.rate = 0.98;

  utterance.onend = () => {
    if (speakingTaskId === task.id) {
      speakingTaskId = null;
      renderTasks();
    }
  };

  utterance.onerror = (event) => {
    const reason = event && event.error ? event.error : "";
    if (speakingTaskId === task.id) {
      speakingTaskId = null;
      renderTasks();
    }
    if (reason !== "canceled" && reason !== "interrupted") {
      showStatus(
        `Your browser could not play voice right now. Reminder words: "${textToSpeak}"`,
        "info"
      );
    }
  };

  try {
    window.speechSynthesis.speak(utterance);
    showStatus(
      isAuto
        ? `Time is up! Speaking reminder: "${textToSpeak}"`
        : `Speaking with browser voice: "${textToSpeak}"`,
      "ok"
    );
  } catch {
    speakingTaskId = null;
    renderTasks();
    showStatus(
      `Your browser could not play voice right now. Reminder words: "${textToSpeak}"`,
      "info"
    );
  }
}

function snoozeTask(taskId) {
  const target = tasks.find((t) => t.id === taskId);
  if (!target) return;

  const currentMs = parseDueMs(target.dueAt);
  const nowMs = Date.now();
  const baseMs = Number.isNaN(currentMs) ? nowMs : Math.max(currentMs, nowMs);
  const nextDate = new Date(baseMs + 10 * 60 * 1000);
  nextDate.setSeconds(0, 0);

  target.dueAt = toLocalInputValue(nextDate);
  target.done = false;
  target.snoozeCount = Number(target.snoozeCount || 0) + 1;
  target.reminderText = buildReminderWords(target.text, target.dueAt, target.style);

  saveTasks();
  renderTasks();
  showStatus(`Snoozed. New reminder time is ${formatDueDisplay(target.dueAt)}.`, "ok");
}

function toggleDoneTask(taskId) {
  const target = tasks.find((t) => t.id === taskId);
  if (!target) return;

  target.done = !target.done;
  if (target.done && speakingTaskId === taskId) {
    stopSpeech();
  }
  saveTasks();
  renderTasks();
  showStatus(
    target.done ? "Marked done. Nice work." : "Task moved back to active.",
    "ok"
  );
}

function removeTask(taskId) {
  if (speakingTaskId === taskId) {
    stopSpeech();
  }
  tasks = tasks.filter((t) => t.id !== taskId);
  saveTasks();
  renderTasks();
  showStatus("Task removed from this browser.", "info");
}

function checkDueTasks() {
  const now = Date.now();
  let needsRerender = false;
  let toSpeak = null;

  for (const task of tasks) {
    if (task.done) continue;
    const dueMs = parseDueMs(task.dueAt);
    if (Number.isNaN(dueMs) || dueMs > now) continue;

    needsRerender = true;
    const key = dueKey(task);
    const recentEnough = dueMs >= pageLoadedAt - 60 * 1000;
    if (recentEnough && !spokenKeys.has(key) && !toSpeak) {
      spokenKeys.add(key);
      toSpeak = task;
    }
  }

  if (needsRerender) {
    renderTasks();
  }
  if (toSpeak) {
    speakReminder(toSpeak, { auto: true });
  }
}

function renderTasks() {
  const now = Date.now();
  taskList.textContent = "";

  let activeCount = 0;
  let dueCount = 0;
  let doneCount = 0;
  for (const t of tasks) {
    if (t.done) {
      doneCount += 1;
    } else {
      activeCount += 1;
      const dMs = parseDueMs(t.dueAt);
      if (!Number.isNaN(dMs) && dMs <= now) dueCount += 1;
    }
  }

  taskCount.textContent = tasks.length === 1 ? "1 saved" : `${tasks.length} saved`;
  statActive.textContent = String(activeCount);
  statDone.textContent = String(doneCount);
  statDue.textContent = String(dueCount);
  statDuePill.hidden = dueCount === 0;
  statDuePill.classList.toggle("is-due-stat", dueCount > 0);
  clearDoneBtn.hidden = doneCount === 0;

  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "empty";

    const iconBox = document.createElement("div");
    iconBox.className = "empty-icon";
    iconBox.appendChild(createSvgIcon("bell"));
    empty.appendChild(iconBox);

    const p = document.createElement("p");
    p.className = "empty-text";
    p.textContent =
      "No tasks saved yet. Pick an example above and save it to try Hear reminder, Snooze, and Done.";
    empty.appendChild(p);

    taskList.appendChild(empty);
    return;
  }

  const ordered = [...tasks].sort((a, b) => {
    if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
    return parseDueMs(a.dueAt) - parseDueMs(b.dueAt);
  });

  for (const task of ordered) {
    const dueMs = parseDueMs(task.dueAt);
    const isDue = !task.done && !Number.isNaN(dueMs) && dueMs <= now;
    const styleLabel = task.style === "tanglish" ? "Tanglish" : "Hinglish";
    const reminderText = buildReminderWords(task.text, task.dueAt, task.style);
    const isSpeaking = speakingTaskId === task.id;

    const card = document.createElement("article");
    card.className = "task";
    if (task.done) card.classList.add("is-done");
    else if (isDue) card.classList.add("is-due");
    card.dataset.taskId = task.id;

    const top = document.createElement("div");
    top.className = "task-top";

    const title = document.createElement("div");
    title.className = "task-text";
    title.textContent = task.text;
    top.appendChild(title);

    const badge = document.createElement("span");
    if (task.done) {
      badge.className = "badge badge-done";
      badge.textContent = "Done";
    } else if (isDue) {
      badge.className = "badge badge-due";
      badge.textContent = "Time is up";
    } else {
      badge.className = "badge badge-upcoming";
      badge.textContent = "Scheduled";
    }
    top.appendChild(badge);
    card.appendChild(top);

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const dueChip = document.createElement("span");
    dueChip.className = "meta-chip";
    dueChip.appendChild(createSvgIcon("clock"));
    const dueSpan = document.createElement("span");
    dueSpan.textContent = `Reminder for ${formatDueDisplay(task.dueAt)}`;
    dueChip.appendChild(dueSpan);
    meta.appendChild(dueChip);

    const langChip = document.createElement("span");
    langChip.className = "meta-lang";
    langChip.textContent = styleLabel;
    meta.appendChild(langChip);

    if (task.snoozeCount > 0) {
      const snoozeChip = document.createElement("span");
      snoozeChip.className = "meta-snooze";
      snoozeChip.textContent = `Snoozed ${task.snoozeCount}x`;
      meta.appendChild(snoozeChip);
    }

    card.appendChild(meta);

    const reminderBox = document.createElement("div");
    reminderBox.className = "reminder-box";
    const reminderLabel = document.createElement("div");
    reminderLabel.className = "reminder-box-label";
    reminderLabel.textContent = "Reminder words";
    const reminderWords = document.createElement("div");
    reminderWords.className = "reminder-words";
    reminderWords.textContent = reminderText;
    reminderBox.appendChild(reminderLabel);
    reminderBox.appendChild(reminderWords);
    card.appendChild(reminderBox);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.className = isSpeaking ? "btn-speak is-speaking" : "btn-speak";
    speakBtn.appendChild(createSvgIcon(isSpeaking ? "stop" : "speaker"));
    const speakLabel = document.createElement("span");
    speakLabel.textContent = isSpeaking ? "Stop" : "Hear reminder";
    speakBtn.appendChild(speakLabel);
    speakBtn.addEventListener("click", () => speakReminder(task));
    actions.appendChild(speakBtn);

    if (!task.done) {
      const snoozeBtn = document.createElement("button");
      snoozeBtn.type = "button";
      snoozeBtn.className = "btn-snooze";
      snoozeBtn.appendChild(createSvgIcon("clock"));
      const snoozeLabel = document.createElement("span");
      snoozeLabel.textContent = "Snooze 10 min";
      snoozeBtn.appendChild(snoozeLabel);
      snoozeBtn.addEventListener("click", () => snoozeTask(task.id));
      actions.appendChild(snoozeBtn);

      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn-done";
      doneBtn.appendChild(createSvgIcon("check"));
      const doneLabel = document.createElement("span");
      doneLabel.textContent = "Done";
      doneBtn.appendChild(doneLabel);
      doneBtn.addEventListener("click", () => toggleDoneTask(task.id));
      actions.appendChild(doneBtn);
    } else {
      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "btn-snooze";
      undoBtn.textContent = "Reopen";
      undoBtn.addEventListener("click", () => toggleDoneTask(task.id));
      actions.appendChild(undoBtn);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", () => removeTask(task.id));
      actions.appendChild(removeBtn);
    }

    card.appendChild(actions);
    taskList.appendChild(card);
  }
}

taskText.addEventListener("input", () => {
  updateCharCount();
  updateActiveChip(taskText.value);
  if (previewTimer) clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    updateHeardPreview({ updateDue: true });
  }, 120);
});

reminderLanguage.addEventListener("change", () => {
  userPickedStyle = true;
  updateHeardPreview({ updateDue: false });
});

dueAt.addEventListener("change", () => {
  updateHeardPreview({ updateDue: false });
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskText.value.trim();
  if (!text) {
    showStatus("Pick an example or type a task first.", "error");
    taskText.focus();
    return;
  }
  if (!dueAt.value) {
    showStatus("Pick a reminder time first.", "error");
    dueAt.focus();
    return;
  }

  const style = reminderLanguage.value === "tanglish" ? "tanglish" : "hinglish";
  const newTask = {
    id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    text,
    dueAt: dueAt.value,
    style,
    done: false,
    snoozeCount: 0,
    createdAt: new Date().toISOString(),
  };
  newTask.reminderText = buildReminderWords(newTask.text, newTask.dueAt, newTask.style);
  const dueMs = parseDueMs(newTask.dueAt);
  if (!Number.isNaN(dueMs) && dueMs <= Date.now()) {
    spokenKeys.add(dueKey(newTask));
  }

  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
  speakReminder(newTask);

  taskText.value = "";
  userPickedStyle = false;
  dueAt.value = toLocalInputValue(defaultDueDate());
  updateHeardPreview({ updateDue: false });
});

clearDoneBtn.addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  renderTasks();
  showStatus("Cleared completed tasks.", "info");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && speakingTaskId !== null) {
    stopSpeech();
    renderTasks();
    showStatus("Playback stopped.", "info");
  }
});

function init() {
  renderExamples();
  updateCharCount();
  dueAt.value = toLocalInputValue(defaultDueDate());
  tasks = loadTasks();
  renderTasks();
  checkDueTasks();
  setInterval(checkDueTasks, 3000);
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
  }
}

init();
