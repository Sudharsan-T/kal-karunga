const recordBtn = document.getElementById("recordBtn");
const recordLabel = document.getElementById("recordLabel");
const recHint = document.getElementById("recHint");
const recTimer = document.getElementById("recTimer");
const voicePanel = document.getElementById("voicePanel");
const quickChips = document.getElementById("quickChips");
const taskForm = document.getElementById("taskForm");
const taskText = document.getElementById("taskText");
const charCount = document.getElementById("charCount");
const dueAt = document.getElementById("dueAt");
const reminderLanguage = document.getElementById("reminderLanguage");
const saveBtn = document.getElementById("saveBtn");
const saveLabel = document.getElementById("saveLabel");
const timeHint = document.getElementById("timeHint");
const timeHintText = document.getElementById("timeHintText");
const statusBox = document.getElementById("statusBox");
const taskList = document.getElementById("taskList");
const keyBanner = document.getElementById("keyBanner");
const configPill = document.getElementById("configPill");
const configPillText = document.getElementById("configPillText");
const navTaskCount = document.getElementById("navTaskCount");
const statActive = document.getElementById("statActive");
const statDue = document.getElementById("statDue");
const statDuePill = document.getElementById("statDuePill");
const statDone = document.getElementById("statDone");

const DEFAULT_REC_HINT =
  "Try Tanglish: naalaiku kaalaila amma ku call pannanum. Try Hinglish: kal subah maa ko call karna hai.";

const QUICK_EXAMPLES = [
  { lang: "tanglish", label: "Tanglish", text: "Naalaiku kaalaila amma ku call pannanum" },
  { lang: "hinglish", label: "Hinglish", text: "Kal shaam 6 baje gym jana hai" },
  { lang: "ta", label: "Tamil", text: "Innikku maalaila doctor appointment" },
  { lang: "hi", label: "Hindi", text: "Kal raat 9 baje bill bharna hai" },
];

const pageLoadedAt = Date.now();
const spokenKeys = new Set();
const blockedReminders = new Map();
const busyTaskActions = new Set();

let currentTasks = [];
let sarvamConfigured = true;
let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let timerInterval = null;
let recordStartMs = 0;
let activeAudio = null;
let activeAudioUrl = null;
let activeAudioTaskId = null;
let loadingAudioTaskId = null;
let parseTimer = null;
let parseSeq = 0;
let userPickedLanguage = false;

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

function dueKey(task) {
  return `${task.id}|${task.due_at}`;
}

function parseLocalDueMs(iso) {
  if (!iso) return NaN;
  return new Date(iso).getTime();
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function formatDueIso(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function updateCharCount() {
  charCount.textContent = `${taskText.value.length}/300`;
}

function updateActiveQuickChip() {
  if (!quickChips) return;
  const normalized = taskText.value.trim().toLowerCase();
  quickChips.querySelectorAll(".chip").forEach((btn) => {
    const active = normalized.length > 0 && btn.dataset.text.trim().toLowerCase() === normalized;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function renderQuickChips() {
  if (!quickChips) return;
  quickChips.textContent = "";
  for (const item of QUICK_EXAMPLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.dataset.text = item.text;
    btn.setAttribute("aria-pressed", "false");

    const langSpan = document.createElement("span");
    langSpan.className = "chip-lang";
    langSpan.textContent = item.label;

    const textSpan = document.createElement("span");
    textSpan.className = "chip-text";
    textSpan.textContent = item.text;

    btn.appendChild(langSpan);
    btn.appendChild(textSpan);
    btn.addEventListener("click", async () => {
      taskText.value = item.text;
      if (!userPickedLanguage) {
        reminderLanguage.value = item.lang;
      }
      updateCharCount();
      updateActiveQuickChip();
      await detectTimeWords(item.text);
      showStatus("Phrase loaded. Adjust time or language, then tap Save & Play Nudge.", "info");
      taskText.focus();
    });
    quickChips.appendChild(btn);
  }
}

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
    return String(a.due_at || "").localeCompare(String(b.due_at || ""));
  });
}

function updateStats(tasks) {
  const now = Date.now();
  let active = 0;
  let due = 0;
  let done = 0;
  for (const t of tasks) {
    if (t.done) {
      done += 1;
    } else {
      active += 1;
      const dueMs = parseLocalDueMs(t.due_at);
      if (!Number.isNaN(dueMs) && dueMs <= now) {
        due += 1;
      }
    }
  }
  navTaskCount.textContent = String(active);
  statActive.textContent = String(active);
  statDone.textContent = String(done);
  statDue.textContent = String(due);
  statDuePill.hidden = due === 0;
  statDuePill.classList.toggle("is-due-stat", due > 0);
}

function setDefaultDueTime() {
  const d = new Date(Date.now() + 30 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  dueAt.value = formatDueIso(d);
  hideTimeHint();
}

function showTimeHint(message) {
  timeHintText.textContent = message;
  timeHint.hidden = false;
}

function hideTimeHint() {
  timeHint.hidden = true;
  timeHintText.textContent = "";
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

function clearStatus() {
  statusBox.className = "status";
  statusBox.textContent = "";
}

function formatDueDisplay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

async function detectTimeWords(text) {
  const seq = ++parseSeq;
  const cleaned = (text || "").trim();
  if (!cleaned) {
    hideTimeHint();
    return;
  }
  try {
    const res = await fetch("/api/parse-time", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleaned }),
    });
    if (!res.ok || seq !== parseSeq) return;
    const data = await res.json();
    if (seq !== parseSeq) return;
    if (data.found && data.due_at) {
      dueAt.value = data.due_at;
      showTimeHint(data.note || "Time is set. You can change it.");
    } else {
      hideTimeHint();
    }
  } catch {
    // Leave due time as it is if check fails
  }
}

function pickMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  for (const t of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) {
      return t;
    }
  }
  return "";
}

