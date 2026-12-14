const rangeItems = [[13, 19], [21, 29], [31, 39], [41, 49], [51, 59], [61, 69], [71, 79], [81, 89], [91, 99]]
  .map(([low, high]) => ({ low, high, selected: low === 21 && high === 29, custom: false }));
const rangesDiv = document.getElementById("ranges");
const rangeSummary = document.getElementById("rangeSummary");
const rangeError = document.getElementById("rangeError");

function updateRangeSummary() {
  const selectedCount = rangeItems.filter(range => range.selected).length;
  rangeSummary.textContent = `เลือกอยู่ ${selectedCount} ช่วง`;
}

function renderRangeOptions() {
  rangesDiv.replaceChildren();
  rangeItems.forEach(range => {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "range";
    checkbox.checked = range.selected;
    checkbox.dataset.low = range.low;
    checkbox.dataset.high = range.high;
    checkbox.addEventListener("change", () => {
      range.selected = checkbox.checked;
      updateRangeSummary();
    });
    label.append(checkbox, document.createTextNode(`${range.low}–${range.high}`));
    if (range.custom) label.classList.add("custom-range");
    rangesDiv.appendChild(label);
  });
  updateRangeSummary();
}
renderRangeOptions();

document.getElementById("addRangeBtn").addEventListener("click", () => {
  let low = Number(document.getElementById("customRangeMin").value);
  let high = Number(document.getElementById("customRangeMax").value);
  if (!Number.isInteger(low) || !Number.isInteger(high) || low < 1 || high < 1 || low > 999 || high > 999) {
    rangeError.textContent = "ใส่เลขช่วง 1–999";
    return;
  }
  if (low > high) [low, high] = [high, low];
  const existing = rangeItems.find(range => range.low === low && range.high === high);
  if (existing) existing.selected = true;
  else rangeItems.push({ low, high, selected: true, custom: true });
  rangeError.textContent = "";
  renderRangeOptions();
});

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function makeTrainer(questionEl, answerEl, feedbackEl, factsEl, stats, startButton, getPair) {
  let a = 0, b = 0, active = false, waiting = false;
  let total = 0, correct = 0, streak = 0, totalTime = 0, startedAt = 0;
  let wrongQueue = [], feedbackTimer;

  function updateStats() {
    stats.accuracy.textContent = `Accuracy: ${total ? Math.round(correct / total * 100) : 0}%`;
    stats.average.textContent = `Average: ${correct ? (totalTime / correct).toFixed(2) : "0.00"} s`;
    stats.streak.textContent = `Streak: ${streak}`;
  }
  function nextQuestion() {
    if (!active) return;
    waiting = false;
    if (wrongQueue.length && Math.random() < .3) ({ a, b } = wrongQueue.shift());
    else {
      const pair = getPair();
      if (!pair) { active = false; startButton.textContent = "Start"; questionEl.textContent = "ตรวจการตั้งค่าอีกครั้ง"; return; }
      ({ a, b } = pair);
    }
    questionEl.textContent = `${a} × ${b}`;
    answerEl.value = "";
    startedAt = performance.now();
  }
  function submit() {
    if (!active || waiting || !answerEl.value) return;
    const elapsed = (performance.now() - startedAt) / 1000;
    total++;
    if (Number(answerEl.value) === a * b) {
      correct++; streak++; totalTime += elapsed;
      feedbackEl.textContent = "Correct ✓";
      showAnswerFlash("correct");
      factsEl.innerHTML = `<div>${a * b} ÷ ${a} = ${b}</div><div>${a * b} ÷ ${b} = ${a}</div>`;
      feedbackEl.style.color = "";
    } else {
      streak = 0; wrongQueue.push({ a, b }); factsEl.innerHTML = "";
      feedbackEl.textContent = `Answer: ${a * b}`;
      feedbackEl.style.color = "#ff8585";
      showAnswerFlash("wrong");
    }
    updateStats(); waiting = true;
    feedbackTimer = setTimeout(() => { feedbackEl.textContent = ""; waiting = false; nextQuestion(); }, 800);
  }
  function showAnswerFlash(result) {
    const questionPanel = questionEl.closest(".question-panel");
    questionPanel.classList.remove("correct-flash", "wrong-flash");
    void questionPanel.offsetWidth;
    questionPanel.classList.add(`${result}-flash`);
  }
  startButton.addEventListener("click", () => {
    clearTimeout(feedbackTimer); total = correct = streak = totalTime = 0; wrongQueue = [];
    active = true; waiting = false; feedbackEl.textContent = ""; factsEl.innerHTML = "";
    startButton.textContent = "Restart"; updateStats(); nextQuestion();
  });
  return { submit, append(key) {
    if (!active || waiting) return;
    if (key === "enter") submit();
    else if (key === "backspace") answerEl.value = answerEl.value.slice(0, -1);
    else answerEl.value += key;
  } };
}

