const STORAGE_KEY = "wrong-notebook-v1";
const THEME_KEY = "wrong-notebook-theme";

const seedProblems = [
  { id: crypto.randomUUID(), subject: "전기응용", difficulty: "보통", question: "단상 변압기의 권선비가 10이고 1차 전압이 220V일 때, 2차 전압은?", myAnswer: "22V", correctAnswer: "22V", memo: "권선비는 1차/2차 전압비와 같다.", createdAt: Date.now() - 86400000, reviews: 2, correctReviews: 1, mastered: false },
  { id: crypto.randomUUID(), subject: "전력공학", difficulty: "어려움", question: "송전선의 전압 강하를 줄이기 위해 사용하는 가장 효과적인 방법은?", myAnswer: "선로 저항 증가", correctAnswer: "전압 개선 또는 무효율 콘덴서 설치", memo: "송전선의 리액턴스를 보상하면 전압 강하를 줄일 수 있다.", createdAt: Date.now() - 172800000, reviews: 1, correctReviews: 0, mastered: false },
  { id: crypto.randomUUID(), subject: "전기기기", difficulty: "쉬움", question: "직류전동기의 역기전력은 어떤 조건에서 가장 커지는가?", myAnswer: "속도가 낮을 때", correctAnswer: "속도가 높을 때", memo: "역기전력은 속도와 비례한다.", createdAt: Date.now() - 259200000, reviews: 3, correctReviews: 3, mastered: true },
  { id: crypto.randomUUID(), subject: "회로이론", difficulty: "보통", question: "직렬 RLC 회로에서 공진 주파수는 무엇으로 결정되는가?", myAnswer: "R과 L", correctAnswer: "L과 C", memo: "공진 주파수는 1 / (2π√LC)이다.", createdAt: Date.now() - 345600000, reviews: 1, correctReviews: 1, mastered: true },
  { id: crypto.randomUUID(), subject: "전기응용", difficulty: "어려움", question: "삼상 유도전동기의 회전자 속도와 동기 속도의 차이를 무엇이라 하는가?", myAnswer: "슬립", correctAnswer: "슬립", memo: "슬립은 동기 속도와 회전자 속도의 차이를 동기 속도로 나눈 값.", createdAt: Date.now() - 432000000, reviews: 0, correctReviews: 0, mastered: false }
];

let problems = loadProblems();
let reviewQueue = [];
let reviewIndex = 0;
let reviewCorrect = 0;

function loadProblems() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored : seedProblems;
  } catch {
    return seedProblems;
  }
}

function saveProblems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(problems));
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const diff = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (diff <= 0) return "오늘";
  if (diff === 1) return "어제";
  return `${diff}일 전`;
}

function updateDashboard() {
  document.getElementById("totalCount").textContent = problems.length;
  const today = problems.filter(p => new Date(p.createdAt).toDateString() === new Date().toDateString()).length;
  document.getElementById("todayReviewCount").textContent = today;
  const totalReviews = problems.reduce((sum, p) => sum + (p.reviews || 0), 0);
  const correctReviews = problems.reduce((sum, p) => sum + (p.correctReviews || 0), 0);
  document.getElementById("accuracyCount").textContent = totalReviews ? `${Math.round(correctReviews / totalReviews * 100)}%` : "0%";
  document.getElementById("reviewBadge").textContent = problems.filter(p => !p.mastered).length;
  const goalTarget = 15;
  const goalDone = Math.min(problems.filter(p => p.reviews > 0).length, goalTarget);
  document.getElementById("goalDone").textContent = goalDone;
  document.getElementById("goalTarget").textContent = goalTarget;
  document.getElementById("goalPercent").textContent = `${Math.round(goalDone / goalTarget * 100)}%`;
  document.getElementById("goalBar").style.width = `${goalDone / goalTarget * 100}%`;

  const container = document.getElementById("dashboardProblems");
  const needed = problems.filter(p => !p.mastered).slice(0, 3);
  container.innerHTML = needed.length ? needed.map(problemCard).join("") : `<div class="empty-state show" style="grid-column:1/-1"><div>✓</div><h3>오늘의 복습을 모두 완료했어요!</h3><p>새 오답을 기록하거나 잠시 쉬어가세요.</p></div>`;
}

function problemCard(p) {
  return `<article class="problem-card" data-id="${p.id}">
    <div class="card-top"><span class="subject-pill">${escapeHTML(p.subject)}</span><span class="difficulty">${escapeHTML(p.difficulty)}</span></div>
    <h3>${escapeHTML(p.question)}</h3>
    <div class="card-meta"><span>${formatDate(p.createdAt)} 기록</span><strong>${p.reviews || 0}회 복습</strong></div>
  </article>`;
}