function stopActiveStream() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

async function toggleRecording() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }

  if (!sarvamConfigured) {
    showStatus("Voice recording needs SARVAM_API_KEY in .env. Pick a phrase below or type your task.", "info");
    taskText.focus();
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
    showStatus("Your browser cannot record audio here. Type your task instead.", "error");
    return;
  }

  clearStatus();
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    showStatus("Please allow microphone access, or type your task instead.", "error");
    return;
  }

  const mimeType = pickMimeType();
  audioChunks = [];
  mediaRecorder = mimeType
    ? new MediaRecorder(mediaStream, { mimeType })
    : new MediaRecorder(mediaStream);

  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      audioChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = async () => {
    const actualType = mediaRecorder.mimeType || mimeType || "audio/webm";
    stopActiveStream();
    voicePanel.classList.remove("is-recording");
    recordBtn.classList.remove("recording");
    recordBtn.setAttribute("aria-pressed", "false");
    recordLabel.textContent = "Speak Task";
    recTimer.textContent = "0s";
    recHint.textContent = "Listening with Sarvam Saaras...";
    recordBtn.disabled = true;
    recordBtn.setAttribute("aria-busy", "true");

    const ext = actualType.includes("mp4") ? "m4a" : actualType.includes("ogg") ? "ogg" : "webm";
    const blob = new Blob(audioChunks, { type: actualType });
    await transcribeAudio(blob, `task.${ext}`);

    recordBtn.disabled = false;
    recordBtn.setAttribute("aria-busy", "false");
    recHint.textContent = DEFAULT_REC_HINT;
  };

  mediaRecorder.start();
  recordStartMs = Date.now();
  voicePanel.classList.add("is-recording");
  recordBtn.classList.add("recording");
  recordBtn.setAttribute("aria-pressed", "true");
  recordLabel.textContent = "Stop Recording";
  recTimer.textContent = "0s";
  recHint.textContent = "Recording... tap Stop Recording (or press Esc) when done.";
  timerInterval = setInterval(() => {
    const sec = Math.floor((Date.now() - recordStartMs) / 1000);
    recTimer.textContent = `${sec}s`;
  }, 500);
}

