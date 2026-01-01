// === GAME STATE ===
let morale = 100;
let gold = 100;
let food = 100;
let taxRate = "Low";
let rep = 50;
let population = 1000;
let plagueActive = false;
let currentQuestion = 0;
let rulerName = "";
let kingdomName = "";
let history = [];
let bgMusic;
let isMuted = false;
let letterOpened = false;

// === ELEMENTS ===
const stats = {
  morale: document.getElementById("morale"),
  gold: document.getElementById("gold"),
  food: document.getElementById("food"),
  tax: document.getElementById("tax-rate"),
  rep: document.getElementById("rep"),
  population: document.getElementById("population")
};

const mailman = document.getElementById("mailman-container");
const letter = document.getElementById("letter");
const questionUI = document.getElementById("question-ui");
const notification = document.getElementById("notification-banner");
const endOverlay = document.getElementById("endgame-overlay");
const endingText = document.getElementById("ending-text");
const historyLog = document.getElementById("history-log");

const questions = [
  {
    text: "A merchant offers to sell exotic spices. Do you invest?",
    choices: [
      { text: "Yes, invest", effects: { gold: -20, morale: +10, rep: +5 } },
      { text: "No, too risky", effects: { morale: -5, rep: -2 } }
    ]
  },
  {
    text: "Your advisors ask how high taxes should be set this year.",
    pivotal: true,
    choices: [
      {
        text: "Raise taxes",
        effects: { gold: +30, morale: -15, rep: -10 },
        outcome: () => {
          taxRate = "High";
          showNotification("Taxes raised. Treasury grows, but unrest brews.");
        }
      },
      {
        text: "Keep taxes low",
        effects: { morale: +10, gold: -10, rep: +5 },
        outcome: () => {
          taxRate = "Low";
          showNotification("The people rejoice, but the treasury shrinks.");
        }
      }
    ]
  },
  {
    text: "The kingdom of Theresa grows restless. Do you strike first or prepare defenses?",
    pivotal: true,
    choices: [
      {
        text: "Invade Theresa",
        effects: { morale: +10, gold: -20, rep: +10 },
        outcome: () => {
          if (Math.random() < 0.5) {
            endGame("Your invasion failed. Theresa's forces crushed your army. The kingdom falls.");
          } else {
            showNotification("Victory! Theresa retreats. Your people cheer.");
          }
        }
      },
      {
        text: "Defend and wait",
        effects: { morale: -5, gold: -10, rep: -5 },
        outcome: () => {
          if (Math.random() < 0.5) {
            endGame("Theresa attacked and overwhelmed your defenses. The kingdom is lost.");
          } else {
            showNotification("Theresa never attacks. Your caution preserves peace.");
          }
        }
      }
    ]
  },
  {
    text: "The bubonic plague spreads across the land. Do you continue trade or go into hiding?",
    pivotal: true,
    choices: [
      {
        text: "Continue trading",
        effects: { gold: +20, morale: -20, food: -10, rep: -15 },
        outcome: () => {
          showNotification("Trade thrives, but the plague claims many lives.");
          plagueActive = true;
        }
      },
      {
        text: "Go into hiding",
        effects: { morale: -10, gold: -15, rep: +5 },
        outcome: () => {
          showNotification("The kingdom slows to a crawl, but the plague fades.");
        }
      }
    ]
  },
  {
    text: "A noble offers to fund a new granary if taxes remain low. Do you accept?",
    dependsOn: () => taxRate === "Low",
    choices: [
      { text: "Accept offer", effects: { food: +20, morale: +5, rep: +5 } },
      { text: "Decline", effects: { morale: -5, rep: -5 } }
    ]
  },
  {
    text: "A noble threatens to revolt over high taxes. How do you respond?",
    dependsOn: () => taxRate === "High",
    choices: [
      { text: "Appease him", effects: { gold: -15, morale: +5, rep: +5 } },
      { text: "Crack down", effects: { morale: -10, rep: -10 } }
    ]
  },
  {
    text: "A traveling bard offers to sing your praises. Do you pay him?",
    choices: [
      { text: "Yes, spread the word", effects: { gold: -10, morale: +10, rep: +10 } },
      { text: "No, waste of gold", effects: { morale: -5, rep: -5 } }
    ]
  },
  {
    text: "A drought threatens your crops. Do you ration food?",
    choices: [
      { text: "Yes, ration strictly", effects: { food: +10, morale: -15, rep: -5 } },
      { text: "No, feed the people", effects: { food: -20, morale: +10, rep: +5 } }
    ]
  },
  {
    text: "A foreign emissary offers an alliance. Do you accept?",
    choices: [
      { text: "Yes, strengthen ties", effects: { rep: +10, gold: -10 } },
      { text: "No, remain independent", effects: { rep: -5, morale: +5 } }
    ]
  },
  {
    text: "A fire destroys part of the capital. Rebuild or relocate?",
    choices: [
      { text: "Rebuild", effects: { gold: -30, morale: +10 } },
      { text: "Relocate", effects: { gold: -10, morale: -10, rep: -5 } }
    ]
  },
  {
    text: "A prophet warns of a coming storm. Do you prepare?",
    choices: [
      { text: "Yes, stockpile supplies", effects: { food: +10, gold: -15 } },
      { text: "Ignore the warning", effects: { morale: -10, food: -20 } }
    ]
  },
  {
    text: "A guild demands tax exemptions. Do you grant them?",
    choices: [
      { text: "Yes, keep them happy", effects: { gold: -20, rep: +10 } },
      { text: "No, enforce fairness", effects: { rep: -5, morale: +5 } }
    ]
  },
  {
    text: "A comet is seen in the sky. People panic. How do you respond?",
    choices: [
      { text: "Declare it a good omen", effects: { morale: +10, rep: +5 } },
      { text: "Do nothing", effects: { morale: -10 } }
    ]
  },
  {
    text: "A neighboring king proposes a royal marriage. Accept?",
    choices: [
      { text: "Yes, unite our houses", effects: { rep: +15, gold: -10 } },
      { text: "No, we stand alone", effects: { rep: -10, morale: -5 } }
    ]
  },
  {
    text: "A thief steals from the treasury. Punish or pardon?",
    choices: [
      { text: "Punish harshly", effects: { morale: -10, rep: +5 } },
      { text: "Pardon with warning", effects: { morale: +5, rep: -5 } }
    ]
  },
  {
    text: "A festival is proposed to lift spirits. Fund it?",
    choices: [
      { text: "Yes, boost morale", effects: { gold: -20, morale: +20 } },
      { text: "No, too expensive", effects: { morale: -10 } }
    ]
  },
  {
    text: "A scholar offers to teach your people. Support him?",
    choices: [
      { text: "Yes, invest in knowledge", effects: { gold: -15, rep: +10 } },
      { text: "No, not now", effects: { rep: -5 } }
    ]
  },
  {
    text: "A mysterious illness spreads. Fund healers?",
    choices: [
      { text: "Yes, protect the people", effects: { gold: -20, morale: +10, rep: +5 } },
      { text: "No, let it pass", effects: { morale: -15, rep: -10 } }
    ]
  },
  {
    text: "A general suggests expanding the army. Approve?",
    choices: [
      { text: "Yes, prepare for war", effects: { gold: -25, morale: +10, rep: +5 } },
      { text: "No, focus on peace", effects: { morale: -5, rep: +5 } }
    ]
  },
  {
    text: "A dragon is spotted in the mountains. Send knights?",
    choices: [
      { text: "Yes, protect the realm", effects: { gold: -30, morale: +15, rep: +10 } },
      { text: "No, avoid conflict", effects: { morale: -10, rep: -10 } }
    ]
  }
];