function renderList() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const subject = document.getElementById("subjectFilter").value;
  const status = document.getElementById("statusFilter").value;
  const filtered = problems.filter(p => {
    const haystack = `${p.question} ${p.subject} ${p.memo} ${p.correctAnswer}`.toLowerCase();
    return (!query || haystack.includes(query)) &&
      (subject === "all" || p.subject === subject) &&
      (status === "all" || (status === "mastered" ? p.mastered : !p.mastered));
  });
  document.getElementById("problemList").innerHTML = filtered.map((p, i) => `
    <article class="problem-row" data-id="${p.id}">
      <div class="problem-row-main"><div class="problem-number">${String(i + 1).padStart(2, "0")}</div><div class="problem-copy">
        <h3>${escapeHTML(p.question)}</h3><p>${escapeHTML(p.subject)} · ${escapeHTML(p.difficulty)} · ${formatDate(p.createdAt)} · ${p.reviews || 0}회 복습</p>
      </div></div>
      <div class="problem-actions"><span class="status-badge ${p.mastered ? "mastered" : "review"}">${p.mastered ? "완료" : "복습 필요"}</span><button class="delete-button" data-delete="${p.id}" aria-label="삭제">×</button></div>
    </article>`).join("");
  document.getElementById("emptyState").classList.toggle("show", filtered.length === 0);
  updateSubjectOptions();
}

function updateSubjectOptions() {
  const subjects = [...new Set(problems.map(p => p.subject))].sort();
  const filter = document.getElementById("subjectFilter");
  const current = filter.value;
  filter.innerHTML = `<option value="all">전체 과목</option>${subjects.map(s => `<option>${escapeHTML(s)}</option>`).join("")}`;
  filter.value = subjects.includes(current) ? current : "all";
  document.getElementById("subjectOptions").innerHTML = subjects.map(s => `<option value="${escapeHTML(s)}"></option>`).join("");
}

function switchView(view) {
  document.querySelectorAll(".view").forEach(el => el.classList.remove("active"));
  document.getElementById(`${view}View`).classList.add("active");
  document.querySelectorAll(".nav-item[data-view]").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  const titles = { dashboard: "오늘도 한 걸음!", notebook: "오답 목록", review: "복습하기", stats: "학습 통계" };
  document.getElementById("pageTitle").textContent = titles[view];
  document.getElementById("sidebar").classList.remove("open");
  if (view === "notebook") renderList();
  if (view === "stats") renderStats();
}