async function transcribeAudio(blob, filename) {
  const formData = new FormData();
  formData.append("file", blob, filename);

  try {
    const res = await fetch("/api/transcribe", {
      method: "POST",
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showStatus(data.error || "Could not hear that clearly. Type your task instead.", "error");
      return;
    }
    taskText.value = data.transcript || "";
    updateCharCount();
    updateActiveQuickChip();
    if (reminderLanguage.value === "hinglish" && data.language_code === "ta-IN" && !userPickedLanguage) {
      reminderLanguage.value = "tanglish";
    }
    await detectTimeWords(taskText.value);
    showStatus(`Heard you say: ${taskText.value}. Check the words and time, then tap Save.`, "ok");
    taskText.focus();
  } catch {
    showStatus("Could not reach the voice service. Type your task instead.", "error");
  }
}

function stopCurrentAudio(onlyTaskId = null) {
  if (onlyTaskId && activeAudioTaskId !== onlyTaskId) {
    return;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser cancel quirk
    }
  }
  const hadActive = activeAudioTaskId !== null;
  activeAudioTaskId = null;
  if (hadActive) {
    renderTasks(currentTasks);
  }
}

function speakWithBrowserFallback(taskId, text, langCode) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    showStatus(`Browser voice unavailable. Reminder words: "${text}"`, "info");
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices() || [];
  const prefix = (langCode || "en").split("-")[0].toLowerCase();
  const voice =
    voices.find((v) => v.lang && v.lang.toLowerCase() === String(langCode).toLowerCase()) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in") ||
    voices.find((v) => v.default) ||
    voices[0];
  utterance.lang = voice && voice.lang ? voice.lang : langCode || "en-IN";
  if (voice) utterance.voice = voice;
  utterance.rate = 0.98;

  activeAudioTaskId = taskId;
  renderTasks(currentTasks);

  utterance.onend = () => {
    if (activeAudioTaskId === taskId) {
      activeAudioTaskId = null;
      renderTasks(currentTasks);
    }
  };
  utterance.onerror = () => {
    if (activeAudioTaskId === taskId) {
      activeAudioTaskId = null;
      renderTasks(currentTasks);
    }
  };

  try {
    window.speechSynthesis.speak(utterance);
    showStatus(
      `Browser voice preview (add SARVAM_API_KEY for Sarvam Bulbul): "${text}"`,
      "info"
    );
  } catch {
    activeAudioTaskId = null;
    renderTasks(currentTasks);
    showStatus(`Reminder words ready: "${text}"`, "info");
  }
}

function updateTaskReminderLocally(taskId, nudgeText, fallbackNote) {
  currentTasks = currentTasks.map((t) =>
    t.id === taskId
      ? { ...t, last_nudge_text: nudgeText || t.last_nudge_text, last_nudge_note: fallbackNote || "" }
      : t
  );
}

