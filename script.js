const tiers = [
  { name: "나무 막대기", chance: 99, cost: 25, sell: 10, image: "검/막대기.png" },
  { name: "나무 검", chance: 88, cost: 30, sell: 25, image: "검/나무검.png" },
  { name: "돌검", chance: 74, cost: 45, sell: 55, image: "검/돌검.png" },
  { name: "구리검", chance: 62, cost: 80, sell: 120, image: "검/구리검.png" },
  { name: "철검", chance: 50, cost: 120, sell: 140, image: "검/철검.png" },
  { name: "강철검", chance: 38, cost: 180, sell: 210, image: "검/강철검.png" },
  { name: "은검", chance: 26, cost: 260, sell: 300, image: "검/은검.png" },
  { name: "금검", chance: 16, cost: 360, sell: 420, image: "검/금검.png" },
  { name: "다이아 검", chance: 9, cost: 500, sell: 600, image: "검/다이아검.png" },
  { name: "신화 검", chance: 3, cost: null, sell: 1000, image: "검/신화검.png" }
];

const state = {
  level: 0,
  attempts: 0,
  success: 0,
  fail: 0,
  best: 0,
  gold: 1500
};

const currentName = document.getElementById("currentName");
const chanceLabel = document.getElementById("chanceLabel");
const attemptsLabel = document.getElementById("attemptsLabel");
const successLabel = document.getElementById("successLabel");
const failLabel = document.getElementById("failLabel");
const statusText = document.getElementById("statusText");
const bestLabel = document.getElementById("bestLabel");
const progressFill = document.getElementById("progressFill");
const logBox = document.getElementById("log");
const upgradeBtn = document.getElementById("upgradeBtn");
const sellBtn = document.getElementById("sellBtn");
const tierTable = document.getElementById("tierTable");
const swordImage = document.getElementById("swordImage");
const spriteLabel = document.getElementById("spriteLabel");
const spriteHint = document.getElementById("spriteHint");
const toast = document.getElementById("toast");
let toastTimer = null;
const costLabel = document.getElementById("costLabel");
const goldSticky = document.getElementById("goldSticky");
const startScreen = document.getElementById("startScreen");
const startBtn = document.getElementById("startBtn");
const gameWrap = document.getElementById("gameWrap");
let hasStarted = false;

function formatChance(value) {
  return value !== null ? `${value}%` : "완료";
}

function getNextChance(level) {
  if (level >= tiers.length - 1) return null;
  return tiers[level].chance;
}

function getUpgradeCost(level) {
  return tiers[level].cost;
}

function getSellPrice(level) {
  return tiers[level].sell ?? 0;
}

function updateSprite(level) {
  const tier = tiers[level];
  swordImage.src = tier.image;
  swordImage.alt = `${tier.name} 스프라이트`;
}

function updateUI() {
  const levelInfo = tiers[state.level];
  const nextChance = getNextChance(state.level);
  const nextName = tiers[state.level + 1]?.name;
  const cost = getUpgradeCost(state.level);
  const sellPrice = getSellPrice(state.level);

  currentName.textContent = levelInfo.name;
  spriteLabel.textContent = levelInfo.name;
  spriteHint.textContent = nextChance !== null ? `다음: ${nextName}` : "최종 단계에 도달했습니다";
  updateSprite(state.level);
  chanceLabel.textContent = formatChance(nextChance);
  statusText.textContent = nextChance !== null
    ? `다음 단계: ${nextName} · 성공 확률 ${nextChance}% · 비용 ${cost}G`
    : "최고 단계 달성! 더 이상 강화할 수 없습니다";

  attemptsLabel.textContent = `${state.attempts}회`;
  successLabel.textContent = state.success;
  failLabel.textContent = state.fail;
  bestLabel.textContent = `최고 등급: ${tiers[state.best].name}`;
  progressFill.style.width = `${(state.level / (tiers.length - 1)) * 100}%`;
  costLabel.textContent = cost !== null ? `${cost}G` : "-";
  sellBtn.textContent = `판매하기 (+${sellPrice}G)`;
  goldSticky.textContent = `${state.gold} G`;

  const canAfford = cost !== null && state.gold >= cost;
  upgradeBtn.disabled = nextChance === null || !canAfford;
  if (nextChance === null) {
    upgradeBtn.textContent = "강화 불가";
  } else if (!canAfford) {
    upgradeBtn.textContent = `강화하기 (${cost}G 필요)`;
  } else {
    upgradeBtn.textContent = `강화하기 (${cost}G)`;
  }
  renderTable();
}