const mainAnswer = document.getElementById("answer");
const mainTrainer = makeTrainer(
  document.getElementById("question"), mainAnswer,
  document.getElementById("feedback"), document.getElementById("divisionFacts"),
  { accuracy: document.getElementById("accuracy"), average: document.getElementById("average"), streak: document.getElementById("streak") },
  document.getElementById("startBtn"),
  () => {
    const selected = [...document.querySelectorAll(".range:checked")]
      .map(input => [Number(input.dataset.low), Number(input.dataset.high)]);
    let min = Number(document.getElementById("minMultiplier").value);
    let max = Number(document.getElementById("maxMultiplier").value);
    if (!selected.length || !Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < 1) return null;
    if (min > max) [min, max] = [max, min];
    const [lo, hi] = selected[randomInt(0, selected.length - 1)];
    let a = randomInt(lo, hi), b = randomInt(min, max);
    if (Math.random() < .5) [a, b] = [b, a];
    return { a, b };
  }
);

function bindKeypad(container, trainer, input) {
  container.querySelectorAll(".num-btn").forEach(button => {
    button.type = "button";
    button.addEventListener("click", () => {
      button.classList.remove("tap-feedback");
      void button.offsetWidth;
      button.classList.add("tap-feedback");
      setTimeout(() => button.classList.remove("tap-feedback"), 180);
      trainer.append(button.dataset.key);
    });
  });
  input.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); trainer.submit(); } });
}
bindKeypad(document.getElementById("numpad"), mainTrainer, mainAnswer);

const tableNum = document.getElementById("tableNum");
const fromNum = document.getElementById("fromNum");
const toNum = document.getElementById("toNum");
const tableResult = document.getElementById("result");
function readTableSettings() {
  let n = Number(tableNum.value), from = Number(fromNum.value), to = Number(toNum.value);
  if (![n, from, to].every(Number.isInteger) || n < 1 || n > 99 || from < 1 || to < 1 || from > 100 || to > 100) return null;
  if (from > to) [from, to] = [to, from];
  return { n, from, to };
}
function renderTable() {
  const settings = readTableSettings();
  if (!settings) { tableResult.innerHTML = '<div class="msg">ใส่แม่ 1–99 และช่วงตัวคูณ 1–100</div>'; return; }
  tableResult.innerHTML = Array.from({ length: settings.to - settings.from + 1 }, (_, index) => {
    const multiplier = settings.from + index;
    return `<div class="row"><span class="expr">${settings.n} × ${multiplier}</span><span class="eq">=</span><span class="ans">${settings.n * multiplier}</span></div>`;
  }).join("");
}
[tableNum, fromNum, toNum].forEach(input => input.addEventListener("input", renderTable));
renderTable();

const tableAnswer = document.getElementById("tableAnswer");
const tableTrainer = makeTrainer(
  document.getElementById("tableQuestion"), tableAnswer,
  document.getElementById("tableFeedback"), document.getElementById("tableDivisionFacts"),
  { accuracy: document.getElementById("tableAccuracy"), average: document.getElementById("tableAverage"), streak: document.getElementById("tableStreak") },
  document.getElementById("tableStartBtn"),
  () => {
    const settings = readTableSettings();
    if (!settings) return null;
    let a = settings.n, b = randomInt(settings.from, settings.to);
    if (Math.random() < .5) [a, b] = [b, a];
    return { a, b };
  }
);
bindKeypad(document.getElementById("tableNumpad"), tableTrainer, tableAnswer);

const trainingView = document.getElementById("trainingPageView");
const tableView = document.getElementById("tablePageView");
const showTraining = document.getElementById("showTraining");
const showTable = document.getElementById("showTable");
const tableListView = document.getElementById("tableListView");
const tablePracticeView = document.getElementById("tablePracticeView");
const showTableList = document.getElementById("showTableList");
const showTablePractice = document.getElementById("showTablePractice");
function showAppPage(page, updateAddress = true) {
  const onTable = page === "table";
  trainingView.classList.toggle("hidden", onTable);
  tableView.classList.toggle("hidden", !onTable);
  showTraining.classList.toggle("active", !onTable);
  showTable.classList.toggle("active", onTable);
  if (updateAddress) history.replaceState(null, "", onTable ? "#table" : "#practice");
  if (onTable) renderTable();
}
function showTableTab(practice) {
  tableListView.classList.toggle("hidden", practice);
  tablePracticeView.classList.toggle("hidden", !practice);
  showTableList.classList.toggle("active", !practice);
  showTablePractice.classList.toggle("active", practice);
  if (practice) renderTable();
}
showTraining.addEventListener("click", () => showAppPage("practice"));
showTable.addEventListener("click", () => showAppPage("table"));
showTableList.addEventListener("click", () => showTableTab(false));
showTablePractice.addEventListener("click", () => showTableTab(true));
if (location.hash === "#table") showAppPage("table", false);

const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
  const light = document.documentElement.dataset.theme !== "light";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  if (light) {
    document.documentElement.dataset.bulb = "on";
  } else {
    document.documentElement.dataset.bulb = "cooling";
    setTimeout(() => { delete document.documentElement.dataset.bulb; }, 520);
  }
  themeToggle.setAttribute("aria-pressed", String(light));
  themeToggle.setAttribute("aria-label", light ? "เปิดโหมดมืด" : "เปิดโหมดสว่าง");
  themeToggle.classList.toggle("showing-sun", !light);
});