async function playNudge(taskId, options = {}) {
  const isAuto = Boolean(options.auto);
  // Clicking the currently playing task's button stops playback cleanly
  if (!isAuto && activeAudioTaskId === taskId) {
    stopCurrentAudio(taskId);
    showStatus("Playback stopped.", "info");
    return;
  }

  stopCurrentAudio();
  loadingAudioTaskId = taskId;
  renderTasks(currentTasks);
  showStatus(
    isAuto ? "Time is up. Preparing your reminder..." : "Preparing your voice reminder...",
    "info"
  );

  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/nudge`, {
      method: "POST",
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const task = currentTasks.find((t) => t.id === taskId);
      if (err.nudge_text) {
        updateTaskReminderLocally(
          taskId,
          err.nudge_text,
          res.status === 503 ? "Demo fallback: spoken with browser voice until SARVAM_API_KEY is added." : (err.fallback_note || "")
        );
      }
      loadingAudioTaskId = null;
      renderTasks(currentTasks);

      // Graceful browser-voice fallback for judges when key is missing
      if (res.status === 503 && err.nudge_text) {
        speakWithBrowserFallback(taskId, err.nudge_text, task ? task.language_code : "hi-IN");
        return;
      }

      const extra = err.nudge_text ? ` Reminder words: "${err.nudge_text}"` : "";
      showStatus((err.error || "Could not play the voice reminder.") + extra, "error");
      return;
    }

    const rawNudge = res.headers.get("X-Nudge-Text");
    const nudgeText = rawNudge ? decodeURIComponent(rawNudge) : "";
    const rawFallback = res.headers.get("X-Nudge-Fallback");
    const fallbackNote = rawFallback ? decodeURIComponent(rawFallback) : "";

    updateTaskReminderLocally(taskId, nudgeText, fallbackNote);

    const wavBlob = await res.blob();
    loadingAudioTaskId = null;
    activeAudioUrl = URL.createObjectURL(wavBlob);
    activeAudio = new Audio(activeAudioUrl);
    activeAudioTaskId = taskId;
    activeAudio.onended = () => stopCurrentAudio(taskId);

    try {
      await activeAudio.play();
      blockedReminders.delete(taskId);
      renderTasks(currentTasks);
      if (fallbackNote) {
        showStatus(`${fallbackNote} Reminder: "${nudgeText}"`, "info");
      } else {
        showStatus(nudgeText ? `Reminder: "${nudgeText}"` : "Playing your reminder.", "ok");
      }
    } catch {
      blockedReminders.set(taskId, nudgeText || "Your reminder is ready.");
      activeAudioTaskId = null;
      renderTasks(currentTasks);
      const prefix = fallbackNote ? `${fallbackNote} ` : "";
      showStatus(
        nudgeText
          ? `${prefix}Tap the task to hear the reminder: "${nudgeText}"`
          : `${prefix}Tap the task to hear the reminder.`,
        "info"
      );
    }
  } catch {
    loadingAudioTaskId = null;
    renderTasks(currentTasks);
    showStatus("Could not reach the voice service for the reminder.", "error");
  }
}

function renderTasksError() {
  taskList.setAttribute("aria-busy", "false");
  taskList.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "empty-state error-state";

  const iconBox = document.createElement("div");
  iconBox.className = "empty-icon";
  iconBox.appendChild(createSvgIcon("error"));
  wrap.appendChild(iconBox);

  const title = document.createElement("p");
  title.className = "empty-title";
  title.textContent = "Could not load saved tasks";
  wrap.appendChild(title);

  const copy = document.createElement("p");
  copy.className = "empty-copy";
  copy.textContent = "Check that the app server is running, then try again.";
  wrap.appendChild(copy);

  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "retry-btn";
  retry.textContent = "Try again";
  retry.addEventListener("click", loadTasks);
  wrap.appendChild(retry);

  taskList.appendChild(wrap);
}

function renderTasks(tasks) {
  currentTasks = tasks;
  updateStats(tasks);
  const now = Date.now();
  taskList.setAttribute("aria-busy", "false");
  taskList.textContent = "";

  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    const iconBox = document.createElement("div");
    iconBox.className = "empty-icon";
    iconBox.appendChild(createSvgIcon("bell"));
    empty.appendChild(iconBox);

    const title = document.createElement("p");
    title.className = "empty-title";
    title.textContent = "No tasks yet. Speak or type one.";
    empty.appendChild(title);

    const copy = document.createElement("p");
    copy.className = "empty-copy";
    copy.textContent = "Saved tasks wait here and speak aloud when their time arrives.";
    empty.appendChild(copy);

    taskList.appendChild(empty);
    return;
  }

  for (const task of tasks) {
    const dueMs = parseLocalDueMs(task.due_at);
    const isDue = !task.done && !Number.isNaN(dueMs) && dueMs <= now;
    const blockedText = blockedReminders.get(task.id);
    const isPlaying = activeAudioTaskId === task.id;
    const isLoadingAudio = loadingAudioTaskId === task.id;
    const isBusy = busyTaskActions.has(task.id);

    const card = document.createElement("article");
    let cardClass = "task";
    if (task.done) cardClass += " is-done";
    else if (isDue) cardClass += " is-due";
    if (blockedText && !task.done) cardClass += " is-blocked";
    card.className = cardClass;

    if (blockedText && !task.done) {
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Tap to hear reminder for ${task.text}`);
      card.addEventListener("click", (event) => {
        if (event.target.closest("button")) return;
        playNudge(task.id);
      });
      card.addEventListener("keydown", (event) => {
        if (event.target.closest("button")) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          playNudge(task.id);
        }
      });
    }

    const top = document.createElement("div");
    top.className = "task-top";

    const textEl = document.createElement("div");
    textEl.className = "task-text";
    textEl.textContent = task.text;
    top.appendChild(textEl);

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
    const dueLabelSpan = document.createElement("span");
    dueLabelSpan.textContent = `Due ${formatDueDisplay(task.due_at)}`;
    dueChip.appendChild(dueLabelSpan);
    meta.appendChild(dueChip);

    const langLabel =
      task.reminder_language_label || (task.language_code === "ta-IN" ? "Tanglish" : "Hinglish");
    const langChip = document.createElement("span");
    langChip.className = "meta-lang";
    langChip.textContent = langLabel;
    meta.appendChild(langChip);

    if (task.snooze_count > 0) {
      const snoozeChip = document.createElement("span");
      snoozeChip.className = "meta-snooze";
      snoozeChip.textContent = `Snoozed ${task.snooze_count}x`;
      meta.appendChild(snoozeChip);
    }

    card.appendChild(meta);

    if (task.last_nudge_text) {
      const box = document.createElement("div");
      box.className = "reminder-box";

      const labelEl = document.createElement("div");
      labelEl.className = "reminder-label";
      labelEl.textContent = "Reminder words";
      box.appendChild(labelEl);

      const wordsEl = document.createElement("div");
      wordsEl.className = "reminder-words";
      wordsEl.textContent = task.last_nudge_text;
      box.appendChild(wordsEl);

      card.appendChild(box);
    }

    if (task.last_nudge_note) {
      const fallbackEl = document.createElement("div");
      fallbackEl.className = "fallback-note";
      fallbackEl.textContent = task.last_nudge_note;
      card.appendChild(fallbackEl);
    }

    if (blockedText && !task.done) {
      const note = document.createElement("div");
      note.className = "blocked-note";
      note.textContent = "Tap this task to hear the reminder.";
      card.appendChild(note);
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const nudgeBtn = document.createElement("button");
    nudgeBtn.type = "button";
    nudgeBtn.className = isPlaying ? "btn-nudge is-playing" : "btn-nudge";
    nudgeBtn.disabled = isLoadingAudio || isBusy;
    if (isLoadingAudio) nudgeBtn.setAttribute("aria-busy", "true");
    nudgeBtn.appendChild(createSvgIcon(isPlaying ? "stop" : "speaker"));
    const nudgeTextSpan = document.createElement("span");
    nudgeTextSpan.textContent = isLoadingAudio ? "Loading…" : isPlaying ? "Stop" : "Nudge";
    nudgeBtn.appendChild(nudgeTextSpan);
    nudgeBtn.addEventListener("click", () => playNudge(task.id));
    actions.appendChild(nudgeBtn);

    if (!task.done) {
      const snoozeBtn = document.createElement("button");
      snoozeBtn.type = "button";
      snoozeBtn.className = "btn-snooze";
      snoozeBtn.disabled = isBusy;
      snoozeBtn.appendChild(createSvgIcon("clock"));
      const snoozeTextSpan = document.createElement("span");
      snoozeTextSpan.textContent = "Snooze +10m";
      snoozeBtn.appendChild(snoozeTextSpan);
      snoozeBtn.addEventListener("click", () => updateTaskAction(task.id, "snooze"));
      actions.appendChild(snoozeBtn);

      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn-done";
      doneBtn.disabled = isBusy;
      doneBtn.appendChild(createSvgIcon("check"));
      const doneTextSpan = document.createElement("span");
      doneTextSpan.textContent = "Done";
      doneBtn.appendChild(doneTextSpan);
      doneBtn.addEventListener("click", () => updateTaskAction(task.id, "done"));
      actions.appendChild(doneBtn);
    }

    card.appendChild(actions);
    taskList.appendChild(card);
  }
}