function renderTable() {
  tierTable.innerHTML = "";
  tiers.forEach((tier, idx) => {
    const row = document.createElement("tr");
    const step = document.createElement("td");
    const name = document.createElement("td");
    const chance = document.createElement("td");

    step.textContent = idx + 1;
    name.textContent = tier.name;

    const isCurrent = state.level === idx;
    const isMax = idx === tiers.length - 1;
    const tag = document.createElement("span");
    tag.classList.add("tag");
    if (isCurrent) tag.classList.add("success");
    if (isMax) tag.classList.add("max");
    tag.textContent = isMax ? "최종" : `${tier.chance}%`;
    chance.appendChild(tag);

    row.appendChild(step);
    row.appendChild(name);
    row.appendChild(chance);
    tierTable.appendChild(row);
  });
}

function addLog(success, prev, next) {
  const entry = document.createElement("div");
  entry.className = "log-entry";

  const text = document.createElement("div");
  text.className = "log-text";

  const title = document.createElement("strong");
  title.textContent = success ? "강화 성공!" : "강화 실패...";
  title.style.color = success ? "var(--success)" : "var(--fail)";

  const detail = document.createElement("span");
  detail.textContent = success
    ? `${prev} ➜ ${next}`
    : `${prev} 실패, ${next} 단계로 하락`;

  const time = document.createElement("div");
  time.className = "log-time";
  const now = new Date();
  time.textContent = now.toLocaleTimeString();

  text.appendChild(title);
  text.appendChild(detail);
  entry.appendChild(text);
  entry.appendChild(time);

  logBox.prepend(entry);
}

function addSellLog(prev, value) {
  const entry = document.createElement("div");
  entry.className = "log-entry";

  const text = document.createElement("div");
  text.className = "log-text";

  const title = document.createElement("strong");
  title.textContent = "판매 완료";
  title.style.color = "var(--success)";

  const detail = document.createElement("span");
  detail.textContent = `${prev} 판매하고 +${value}G 획득`;

  const time = document.createElement("div");
  time.className = "log-time";
  const now = new Date();
  time.textContent = now.toLocaleTimeString();

  text.appendChild(title);
  text.appendChild(detail);
  entry.appendChild(text);
  entry.appendChild(time);

  logBox.prepend(entry);
}

function showToast(message, type = "success") {
  toast.textContent = message;
  toast.classList.toggle("fail", type === "fail");
  toast.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function attemptUpgrade() {
  const chance = getNextChance(state.level);
  if (chance === null) return;

  const cost = getUpgradeCost(state.level);
  if (cost !== null && state.gold < cost) {
    showToast("골드가 부족합니다!", "fail");
    return;
  }

  const prevName = tiers[state.level].name;
  const success = Math.random() * 100 < chance;

  if (cost !== null) state.gold -= cost;
  state.attempts += 1;
  if (success) {
    state.level += 1;
    state.success += 1;
    if (state.level > state.best) state.best = state.level;
    showToast(`${tiers[state.level].name} 강화 성공! 축하합니다!`, "success");
    addLog(true, prevName, tiers[state.level].name);
  } else {
    state.fail += 1;
    if (state.level > 0) state.level -= 1;
    showToast(`강화 실패... ${prevName} → ${tiers[state.level].name}`, "fail");
    addLog(false, prevName, tiers[state.level].name);
  }
  updateUI();
}

function sellWeapon() {
  const currentTier = tiers[state.level];
  const value = getSellPrice(state.level);
  if (state.level === 0 || !value) {
    showToast("나무 막대기는 판매할 수 없습니다", "fail");
    return;
  }
  state.gold += value;
  const prevName = currentTier.name;
  state.level = 0;
  addSellLog(prevName, value);
  showToast(`${prevName} 판매! +${value}G`, "success");
  updateUI();
}

upgradeBtn.addEventListener("click", attemptUpgrade);
sellBtn.addEventListener("click", sellWeapon);

// 최초 렌더
renderTable();
updateUI();

startBtn.addEventListener("click", () => {
  if (hasStarted) return;
  hasStarted = true;
  startScreen.classList.add("slide-out");
  gameWrap.classList.remove("game-hidden");
  goldSticky.classList.remove("gold-hidden");
});

startScreen.addEventListener("animationend", () => {
  if (startScreen.classList.contains("slide-out")) {
    startScreen.classList.add("hidden");
  }
});
