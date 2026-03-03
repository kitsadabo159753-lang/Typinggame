/* ===== TYPING SPEED GAME ===== */

// API URL สำหรับ Google Apps Script
const API_URL = "https://script.google.com/macros/s/AKfycbzM8ycsyAn7FxD3gwZXT0_6mVGp2-YyMYSuWX3L8Ag6PPxmoZWKYSXrNyEedwVi12Wt/exec";

const testPhrase = "Keyboard = Keychron";
const pageWrapper = document.getElementById("pageWrapper");
const playerNameInput = document.getElementById("playerName");
const startGameBtn = document.getElementById("startGameBtn");
const typeBox = document.getElementById("typeBox");
const highlightedText = document.getElementById("highlightedText");
const charStats = document.getElementById("charStats");
const timerValue = document.getElementById("timerValue");
const backToLobbyBtn = document.getElementById("backToLobbyBtn");
const countdownDisplay = document.getElementById("myCountdownDisplay");
const countdownEl = document.getElementById("countdownEl");
const leaderboardBody = document.getElementById("leaderboardBody");
const resultLeaderboardBody = document.getElementById("resultLeaderboardBody");
const clearLeaderboardBtn = document.getElementById("clearLeaderboard");
const nameError = document.getElementById("nameError");
const emptyMessage = document.getElementById("emptyMessage");
const highScoreDisplay = document.getElementById("highScoreDisplay");
const resultMyCard = document.getElementById("resultMyCard");
const resultAboveCard = document.getElementById("resultAboveCard");
const gameBadge = document.getElementById("gameBadge");

// Audio elements
const typeSound = document.getElementById("typeSound");
const endSound = document.getElementById("endSound");
const countdownSound = document.getElementById("countdownSound");
const applauseSound = document.getElementById("applauseSound");

// Game state
let gameState = {
  playerName: "",
  startTime: null,
  endTime: null,
  errors: 0,
  currentIndex: 0,
  gameActive: false,
  timerInterval: null,
  leaderboard: [],
  playerResult: null
};

// Navigate between pages
function goToPage(pageNum) {
  const allPages = document.querySelectorAll(".page");
  allPages.forEach(el => el.classList.remove("active"));
  
  const targetPage = document.getElementById(`page${pageNum}`);
  if (targetPage) {
    targetPage.classList.add("active");
  } else {
    console.error(`Page ${pageNum} not found`);
  }
}

// Load leaderboard from API
function loadLeaderboard() {
  fetch(`${API_URL}?action=leaderboard`)
    .then(res => res.json())
    .then(json => {
      if (json.ok && json.top) {
        gameState.leaderboard = json.top;
        displayLeaderboard();
      } else {
        gameState.leaderboard = [];
        displayLeaderboard();
      }
    })
    .catch(err => {
      console.error("Error loading leaderboard:", err);
      gameState.leaderboard = [];
      displayLeaderboard();
    });
}

// Display leaderboard in lobby
function displayLeaderboard() {
  leaderboardBody.innerHTML = "";
  emptyMessage.style.display = gameState.leaderboard.length === 0 ? "block" : "none";
  
  gameState.leaderboard.slice(0, 10).forEach((record) => {
    const row = document.createElement("tr");
    const rankClass = record.rank === 1 ? "rank-gold" : record.rank === 2 ? "rank-silver" : "rank-bronze";
    row.innerHTML = `
      <td class="${rankClass}">#${record.rank}</td>
      <td>${record.name}</td>
      <td>${record.time.toFixed(2)}s</td>
    `;
    leaderboardBody.appendChild(row);
  });

  // Display high score
  if (gameState.leaderboard.length > 0) {
    highScoreDisplay.textContent = `🏆 Best: ${gameState.leaderboard[0].name} - ${gameState.leaderboard[0].time.toFixed(2)}s`;
  } else {
    highScoreDisplay.textContent = "";
  }
}

// Event: Start game
startGameBtn.addEventListener("click", startGame);
playerNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    startGame();
  }
});

function startGame() {
  const name = playerNameInput.value.trim();
  
  if (!name || name.length === 0 || name.length > 10) {
    nameError.style.display = "block";
    return;
  }
  
  nameError.style.display = "none";
  gameState.playerName = name;
  gameState.currentIndex = 0;
  gameState.errors = 0;
  gameState.gameActive = false;
  gameState.startTime = null;
  
  // Navigate to page 2 (Game page)
  goToPage(2);
  
  typeBox.value = "";
  typeBox.disabled = false;
  typeBox.focus();
  
  setupHighlightedText();
  updateCharStats();
  
  startCountdown();
}