async function loadTasks() {
  try {
    const res = await fetch("/api/tasks");
    if (!res.ok) {
      renderTasksError();
      return;
    }
    const tasks = await res.json();
    renderTasks(tasks);
  } catch {
    showStatus("Could not load saved tasks.", "error");
    renderTasksError();
  }
}

function checkDueTasks() {
  const now = Date.now();
  let needsRerender = false;
  let toSpeak = null;

  for (const task of currentTasks) {
    if (task.done) continue;
    const dueMs = parseLocalDueMs(task.due_at);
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
    renderTasks(currentTasks);
  }
  if (toSpeak) {
    playNudge(toSpeak.id, { auto: true });
  }
}

async function updateTaskAction(taskId, action) {
  if (busyTaskActions.has(taskId)) return;

  const previousTasks = currentTasks.map((t) => ({ ...t }));
  const target = currentTasks.find((t) => t.id === taskId);
  if (!target) return;

  busyTaskActions.add(taskId);
  stopCurrentAudio(taskId);
  blockedReminders.delete(taskId);

  // Optimistic feedback for snappy feel on slow mobile / Render cold wakes
  if (action === "done") {
    currentTasks = sortTasks(currentTasks.map((t) => (t.id === taskId ? { ...t, done: true } : t)));
  } else if (action === "snooze") {
    const curMs = parseLocalDueMs(target.due_at);
    const baseMs = Number.isNaN(curMs) ? Date.now() : Math.max(curMs, Date.now());
    const nextIso = formatDueIso(new Date(baseMs + 10 * 60 * 1000));
    currentTasks = sortTasks(
      currentTasks.map((t) =>
        t.id === taskId
          ? { ...t, due_at: nextIso, done: false, snooze_count: Number(t.snooze_count || 0) + 1 }
          : t
      )
    );
  }
  renderTasks(currentTasks);

  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/${action}`, {
      method: "POST",
    });
    if (!res.ok) {
      currentTasks = previousTasks;
      const err = await res.json().catch(() => ({}));
      showStatus(err.detail || "Could not update the task. Try again.", "error");
      return;
    }
    const updated = await res.json();
    currentTasks = sortTasks(currentTasks.map((t) => (t.id === taskId ? updated : t)));
    showStatus(
      action === "snooze" ? "Moved ahead by 10 minutes. I will remind you then." : "Done. Nice work.",
      "ok"
    );
  } catch {
    currentTasks = previousTasks;
    showStatus("Could not update the task. Try again.", "error");
  } finally {
    busyTaskActions.delete(taskId);
    renderTasks(currentTasks);
  }
}

taskText.addEventListener("input", () => {
  updateCharCount();
  updateActiveQuickChip();
  if (parseTimer) clearTimeout(parseTimer);
  parseTimer = setTimeout(() => {
    detectTimeWords(taskText.value);
  }, 220);
});

reminderLanguage.addEventListener("change", () => {
  userPickedLanguage = true;
});

dueAt.addEventListener("change", () => {
  if (!timeHint.hidden) {
    showTimeHint("Your chosen time is set.");
  }
});

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = taskText.value.trim();
  if (!text) {
    showStatus("Enter or speak a task first.", "error");
    taskText.focus();
    return;
  }
  if (!dueAt.value) {
    showStatus("Pick a due time.", "error");
    dueAt.focus();
    return;
  }

  saveBtn.disabled = true;
  saveBtn.setAttribute("aria-busy", "true");
  saveLabel.textContent = "Saving…";
  try {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        due_at: dueAt.value,
        reminder_language: reminderLanguage.value,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showStatus(data.detail || "Could not save task.", "error");
      return;
    }
    const savedDueMs = parseLocalDueMs(data.due_at);
    if (!Number.isNaN(savedDueMs) && savedDueMs <= Date.now()) {
      spokenKeys.add(dueKey(data));
    }
    taskText.value = "";
    userPickedLanguage = false;
    updateCharCount();
    updateActiveQuickChip();
    setDefaultDueTime();
    currentTasks = sortTasks([data, ...currentTasks]);
    renderTasks(currentTasks);
    await playNudge(data.id);
  } catch {
    showStatus("Could not save task right now. Try again.", "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.setAttribute("aria-busy", "false");
    saveLabel.textContent = "Save & Play Nudge";
  }
});

recordBtn.addEventListener("click", toggleRecording);

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
  } else if (activeAudioTaskId !== null) {
    stopCurrentAudio();
    showStatus("Playback stopped.", "info");
  }
});

async function init() {
  renderQuickChips();
  setDefaultDueTime();
  updateCharCount();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
  }
  await loadTasks();
  checkDueTasks();
  setInterval(checkDueTasks, 3000);
  try {
    const res = await fetch("/api/config");
    if (res.ok) {
      const cfg = await res.json();
      sarvamConfigured = Boolean(cfg.sarvam_configured);
      keyBanner.hidden = sarvamConfigured;
      configPill.classList.toggle("is-ready", sarvamConfigured);
      configPill.classList.toggle("is-limited", !sarvamConfigured);
      const label = sarvamConfigured ? "Voice ready" : "Browser fallback";
      configPillText.textContent = label;
      configPill.setAttribute("title", label);
      configPill.setAttribute("aria-label", label);
    } else {
      configPillText.textContent = "Status unknown";
    }
  } catch {
    configPillText.textContent = "Offline";
  }
}

init();