// === GAME FLOW ===
function startMusic() {
  bgMusic = new Audio("audio/bgmusic.mp3");
  bgMusic.loop = true;
  bgMusic.volume = 0.5;
  bgMusic.muted = isMuted;
  bgMusic.play();
}

document.getElementById("start-button").addEventListener("click", () => {
  rulerName = document.getElementById("ruler-name").value || "The Nameless One";
  kingdomName = document.getElementById("kingdom-name").value || "The Forgotten Realm";

  document.getElementById("menu-screen").style.display = "none";
  startMusic();
  updateStats();
  deliverMail();
});

document.getElementById("how-to-play-button").addEventListener("click", () => {
  document.getElementById("info-screen").style.display = "flex";
});

function deliverMail() {
  const bgClasses = ["default", "war", "drought", "hurricane", "war", "drought", "default"];
  document.body.className = bgClasses[currentQuestion] || "default";

  mailman.classList.add("active");
  playSound("walking");

  setTimeout(() => {
    letter.style.display = "block";
    playSound("paperflap");
    showNotification("You have a new message!");
  }, 1500);
}

letter.addEventListener("click", () => {
  if (letterOpened) return;
  letterOpened = true;
  letter.style.display = "none";
  showQuestion();
});

function showQuestion() {
  let q = questions[currentQuestion];

  while (q && q.dependsOn && !q.dependsOn()) {
    currentQuestion++;
    q = questions[currentQuestion];
  }

  if (!q) return showEndgameMessage();

  questionUI.innerHTML = `<div id="question-text">${q.text}</div>`;
  q.choices.forEach(choice => {
    const btn = document.createElement("button");
    btn.textContent = choice.text;
    btn.addEventListener("click", () => handleChoice(q, choice));
    questionUI.appendChild(btn);
  });

  questionUI.style.display = "block";
}