// Countdown 3-2-1-GO
function startCountdown() {
  countdownDisplay.style.display = "block";
  countdownSound.play();
  
  const steps = [3, 2, 1, "GO!"];
  let index = 0;
  
  const countInterval = setInterval(() => {
    if (index < steps.length) {
      const text = steps[index];
      countdownEl.textContent = text;
      index++;
    } else {
      clearInterval(countInterval);
      setTimeout(() => {
        countdownDisplay.style.display = "none";
        gameState.gameActive = true;
        gameState.startTime = Date.now();
        applauseSound.play();
        startTimer();
        typeBox.focus();
      }, 500);
    }
  }, 1000);
}

// Setup highlighted text display
function setupHighlightedText() {
  highlightedText.innerHTML = "";
  testPhrase.split("").forEach((char) => {
    const span = document.createElement("span");
    span.textContent = char === " " ? "·" : char;
    span.classList.add("char");
    highlightedText.appendChild(span);
  });
  updateHighlight();
}

// Update highlighted text
function updateHighlight() {
  document.querySelectorAll("#highlightedText .char").forEach((el, i) => {
    el.classList.remove("correct", "incorrect", "space-char");
    
    if (i < gameState.currentIndex) {
      const isCorrect = typeBox.value[i] === testPhrase[i];
      el.classList.add(isCorrect ? "correct" : "incorrect");
      if (testPhrase[i] === " ") el.classList.add("space-char");
    }
  });
}

// Update character stats
function updateCharStats() {
  const typed = typeBox.value.length;
  const correct = [...typeBox.value].filter((c, i) => c === testPhrase[i]).length;
  const accuracy = typed === 0 ? 100 : ((correct / typed) * 100).toFixed(1);
  charStats.textContent = `${typed}/${testPhrase.length} | ${gameState.errors} errors | ${accuracy}% accuracy`;
}

// Type input listener
typeBox.addEventListener("input", (e) => {
  const value = e.target.value;
  gameState.currentIndex = value.length;
  
  // Calculate errors correctly
  gameState.errors = 0;
  for (let i = 0; i < Math.max(value.length, testPhrase.length); i++) {
    if (value[i] !== testPhrase[i]) {
      gameState.errors++;
    }
  }
  
  updateHighlight();
  updateCharStats();
  
  // Play type sound
  typeSound.currentTime = 0;
  typeSound.play().catch(() => {});
  
  // Check if finished
  if (value === testPhrase) {
    finishGame();
  }
});

// Timer
function startTimer() {
  if (gameState.timerInterval) clearInterval(gameState.timerInterval);
  
  gameState.timerInterval = setInterval(() => {
    if (gameState.startTime) {
      const elapsed = (Date.now() - gameState.startTime) / 1000;
      timerValue.textContent = elapsed.toFixed(2);
    }
  }, 10);
}

// Finish game
function finishGame() {
  gameState.gameActive = false;
  typeBox.disabled = true;
  clearInterval(gameState.timerInterval);
  
  // Hide countdown overlay if showing
  countdownDisplay.style.display = "none";
  
  const finalTime = gameState.startTime ? (Date.now() - gameState.startTime) / 1000 : 0;
  gameState.endTime = finalTime;
  
  endSound.play().catch(() => {});
  
  // POST score to API
  const scoreData = {
    name: gameState.playerName,
    time: parseFloat(finalTime.toFixed(2)), // Ensure it's a proper number
    errors: gameState.errors
  };
  
  console.log("📤 Sending score:", scoreData);
  
  // ใช้ form-urlencoded เพื่อหลีกเลี่ยง CORS preflight
  const params = new URLSearchParams();
  params.append('data', JSON.stringify(scoreData));
  
  fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params
  })
    .then(res => res.json())
    .then(json => {
      console.log("API Response:", json);
      
      if (json.ok) {
        // Update game state with response data from API
        gameState.playerResult = {
          latestTime: json.latestTime,
          bestTime: json.bestTime,
          displayName: json.displayName,
          myBestRank: json.myBestRank,
          attempts: json.attempts
        };
        gameState.leaderboard = json.top || [];
      } else {
        // Fallback if API response doesn't have expected data
        console.error("API error:", json.message);
        gameState.playerResult = {
          latestTime: finalTime,
          bestTime: finalTime,
          displayName: gameState.playerName,
          myBestRank: 1,
          attempts: 1
        };
      }
      
      // Show result
      showResult();
    })
    .catch(err => {
      console.error("Error posting score:", err);
      // Fallback data
      gameState.playerResult = {
        latestTime: finalTime,
        bestTime: finalTime,
        displayName: gameState.playerName,
        myBestRank: 1,
        attempts: 1
      };
      showResult();
    });
}