function openModal() {
  document.getElementById("modalBackdrop").classList.add("open");
  document.getElementById("modalBackdrop").setAttribute("aria-hidden", "false");
  setTimeout(() => document.getElementById("subjectInput").focus(), 50);
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
  document.getElementById("modalBackdrop").setAttribute("aria-hidden", "true");
  document.getElementById("problemForm").reset();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function startReview() {
  reviewQueue = problems.filter(p => !p.mastered);
  reviewIndex = 0;
  reviewCorrect = 0;
  if (!reviewQueue.length) {
    showToast("복습할 문제가 없어요. 새 오답을 추가해 보세요!");
    return;
  }
  switchView("review");
  renderReview();
}

function renderReview() {
  const p = reviewQueue[reviewIndex];
  document.getElementById("reviewProgressText").textContent = `복습 ${reviewIndex + 1} / ${reviewQueue.length}`;
  document.getElementById("reviewProgressBar").style.width = `${(reviewIndex / reviewQueue.length) * 100}%`;
  document.getElementById("quizSubject").textContent = p.subject;
  document.getElementById("quizDifficulty").textContent = p.difficulty;
  document.getElementById("quizQuestion").textContent = p.question;
  document.getElementById("answerArea").className = "answer-area";
  document.getElementById("answerArea").innerHTML = `<p>정답을 확인하고 스스로 채점해 보세요.</p><button class="secondary-button" id="showAnswer">정답 보기</button>`;
  document.getElementById("showAnswer").addEventListener("click", revealAnswer);
  document.getElementById("reviewActions").style.visibility = "hidden";
}

function revealAnswer() {
  const p = reviewQueue[reviewIndex];
  document.getElementById("answerArea").className = "answer-area revealed";
  document.getElementById("answerArea").innerHTML = `<p><strong>정답:</strong> ${escapeHTML(p.correctAnswer)}</p>${p.memo ? `<p><strong>메모:</strong> ${escapeHTML(p.memo)}</p>` : ""}`;
  document.getElementById("reviewActions").style.visibility = "visible";
}

function recordReview(result) {
  const p = reviewQueue[reviewIndex];
  p.reviews = (p.reviews || 0) + 1;
  if (result === "correct") {
    p.correctReviews = (p.correctReviews || 0) + 1;
    reviewCorrect++;
    p.mastered = p.correctReviews >= 2;
  } else {
    p.mastered = false;
  }
  saveProblems();
  reviewIndex++;
  if (reviewIndex >= reviewQueue.length) {
    document.getElementById("quizCard").innerHTML = `<div style="text-align:center;padding:65px 10px"><div style="font-size:48px">🎉</div><h2>복습 완료!</h2><p>${reviewQueue.length}문제 중 ${reviewCorrect}문제를 맞혔어요.</p><button class="primary-button" id="finishReview">홈으로 돌아가기</button></div>`;
    document.getElementById("reviewActions").style.visibility = "hidden";
    document.getElementById("reviewProgressBar").style.width = "100%";
    document.getElementById("reviewProgressText").textContent = "복습 완료";
    document.getElementById("finishReview").addEventListener("click", () => { updateDashboard(); switchView("dashboard"); });
  } else renderReview();
}

function renderStats() {
  const totalReviews = problems.reduce((s,p) => s + (p.reviews || 0), 0);
  const correct = problems.reduce((s,p) => s + (p.correctReviews || 0), 0);
  document.getElementById("statsTotal").textContent = problems.length;
  document.getElementById("statsReviews").textContent = totalReviews;
  document.getElementById("statsAccuracy").textContent = totalReviews ? `${Math.round(correct / totalReviews * 100)}%` : "0%";
  const values = [2, 4, 3, 6, 5, 8, problems.filter(p => new Date(p.createdAt).toDateString() === new Date().toDateString()).length];
  const days = ["월","화","수","목","금","토","일"];
  document.getElementById("barChart").innerHTML = values.map((v,i) => `<div class="bar-column"><div class="bar" style="height:${Math.max(8, v / 8 * 100)}%"></div><span>${days[i]}</span></div>`).join("");
  const bySubject = {};
  problems.forEach(p => bySubject[p.subject] = (bySubject[p.subject] || 0) + 1);
  const max = Math.max(...Object.values(bySubject), 1);
  document.getElementById("subjectStats").innerHTML = Object.entries(bySubject).map(([subject,count]) => `<div class="subject-row"><span>${escapeHTML(subject)}</span><div class="progress"><span style="width:${count/max*100}%"></span></div><strong>${count}</strong></div>`).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const now = new Date();
  document.getElementById("todayLabel").textContent = now.toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
  if (localStorage.getItem(THEME_KEY) === "dark") document.body.classList.add("dark");
  updateDashboard();
  renderList();

  document.querySelectorAll("[data-view]").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.go)));
  document.getElementById("startReview").addEventListener("click", startReview);
  document.getElementById("menuButton").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
  document.getElementById("searchToggle").addEventListener("click", () => { switchView("notebook"); setTimeout(() => document.getElementById("searchInput").focus(), 50); });
  document.getElementById("addButton").addEventListener("click", openModal);
  document.getElementById("addButtonSecondary").addEventListener("click", openModal);
  document.getElementById("emptyAdd").addEventListener("click", openModal);
  document.getElementById("closeModal").addEventListener("click", closeModal);
  document.getElementById("cancelModal").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", e => { if (e.target.id === "modalBackdrop") closeModal(); });
  document.getElementById("searchInput").addEventListener("input", renderList);
  document.getElementById("subjectFilter").addEventListener("change", renderList);
  document.getElementById("statusFilter").addEventListener("change", renderList);
  document.getElementByById("problemList").addEventListener("click", e => {
    const button = e.target.closest("[data-delete]");
    if (!button) return;
    if (confirm("이 오답을 삭제할까요?")) {
      problems = problems.filter(p => p.id !== button.dataset.delete);
      saveProblems(); updateDashboard(); renderList(); showToast("오답이 삭제되었습니다.");
    }
  });
  document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem(THEME_KEY, document.body.classList.contains("dark") ? "dark" : "light");
  });
  document.getElementById("problemForm").addEventListener("submit", e => {
    e.preventDefault();
    problems.unshift({
      id: crypto.randomUUID(),
      subject: document.getElementById("subjectInput").value.trim(),
      difficulty: document.getElementById("difficultyInput").value,
      question: document.getElementById("questionInput").value.trim(),
      myAnswer: document.getElementById("myAnswerInput").value.trim(),
      correctAnswer: document.getElementById("correctAnswerInput").value.trim(),
      memo: document.getElementById("memoInput").value.trim(),
      createdAt: Date.now(), reviews: 0, correctReviews: 0, mastered: false
    });
    saveProblems(); closeModal(); updateDashboard(); renderList(); showToast("오답이 저장되었습니다.");
  });
  document.querySelectorAll("[data-result]").forEach(btn => btn.addEventListener("click", () => recordReview(btn.dataset.result)));
});
