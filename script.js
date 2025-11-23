// 🔗 여기에 선생님 Apps Script 웹 앱 URL 넣기
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwEBchS6ZjogPQ-D-zyDcCjtIu9gNYQJtxo4LgEhKIj9MBeiMYNB14E0XG6n8xZRm4m/exec";

// DOM 요소들
const levelButtons = document.querySelectorAll(".level-btn");
const submitBtn = document.getElementById("submit-btn");
const avgDisplay = document.getElementById("avg");
const countDisplay = document.getElementById("count");
const thermoFill = document.getElementById("thermo-fill");
const statusText = document.getElementById("status-text");
const missionText = document.getElementById("mission-text");
const emotionLog = document.getElementById("emotion-log");
const wordCloudContainer = document.getElementById("word-cloud");

let selectedLevel = null;

// 레벨 선택
levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    levelButtons.forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedLevel = Number(btn.dataset.level);
  });
});

// 제출하기 (중복 방지 포함)
submitBtn.addEventListener("click", async () => {
  if (submitBtn.disabled) return; // 이미 눌렸으면 중단

  submitBtn.disabled = true;
  submitBtn.textContent = "제출 중...";

  const name = document.getElementById("name").value.trim();
  const keywords = document.getElementById("keywords").value.trim();

  if (!selectedLevel) {
    alert("기분 점수(1~5)를 선택해주세요!");
    submitBtn.disabled = false;
    submitBtn.textContent = "제출하기";
    return;
  }

  const formData = new URLSearchParams();
  formData.append("name", name);
  formData.append("level", String(selectedLevel));
  formData.append("keywords", keywords);

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (data.result === "success") {
      showToast("✅ 제출 완료!");
      document.getElementById("keywords").value = "";
      levelButtons.forEach((b) => b.classList.remove("selected"));
      selectedLevel = null;

      fetchAndDisplayData();
    } else {
      alert("저장 실패: " + (data.message || "알 수 없는 오류"));
    }
  } catch (err) {
    alert("통신 오류가 발생했습니다!");
  }

  submitBtn.disabled = false;
  submitBtn.textContent = "제출하기";
});

// 전체 데이터 가져오고 오늘 데이터만 표시
async function fetchAndDisplayData() {
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=getAllData`);
    const allData = await res.json();

    const todayStr = new Date().toLocaleDateString("ko-KR", {
      timeZone: "Asia/Seoul",
    });

    const todaysData = allData.filter((entry) => {
      const d = new Date(entry.timestamp);
      const dKST = d.toLocaleDateString("ko-KR", {
        timeZone: "Asia/Seoul",
      });
      return dKST === todayStr;
    });

    updateTodayDisplay(todaysData);
    updateWordCloud(todaysData);

  } catch {
    statusText.textContent = "데이터를 불러오는 데 문제가 발생했습니다.";
  }
}

// 오늘 온도계 표시
function updateTodayDisplay(data) {
  if (!data || data.length === 0) {
    countDisplay.textContent = "0";
    avgDisplay.textContent = "0.0";
    thermoFill.style.height = "0%";
    statusText.textContent = "아직 오늘 기록이 없습니다.";
    missionText.textContent = "오늘의 첫 체크인을 남겨보세요!";
    emotionLog.innerHTML = "";
    return;
  }

  const count = data.length;
  const avg = data.reduce((s, e) => s + Number(e.level), 0) / count;

  countDisplay.textContent = count;
  avgDisplay.textContent = avg.toFixed(1);

  const height = ((avg - 1) / 4) * 100;
  thermoFill.style.height = height + "%";

  let statusMsg = `오늘 ${count}명이 참여했어요. 평균 ${avg.toFixed(1)}점`;

  if (avg >= 4) statusMsg += " 😊 분위기가 아주 좋네요!";
  else if (avg >= 2.5) statusMsg += " 🙂 무난한 하루예요.";
  else statusMsg += " 🫤 오늘 컨디션이 조금 내려가 있네요.";

  statusText.textContent = statusMsg;

  emotionLog.innerHTML = data
    .slice(-5)
    .reverse()
    .map(
      (e) =>
        `<li>[${new Date(e.timestamp).toLocaleTimeString("ko-KR")}] ${e.name || "익명"}: ${
          e.level
        }점 (${e.keywords || ""})</li>`
    )
    .join("");
}

// 워드 클라우드 생성
function updateWordCloud(data) {
  if (!data || data.length === 0) {
    wordCloudContainer.innerHTML =
      '<p class="wordcloud-empty">오늘 키워드가 아직 없습니다.</p>';
    return;
  }

  const freq = {};

  data.forEach((entry) => {
    if (!entry.keywords) return;
    entry.keywords
      .replace(/[.,!?"'()]/g, " ")
      .split(/\s+/)
      .forEach((w) => {
        if (w.trim().length >= 2)
          freq[w] = (freq[w] || 0) + 1;
      });
  });

  const arr = Object.entries(freq);
  if (arr.length === 0) {
    wordCloudContainer.innerHTML =
      '<p class="wordcloud-empty">오늘 키워드가 아직 없습니다.</p>';
    return;
  }

  wordCloudContainer.innerHTML = "";

  WordCloud(wordCloudContainer, {
    list: arr,
    gridSize: 8,
    weightFactor: 12,
    rotateRatio: 0,
    backgroundColor: "#fafafa",
    color: "random-dark",
  });
}

// 토스트
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

// 시작
fetchAndDisplayData();