// Show result page
function showResult() {
  const result = gameState.playerResult || {};
  const myRank = result.myBestRank || 1;
  
  // My card - แสดง Latest Time + Best Time
  resultMyCard.innerHTML = `
    <div class="my-rank">🎯 อันดับที่ ${myRank}</div>
    <div class="my-name">${result.displayName || gameState.playerName}</div>
    <div class="my-stats">
      <div class="stat-item">
        <div class="stat-label">Latest Time</div>
        <div class="stat-value">${(result.latestTime || 0).toFixed(2)}s</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">Best Time</div>
        <div class="stat-value">${(result.bestTime || 0).toFixed(2)}s</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">Attempts</div>
        <div class="stat-value">${result.attempts || 1}</div>
      </div>
    </div>
  `;
  
  // Above card (rank higher by 1)
  resultAboveCard.innerHTML = "";
  if (myRank > 1 && gameState.leaderboard.length > 0) {
    // Find the person ranked one above (rank = myRank - 1)
    const aboveRecord = gameState.leaderboard.find(r => r.rank === myRank - 1);
    if (aboveRecord) {
      const timeDiff = (result.bestTime || 0) - (aboveRecord.time || 0);
      resultAboveCard.innerHTML = `
        <div class="result-above-card">
          <div class="trophy-icon">🏆</div>
          <div>
            <div class="above-label">ที่อยู่เหนือ 1 อันดับ</div>
            <div class="above-name">${aboveRecord.name}</div>
            <div class="above-time">${(aboveRecord.time || 0).toFixed(2)}s</div>
            <div class="above-gap">ต่างกัน ${timeDiff.toFixed(2)}s</div>
          </div>
        </div>
      `;
    }
  }
  
  // Result leaderboard (Top 10)
  resultLeaderboardBody.innerHTML = "";
  gameState.leaderboard.slice(0, 10).forEach((record) => {
    const row = document.createElement("tr");
    const isMe = record.name === result.displayName;
    if (isMe) {
      row.classList.add("highlight-me");
    }
    row.innerHTML = `
      <td>#${record.rank}</td>
      <td>${record.name}</td>
      <td>${(record.time || 0).toFixed(2)}s</td>
    `;
    resultLeaderboardBody.appendChild(row);
  });
  
  // Navigate to page 3 (Result page)
  goToPage(3);
  
  // Auto-focus the back button so Enter key works
  setTimeout(() => {
    backToLobbyBtn.focus();
  }, 100);
}

// Back to lobby - Function
function goBackToLobby() {
  playerNameInput.value = "";
  typeBox.value = "";
  timerValue.textContent = "0.00";
  clearInterval(gameState.timerInterval);
  
  // Reset game state
  gameState.startTime = null;
  gameState.endTime = null;
  gameState.errors = 0;
  gameState.currentIndex = 0;
  gameState.gameActive = false;
  gameState.playerResult = null;
  
  // Load leaderboard from API and display
  loadLeaderboard();
  goToPage(1);
  
  // Delay focus until page transition completes (0.4s)
  setTimeout(() => {
    playerNameInput.focus();
  }, 450);
}

backToLobbyBtn.addEventListener("click", goBackToLobby);
backToLobbyBtn.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    goBackToLobby();
  }
});

// Clear leaderboard
clearLeaderboardBtn.addEventListener("non", () => {
  if (confirm("Clear all records?")) {
    fetch(`${API_URL}?action=clear`)
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          gameState.leaderboard = [];
          displayLeaderboard();
        }
      })
      .catch(err => {
        console.error("Error clearing leaderboard:", err);
        gameState.leaderboard = [];
        displayLeaderboard();
      });
  }
});


// Initialize - Load data and show page 1
console.log("Initializing game...");
loadLeaderboard();
goToPage(1);
// Delay focus until page transition completes (0.4s)
setTimeout(() => {
  playerNameInput.focus();
}, 450);
// Delay focus until page transition completes (0.4s)
setTimeout(() => {
  playerNameInput.focus();
}, 450);