function handleChoice(question, choice) {
  setTimeout(() => playSound("openmail"), 1000);
  history.push(`Q: ${question.text} → A: ${choice.text}`);

  for (let key in choice.effects) {
    if (key === "morale") morale += choice.effects[key];
    if (key === "gold") gold += choice.effects[key];
    if (key === "food") food += choice.effects[key];
    if (key === "rep") rep += choice.effects[key];
  }

  if (choice.outcome) choice.outcome();

  morale = Math.max(0, morale);
  gold = Math.max(0, gold);
  food = Math.max(0, food);
  rep = Math.max(0, Math.min(100, rep));

  currentQuestion++;

  // Plague penalty
  if (plagueActive && currentQuestion % 5 === 0) {
    population -= 100;
    showNotification("The plague continues to spread. Population declines.");
  }

  // Rep-based population growth
  if (currentQuestion % 3 === 0) {
    const growth = Math.floor(rep / 10);
    population += growth;
    showNotification(`Your reputation draws new settlers. Population +${growth}`);
  }

  updateStats();
  questionUI.style.display = "none";
  letterOpened = false;

  if (currentQuestion < questions.length) {
    setTimeout(deliverMail, 1000);
  } else {
    showEndgameMessage();
  }
}

// === UPDATE STATS ===
function updateStats() {
  stats.morale.textContent = morale;
  stats.gold.textContent = gold;
  stats.food.textContent = food;
  stats.tax.textContent = taxRate;
  stats.rep.textContent = rep;
  stats.population.textContent = population;
}

// === ENDGAME ===
function showEndgameMessage() {
  const message = `${rulerName} of ${kingdomName} — your reign is remembered in song and sorrow.`;
  typewriterEffect(message, endingText);
  historyLog.innerHTML = history.map(entry => `<p>${entry}</p>`).join("");
  endOverlay.style.display = "flex";
  playSound("openmail");
}

function endGame(message) {
  typewriterEffect(message, endingText);
  historyLog.innerHTML = history.map(entry => `<p>${entry}</p>`).join("");
  endOverlay.style.display = "flex";
  playSound("openmail");
}

// === REPLAY ===
document.getElementById("replay-button").addEventListener("click", () => {
  morale = 100;
  gold = 100;
  food = 100;
  rep = 50;
  population = 1000;
  plagueActive = false;
  taxRate = "Low";
  currentQuestion = 0;
  history = [];
  letterOpened = false;

  document.body.className = "default";
  endOverlay.style.display = "none";
  updateStats();
  deliverMail();
});

// === TOGGLES ===
document.getElementById("mute-toggle").addEventListener("click", () => {
  isMuted = !isMuted;
  if (bgMusic) bgMusic.muted = isMuted;
  document.getElementById("mute-toggle").textContent = isMuted ? "🔇" : "🔊";
});

document.getElementById("fullscreen-toggle").addEventListener("click", () => {
  const doc = document.documentElement;
  if (!document.fullscreenElement) {
    doc.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

// === SOUND ===
function playSound(name) {
  if (isMuted) return;
  const audio = new Audio(`audio/${name}.mp3`);
  audio.play();
}

// === NOTIFICATION ===
function showNotification(msg) {
  notification.textContent = msg;
  notification.classList.add("show");
  setTimeout(() => {
    notification.classList.remove("show");
  }, 3000);
}

// === TYPEWRITER EFFECT ===
function typewriterEffect(text, element, speed = 40) {
  let i = 0;
  element.textContent = "";
  const interval = setInterval(() => {
    element.textContent += text.charAt(i);
    i++;
    if (i >= text.length) clearInterval(interval);
  }, speed);
}
