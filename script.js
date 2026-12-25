const screens = ["home", "settings", "timerPage", "completed"];
const $ = (id) => document.getElementById(id);

const state = {
  studyMinutes: 25,
  breakMinutes: 5,
  totalSessions: 4,
  completedSessions: 0,
  remainingSeconds: 25 * 60,
  currentMode: "study",
  isRunning: false,
  intervalId: null,
  reminderShown: false,
  studySecondsCompleted: 0
};

const CIRCLE_LENGTH = 2 * Math.PI * 116;


/* NAVIGASI HALAMAN */

function showScreen(screenId) {
  screens.forEach((id) => {
    $(id).classList.toggle("active", id === screenId);
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


/* TIMER */

function stopTimer() {
  if (state.intervalId !== null) {
    clearInterval(state.intervalId);
    state.intervalId = null;
  }

  state.isRunning = false;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function currentDurationSeconds() {
  return (
    state.currentMode === "study"
      ? state.studyMinutes
      : state.breakMinutes
  ) * 60;
}

function setTimerStatus(message) {
  $("timerStatus").textContent = message;
}

function updatePauseButton() {
  $("pauseBtn").textContent = state.isRunning ? "Jeda" : "Mulai";
}

function updateTimerDisplay() {
  $("timeDisplay").textContent = formatTime(state.remainingSeconds);

  const duration = currentDurationSeconds();
  const progress = duration > 0
    ? state.remainingSeconds / duration
    : 0;

  $("timerCircle").style.strokeDasharray = CIRCLE_LENGTH;
  $("timerCircle").style.strokeDashoffset =
    CIRCLE_LENGTH * (1 - progress);

  $("timerCaption").textContent =
    state.currentMode === "study"
      ? "WAKTU FOKUS"
      : "WAKTU ISTIRAHAT";

  $("timerSymbol").textContent =
    state.currentMode === "study" ? "✦" : "☾";

  $("modeTitle").textContent =
    state.currentMode === "study"
      ? "Waktu Fokus"
      : "Waktu Istirahat";

  $("modeEyebrow").textContent =
    `SESI ${Math.min(state.completedSessions + 1, state.totalSessions)} DARI ${state.totalSessions}`;

  $("modeDescription").textContent =
    state.currentMode === "study"
      ? "Satu hal dalam satu waktu. Kamu bisa melakukannya."
      : "Ambil jeda sejenak. Kamu bebas melakukan hal yang membuatmu nyaman.";

  $("progressText").textContent =
    `Sesi fokus ${Math.min(state.completedSessions + 1, state.totalSessions)} / ${state.totalSessions}`;

  $("breakReminder").classList.toggle(
    "show",
    state.currentMode === "break" &&
    state.remainingSeconds <= 60 &&
    state.remainingSeconds > 0
  );

  updateMiniGameVisibility();
}


/* MEMULAI PROGRAM */

function startProgram() {
  const study = Number($("studyMinutes").value);
  const rest = Number($("breakMinutes").value);
  const sessions = Number($("sessionCount").value);

  if (
    !Number.isInteger(study) ||
    study < 5 ||
    study > 120 ||

    !Number.isInteger(rest) ||
    rest < 1 ||
    rest > 30 ||

    !Number.isInteger(sessions) ||
    sessions < 1 ||
    sessions > 12
  ) {
    $("settingsError").textContent =
      "Periksa kembali pengaturan: fokus 5–120 menit, istirahat 1–30 menit, dan sesi 1–12.";

    return;
  }

  $("settingsError").textContent = "";

  state.studyMinutes = study;
  state.breakMinutes = rest;
  state.totalSessions = sessions;

  state.completedSessions = 0;
  state.studySecondsCompleted = 0;

  state.currentMode = "study";
  state.remainingSeconds = study * 60;
  state.reminderShown = false;

  stopTimer();

  // Program baru dimulai dari level 1.
  resetGameProgress();

  $("personalNote").value = "";

  document
    .querySelectorAll('input[name="reflection"]')
    .forEach((radio) => {
      radio.checked = false;
    });

  $("saveStatus").textContent = "";

  updateTimerDisplay();
  updatePauseButton();

  setTimerStatus("Tekan mulai saat kamu siap.");

  showScreen("timerPage");
}


/* MENJALANKAN DAN MENJEDA TIMER */

function startClock() {
  if (state.isRunning) return;

  state.isRunning = true;

  updatePauseButton();

  setTimerStatus(
    state.currentMode === "study"
      ? "Waktunya fokus. Semangat!"
      : "Nikmati waktu istirahatmu."
  );

  state.intervalId = setInterval(tick, 1000);
}

function pauseClock() {
  if (!state.isRunning) return;

  stopTimer();

  updatePauseButton();

  setTimerStatus("Waktu dijeda. Lanjutkan saat kamu siap.");
}


/* HITUNG MUNDUR */

function tick() {
  if (state.remainingSeconds > 0) {
    state.remainingSeconds -= 1;

    if (state.currentMode === "study") {
      state.studySecondsCompleted += 1;
    }

    // Pengingat satu menit sebelum istirahat selesai.
    if (
      state.currentMode === "break" &&
      state.remainingSeconds === 60 &&
      !state.reminderShown
    ) {
      state.reminderShown = true;
      setTimerStatus("Istirahatmu hampir selesai.");
    }

    updateTimerDisplay();
  }

  if (state.remainingSeconds <= 0) {
    stopTimer();
    updatePauseButton();

    if (state.currentMode === "study") {
      state.completedSessions += 1;

      if (state.completedSessions >= state.totalSessions) {
        finishProgram();
      } else {
        beginBreak();
      }

    } else {
      beginNextStudy();
    }
  }
}


/* PERPINDAHAN SESI */

function beginBreak() {
  state.currentMode = "break";
  state.remainingSeconds = state.breakMinutes * 60;
  state.reminderShown = false;

  updateTimerDisplay();
  updatePauseButton();

  setTimerStatus(
    "Sesi fokus selesai. Sekarang waktunya beristirahat."
  );

  startClock();

  // Progres Memory Challenge tidak direset di sini.
  // Jadi level tetap berlanjut pada istirahat berikutnya.
}

function beginNextStudy() {
  state.currentMode = "study";
  state.remainingSeconds = state.studyMinutes * 60;
  state.reminderShown = false;

  updateTimerDisplay();
  updatePauseButton();

  setTimerStatus(
    "Waktu istirahat selesai. Siap untuk fokus kembali?"
  );

  startClock();
}


/* MENGULANG TIMER */

function resetCurrentTimer() {
  stopTimer();

  state.remainingSeconds = currentDurationSeconds();
  state.reminderShown = false;

  updateTimerDisplay();
  updatePauseButton();

  setTimerStatus(
    "Waktu diulang. Tekan mulai saat kamu siap."
  );
}


/* MENYELESAIKAN PROGRAM */

function finishProgram() {
  stopTimer();
  updatePauseButton();

  $("summarySessions").textContent =
    state.completedSessions;

  $("summaryMinutes").textContent =
    Math.floor(state.studySecondsCompleted / 60);

  $("saveStatus").textContent = "";

  showScreen("completed");
}


/* MENGAKHIRI PROGRAM LEBIH AWAL */

function endProgramEarly() {
  const shouldEnd = window.confirm(
    "Akhiri sesi sekarang? Ringkasan akan menampilkan sesi fokus yang sudah selesai."
  );

  if (!shouldEnd) return;

  stopTimer();

  $("summarySessions").textContent =
    state.completedSessions;

  $("summaryMinutes").textContent =
    Math.floor(state.studySecondsCompleted / 60);

  $("saveStatus").textContent =
    "Kamu mengakhiri sesi lebih awal. Refleksi tetap bisa kamu isi.";

  showScreen("completed");
}


/* REFLEKSI DIRI */

function saveReflection() {
  const selected = document.querySelector(
    'input[name="reflection"]:checked'
  );

  const note = $("personalNote").value.trim();

  if (!selected && !note) {
    $("saveStatus").textContent =
      "Pilih refleksi atau tulis catatan singkat sebelum menyimpan.";

    return;
  }

  const reflectionData = {
    date: new Date().toISOString(),
    reflection: selected ? selected.value : "",
    note: note,
    completedSessions: state.completedSessions,
    studyMinutes: Math.floor(
      state.studySecondsCompleted / 60
    )
  };

  try {
    let history = [];

    const stored = localStorage.getItem("restoryReflections");

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        history = Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        history = [];
      }
    }

    history.push(reflectionData);

    localStorage.setItem(
      "restoryReflections",
      JSON.stringify(history.slice(-30))
    );

    $("saveStatus").textContent =
      "✓ Refleksimu berhasil disimpan di browser pada perangkat ini.";

  } catch (error) {

    try {
      sessionStorage.setItem(
        "restoryLastReflection",
        JSON.stringify(reflectionData)
      );

      $("saveStatus").textContent =
        "✓ Refleksi tersimpan sementara selama tab ini terbuka. Browser membatasi penyimpanan permanen.";

    } catch (error) {
      $("saveStatus").textContent =
        "Browser menolak penyimpanan. Salin catatanmu terlebih dahulu agar tidak hilang.";
    }
  }
}


/* KEMBALI KE BERANDA */

function returnHome() {
  stopTimer();
  showScreen("home");
}


/* ==========================================
   MEMORY CHALLENGE
   10 LEVEL
   LEVEL 1 = 4 KARTU
   LEVEL 10 = 22 KARTU
========================================== */

const gameSymbols = [
  "✦",
  "☾",
  "☁",
  "🌱",
  "♡",
  "★",
  "🌸",
  "🍀",
  "🦋",
  "🌙",
  "💎"
];

let gameLevel = 1;
let gameCards = [];

let firstCard = null;
let secondCard = null;

let gameLocked = false;

let gameMoves = 0;
let gameMatches = 0;

let mismatchTimeout = null;


/* MENAMPILKAN GAME SAAT ISTIRAHAT */

function updateMiniGameVisibility() {
  const isBreak = state.currentMode === "break";

  $("miniGameSection").hidden = !isBreak;

  if (!isBreak) {
    $("miniGamePanel").hidden = true;

    $("toggleGame").textContent = "Buka game";

    $("toggleGame").setAttribute(
      "aria-expanded",
      "false"
    );
  }
}


/* RESET PROGRES GAME */

function resetGameProgress() {
  gameLevel = 1;

  closeGame();

  buildGameLevel();
}


/* MENUTUP GAME */

function closeGame() {
  if (mismatchTimeout) {
    clearTimeout(mismatchTimeout);
    mismatchTimeout = null;
  }

  $("miniGamePanel").hidden = true;

  $("toggleGame").textContent = "Buka game";

  $("toggleGame").setAttribute(
    "aria-expanded",
    "false"
  );
}


/* MEMBUAT LEVEL */

function buildGameLevel() {
  if (mismatchTimeout) {
    clearTimeout(mismatchTimeout);
    mismatchTimeout = null;
  }

  firstCard = null;
  secondCard = null;

  gameLocked = false;

  gameMoves = 0;
  gameMatches = 0;

  // Level 1 = 2 pasangan.
  // Level 10 = 11 pasangan.

  const pairCount = gameLevel + 1;

  const selectedSymbols = gameSymbols.slice(
    0,
    pairCount
  );

  gameCards = [
    ...selectedSymbols,
    ...selectedSymbols
  ]
    .map((symbol, index) => ({
      id: `${gameLevel}-${index}-${Math.random()}`,
      symbol: symbol,
      matched: false,
      revealed: false
    }))
    .sort(() => Math.random() - 0.5);

  $("currentLevelTitle").textContent =
    `Level ${gameLevel}`;

  $("currentLevelDescription").textContent =
    `Temukan ${pairCount} pasangan (${pairCount * 2} kartu).`;

  $("gameMoves").textContent = "0";

  $("gameMatches").textContent =
    `0 / ${pairCount}`;

  $("levelProgressFill").style.width = "0%";

  $("levelProgressText").textContent =
    `Level ${gameLevel} dari 10`;

  $("gameStatus").textContent =
    "Pilih dua kartu untuk menemukan pasangan.";

  $("nextLevelBtn").hidden = true;

  renderGameBoard();
}


/* MENAMPILKAN KARTU */

function renderGameBoard() {
  const board = $("gameBoard");

  board.innerHTML = "";

  gameCards.forEach((card, index) => {
    const button = document.createElement("button");

    button.type = "button";

    button.className = "memory-card";

    button.dataset.index = String(index);

    button.textContent =
      card.revealed || card.matched
        ? card.symbol
        : "?";

    button.setAttribute(
      "aria-label",
      card.revealed || card.matched
        ? `Kartu ${card.symbol}`
        : "Kartu tertutup"
    );

    if (card.revealed) {
      button.classList.add("revealed");
    }

    if (card.matched) {
      button.classList.add("matched");
    }

    button.disabled =
      card.matched || gameLocked;

    button.addEventListener("click", () => {
      flipCard(index);
    });

    board.appendChild(button);
  });
}


/* MEMBUKA KARTU */

function flipCard(index) {
  if (gameLocked) return;

  const card = gameCards[index];

  if (!card || card.matched || card.revealed) {
    return;
  }

  card.revealed = true;

  if (firstCard === null) {
    firstCard = index;

    renderGameBoard();

    return;
  }

  secondCard = index;

  gameMoves += 1;

  $("gameMoves").textContent =
    String(gameMoves);

  renderGameBoard();

  const first = gameCards[firstCard];
  const second = gameCards[secondCard];


  // JIKA KARTU COCOK

  if (first.symbol === second.symbol) {
    first.matched = true;
    second.matched = true;

    gameMatches += 1;

    $("gameMatches").textContent =
      `${gameMatches} / ${gameLevel + 1}`;

    $("levelProgressFill").style.width =
      `${(gameMatches / (gameLevel + 1)) * 100}%`;

    firstCard = null;
    secondCard = null;

    renderGameBoard();

    if (gameMatches === gameLevel + 1) {
      completeGameLevel();
    } else {
      $("gameStatus").textContent =
        "Benar! Kamu menemukan satu pasangan.";
    }

  }

  // JIKA KARTU TIDAK COCOK

  else {
    gameLocked = true;

    $("gameStatus").textContent =
      "Belum cocok. Coba ingat posisi simbolnya.";

    mismatchTimeout = setTimeout(() => {

      gameCards[firstCard].revealed = false;
      gameCards[secondCard].revealed = false;

      firstCard = null;
      secondCard = null;

      gameLocked = false;

      mismatchTimeout = null;

      renderGameBoard();

    }, 750);
  }
}


/* MENYELESAIKAN LEVEL */

function completeGameLevel() {
  $("gameStatus").textContent =
    gameLevel === 10
      ? "Hebat! Kamu menyelesaikan seluruh 10 level Memory Challenge."
      : `Level ${gameLevel} selesai! Kamu bisa lanjut ke level berikutnya.`;

  if (gameLevel < 10) {

    $("nextLevelBtn").textContent =
      "Level berikutnya →";

    $("nextLevelBtn").hidden = false;

  } else {

    $("nextLevelBtn").textContent =
      "Main lagi dari level 1";

    $("nextLevelBtn").hidden = false;

  }
}


/* PINDAH KE LEVEL BERIKUTNYA */

function goToNextLevel() {
  if (gameLevel >= 10) {
    gameLevel = 1;
  } else {
    gameLevel += 1;
  }

  buildGameLevel();
}


/* MEMBUKA DAN MENUTUP GAME */

function toggleGame() {
  const opening = $("miniGamePanel").hidden;

  $("miniGamePanel").hidden = !opening;

  $("toggleGame").textContent =
    opening ? "Tutup game" : "Buka game";

  $("toggleGame").setAttribute(
    "aria-expanded",
    String(opening)
  );

  if (opening && gameCards.length === 0) {
    buildGameLevel();
  }
}


/* MENGULANG LEVEL SAAT INI */

function restartCurrentLevel() {
  buildGameLevel();
}


/* ==========================================
   EVENT LISTENERS
========================================== */

$("goSettings").addEventListener("click", () => {
  showScreen("settings");
});

$("logoHome").addEventListener("click", returnHome);

$("backHome").addEventListener("click", returnHome);

$("startProgram").addEventListener("click", startProgram);

$("pauseBtn").addEventListener("click", () => {
  if (state.isRunning) {
    pauseClock();
  } else {
    startClock();
  }
});

$("resetBtn").addEventListener("click", resetCurrentTimer);

$("endSession").addEventListener("click", endProgramEarly);

$("homeFromComplete").addEventListener("click", returnHome);

$("saveReflection").addEventListener("click", saveReflection);


/* EVENT LISTENER MEMORY CHALLENGE */

$("toggleGame").addEventListener("click", toggleGame);

$("restartGame").addEventListener(
  "click",
  restartCurrentLevel
);

$("nextLevelBtn").addEventListener(
  "click",
  goToNextLevel
);


/* MENGHAPUS PESAN ERROR PENGATURAN */

[
  "studyMinutes",
  "breakMinutes",
  "sessionCount"
].forEach((id) => {
  $(id).addEventListener("input", () => {
    $("settingsError").textContent = "";
  });
});


/* INISIALISASI */

buildGameLevel();

updateTimerDisplay();