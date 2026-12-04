(() => {
  "use strict";

  const STORAGE_KEY = "salary_day_tracker_v1";
  const DEFAULT_WORK_HOURS_PER_DAY = 8;
  const MIN_WORK_HOURS_PER_DAY = 0.1;
  const MAX_WORK_HOURS_PER_DAY = 24;

  // DOM elements
  const currentTimeEl = document.getElementById("current-time");
  const workdaysBadgeEl = document.getElementById("workdays-badge");
  const heroWorkhoursKickerEl = document.getElementById("hero-workhours-kicker");
  const timerStatusBadgeEl = document.getElementById("timer-status-badge");
  const earnedAmountEl = document.getElementById("earned-amount");
  const encouragementQuoteEl = document.getElementById("encouragement-quote");
  const elapsedTimeTextEl = document.getElementById("elapsed-time-text");
  const progressPercentTextEl = document.getElementById("progress-percent-text");
  const progressBarEl = document.getElementById("progress-bar");

  const startTimerBtn = document.getElementById("start-timer-btn");
  const pauseTimerBtn = document.getElementById("pause-timer-btn");
  const resetTimerBtn = document.getElementById("reset-timer-btn");
  const timerFeedbackEl = document.getElementById("timer-feedback");

  const salaryForm = document.getElementById("salary-form");
  const salaryInput = document.getElementById("salary-input");
  const workHoursInput = document.getElementById("work-hours-input");
  const toggleSalaryVisibilityBtn = document.getElementById("toggle-salary-visibility-btn");
  const salaryFeedbackEl = document.getElementById("salary-feedback");
  const displayMonthlySalaryEl = document.getElementById("display-monthly-salary");
  const displayWorkingDaysEl = document.getElementById("display-working-days");
  const displayDailySalaryEl = document.getElementById("display-daily-salary");
  const displayPerSecondEl = document.getElementById("display-per-second");

  const eventForm = document.getElementById("event-form");
  const eventNameInput = document.getElementById("event-name-input");
  const eventDateInput = document.getElementById("event-date-input");
  const eventFeedbackEl = document.getElementById("event-feedback");
  const eventCountBadgeEl = document.getElementById("event-count-badge");
  const selectAllCheckbox = document.getElementById("select-all-checkbox");
  const deleteSelectedBtn = document.getElementById("delete-selected-btn");
  const listFeedbackEl = document.getElementById("list-feedback");
  const eventListEl = document.getElementById("event-list");
  const emptyEventsEl = document.getElementById("empty-events");

  const selectedIds = new Set();

  const ENCOURAGEMENT_TIERS = [
    {
      minRatio: 0,
      quotes: [
        "좋은 하루 시작해 볼까요? / 开启元气满满的一天吧！",
        "힘내세요! 오늘도 파이팅! / 加油！今天也要元气满满！",
        "출근 준비 완료, 조금씩 쌓아봐요 / 上班准备就绪，一点点积累吧",
      ],
    },
    {
      minRatio: 0.000001,
      quotes: [
        "힘내세요! / 加油！",
        "첫걸음이 반이에요, 좋은 출발! / 好的开始是成功的一半！",
        "한 걸음씩 나아가면 목표에 닿아요 / 一步一步来，收获正在路上",
      ],
    },
    {
      minRatio: 0.25,
      quotes: [
        "집중하는 모습이 멋져요! / 专注工作的你超棒！",
        "오전도 순조롭게 지나가고 있어요 / 上午进度稳步推进中",
        "물 한 잔 마시고 계속 힘내세요! / 喝口水继续加油吧！",
      ],
    },
    {
      minRatio: 0.5,
      quotes: [
        "벌써 절반 넘게 왔어요! / 已经过半啦，继续保持！",
        "잠깐 기지개 켜고 리프레시해요 / 伸个懒腰，轻松调整一下状态",
        "꾸준함이 가장 큰 힘이에요 / 坚持就是最厉害的超能力",
      ],
    },
    {
      minRatio: 0.75,
      quotes: [
        "퇴근이 눈앞이에요, 조금만 더! / 快下班啦，再坚持一下！",
        "오늘도 정말 잘 버텼어요! / 今天也超级棒，胜利就在前方！",
        "마무리까지 깔끔하게 파이팅! / 稳稳收尾，加油冲刺！",
      ],
    },
    {
      minRatio: 1,
      quotes: [
        "오늘도 수고했어요 / 今天也辛苦了",
        "목표 근무시간 달성! 편히 쉬세요 / 今日工作时长目标达成！好好休息吧",
        "멋진 하루였어요, 퇴근을 축하해요! / 充实的一天，祝你下班快乐！",
      ],
    },
  ];

  let lastEncouragementTier = -1;
  let currentEncouragementText = "";

  function getEncouragementTier(progressRatio) {
    let tierIndex = 0;
    for (let i = 0; i < ENCOURAGEMENT_TIERS.length; i += 1) {
      if (progressRatio >= ENCOURAGEMENT_TIERS[i].minRatio) {
        tierIndex = i;
      }
    }
    return tierIndex;
  }

  function updateEncouragementQuote(progressRatio, forceRefresh = false) {
    const tierIndex = getEncouragementTier(progressRatio);
    if (!forceRefresh && tierIndex === lastEncouragementTier && currentEncouragementText) {
      return;
    }

    const candidates = ENCOURAGEMENT_TIERS[tierIndex].quotes;
    let picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (candidates.length > 1 && picked === currentEncouragementText) {
      const others = candidates.filter((q) => q !== currentEncouragementText);
      picked = others[Math.floor(Math.random() * others.length)];
    }

    lastEncouragementTier = tierIndex;
    currentEncouragementText = picked;
    encouragementQuoteEl.textContent = picked;
  }

  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function getLocalDateKey(date = new Date()) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function formatCurrentDateTime(date = new Date()) {
    return `${getLocalDateKey(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(
      date.getSeconds()
    )}`;
  }

  function formatDuration(totalSeconds) {
    const safeSec = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safeSec / 3600);
    const mins = Math.floor((safeSec % 3600) / 60);
    const secs = safeSec % 60;
    return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
  }

  /**
   * Count Monday-Friday weekdays in the given month.
   */
  function getWorkingDaysInMonth(year, monthIndex) {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    let workingDays = 0;
    for (let day = 1; day <= daysInMonth; day += 1) {
      const weekday = new Date(year, monthIndex, day).getDay();
      if (weekday !== 0 && weekday !== 6) {
        workingDays += 1;
      }
    }
    return workingDays;
  }

  function formatMoney(value, decimals = 2) {
    return Number(value).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function floorToTwoDecimals(value) {
    return Math.floor(value * 100 + 1e-9) / 100;
  }

  /**
   * Strictly validate YYYY-MM-DD against real calendar dates.
   */
  function parseValidDate(dateStr) {
    if (typeof dateStr !== "string") return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1900 || year > 2100) return null;

    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  function getDayDifference(targetDate) {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetMidnight = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate()
    );
    return Math.round((targetMidnight.getTime() - todayMidnight.getTime()) / 86400000);
  }

  function createDefaultState() {
    return {
      monthlySalary: null,
      workHoursPerDay: DEFAULT_WORK_HOURS_PER_DAY,
      salaryHidden: false,
      timer: {
        date: getLocalDateKey(),
        accumulatedMs: 0,
        running: false,
        startedAt: null,
      },
      events: [],
    };
  }

  function sanitizeWorkHours(value) {
    return typeof value === "number" &&
      Number.isFinite(value) &&
      value >= MIN_WORK_HOURS_PER_DAY &&
      value <= MAX_WORK_HOURS_PER_DAY
      ? Number(value.toFixed(2))
      : DEFAULT_WORK_HOURS_PER_DAY;
  }

  function formatHoursLabel(hours) {
    return Number.isInteger(hours) ? String(hours) : String(Number(hours.toFixed(2)));
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;

      const todayKey = getLocalDateKey();
      const loadedSalary =
        typeof parsed.monthlySalary === "number" &&
        Number.isFinite(parsed.monthlySalary) &&
        parsed.monthlySalary > 0
          ? parsed.monthlySalary
          : null;
      const workHoursPerDay = sanitizeWorkHours(parsed.workHoursPerDay);
      const maxWorkMs = Math.round(workHoursPerDay * 3600) * 1000;

      let timer = fallback.timer;
      if (parsed.timer && typeof parsed.timer === "object" && parsed.timer.date === todayKey) {
        const accumulatedMs =
          typeof parsed.timer.accumulatedMs === "number" &&
          Number.isFinite(parsed.timer.accumulatedMs) &&
          parsed.timer.accumulatedMs >= 0
            ? Math.min(maxWorkMs, parsed.timer.accumulatedMs)
            : 0;
        const running = Boolean(parsed.timer.running);
        const startedAt =
          running &&
          typeof parsed.timer.startedAt === "number" &&
          Number.isFinite(parsed.timer.startedAt)
            ? parsed.timer.startedAt
            : null;
        timer = {
          date: todayKey,
          accumulatedMs,
          running: running && startedAt !== null,
          startedAt,
        };
      }

      const events = Array.isArray(parsed.events)
        ? parsed.events.filter(
            (item) =>
              item &&
              typeof item.id === "string" &&
              typeof item.title === "string" &&
              item.title.trim().length > 0 &&
              parseValidDate(item.date) !== null
          )
        : [];

      return {
        monthlySalary: loadedSalary,
        workHoursPerDay,
        salaryHidden: Boolean(parsed.salaryHidden),
        timer,
        events,
      };
    } catch {
      return fallback;
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      setFeedback(
        timerFeedbackEl,
        "브라우저 저장소(localStorage)에 저장할 수 없습니다. ｜ 无法写入本地存储（localStorage）。",
        "error"
      );
    }
  }

  function setFeedback(el, message, type = "info") {
    el.className = "feedback-msg";
    if (!message) {
      el.textContent = "";
      return;
    }
    el.classList.add(`feedback-${type}`);
    el.textContent = message;
  }

  function ensureTodayTimer() {
    const todayKey = getLocalDateKey();
    if (state.timer.date !== todayKey) {
      state.timer = {
        date: todayKey,
        accumulatedMs: 0,
        running: false,
        startedAt: null,
      };
      saveState();
    }
  }

  function getWorkHoursPerDay() {
    return sanitizeWorkHours(state.workHoursPerDay);
  }

  function getWorkSecondsPerDay() {
    return Math.max(1, Math.round(getWorkHoursPerDay() * 3600));
  }

  function getWorkMsPerDay() {
    return getWorkSecondsPerDay() * 1000;
  }

  function getElapsedMs(nowMs = Date.now()) {
    ensureTodayTimer();
    const maxWorkMs = getWorkMsPerDay();
    const base = state.timer.accumulatedMs;
    if (!state.timer.running || state.timer.startedAt === null) {
      return Math.min(maxWorkMs, base);
    }
    const delta = Math.max(0, nowMs - state.timer.startedAt);
    return Math.min(maxWorkMs, base + delta);
  }

  function getSalaryRates() {
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const workingDays = getWorkingDaysInMonth(year, monthIndex);
    const workHours = getWorkHoursPerDay();
    const workSeconds = getWorkSecondsPerDay();

    if (!state.monthlySalary || state.monthlySalary <= 0) {
      return {
        year,
        month: monthIndex + 1,
        workingDays,
        workHours,
        workSeconds,
        dailySalary: 0,
        perSecondRate: 0,
      };
    }

    const dailySalary = state.monthlySalary / workingDays;
    const perSecondRate = dailySalary / workSeconds;
    return {
      year,
      month: monthIndex + 1,
      workingDays,
      workHours,
      workSeconds,
      dailySalary,
      perSecondRate,
    };
  }

  function renderSalaryInfo() {
    const rates = getSalaryRates();
    const monthLabel = `${rates.year}년 ${rates.month}월 · ${rates.year}年${rates.month}月`;
    const workdaysText = `${rates.workingDays}일 · ${rates.workingDays}天`;
    const hoursLabel = formatHoursLabel(rates.workHours);

    workdaysBadgeEl.textContent = `${monthLabel} | ${workdaysText}`;
    heroWorkhoursKickerEl.textContent = `오늘의 수입 (${hoursLabel}시간 기준) · 今日已赚（${hoursLabel}小时制）`;
    displayWorkingDaysEl.textContent = `${workdaysText} (${monthLabel})`;

    if (state.monthlySalary && state.monthlySalary > 0) {
      displayMonthlySalaryEl.textContent = state.salaryHidden
        ? "****** (숨김 · 已隐藏)"
        : `${formatMoney(state.monthlySalary, 2)} 원/元`;
      displayDailySalaryEl.textContent = `${formatMoney(rates.dailySalary, 2)} 원/元`;
      displayPerSecondEl.textContent = `${rates.perSecondRate.toFixed(4)} 원/元`;
    } else {
      displayMonthlySalaryEl.textContent = "미설정 · 未设置";
      displayDailySalaryEl.textContent = "0.00 원/元";
      displayPerSecondEl.textContent = "0.0000 원/元";
    }

    toggleSalaryVisibilityBtn.textContent = state.salaryHidden
      ? "월급 보기 · 查看月薪"
      : "월급 숨기기 · 隐藏月薪";
  }

  function renderTimer() {
    const now = new Date();
    currentTimeEl.textContent = formatCurrentDateTime(now);

    const elapsedMs = getElapsedMs(now.getTime());
    const elapsedSeconds = elapsedMs / 1000;
    const rates = getSalaryRates();
    const maxWorkMs = rates.workSeconds * 1000;
    const hoursLabel = formatHoursLabel(rates.workHours);

    if (elapsedMs >= maxWorkMs && state.timer.running) {
      state.timer.accumulatedMs = maxWorkMs;
      state.timer.running = false;
      state.timer.startedAt = null;
      saveState();
      setFeedback(
        timerFeedbackEl,
        `오늘 ${hoursLabel}시간 근무 집계가 완료되었습니다! ｜ 今日 ${hoursLabel} 小时工作统计已完成！`,
        "success"
      );
    }

    const rawEarned = elapsedSeconds * rates.perSecondRate;
    const cappedEarned =
      rates.dailySalary > 0 ? Math.min(rates.dailySalary, rawEarned) : 0;
    const displayEarned = floorToTwoDecimals(cappedEarned);

    const progressRatio = maxWorkMs > 0 ? Math.min(1, elapsedMs / maxWorkMs) : 0;
    const progressPct = (progressRatio * 100).toFixed(1);

    earnedAmountEl.textContent = formatMoney(displayEarned, 2);
    updateEncouragementQuote(progressRatio);

    elapsedTimeTextEl.textContent = `오늘 누적 · 今日累计：${formatDuration(
      elapsedSeconds
    )} / ${formatDuration(rates.workSeconds)}`;
    progressPercentTextEl.textContent = `${progressPct}%`;
    progressBarEl.style.width = `${progressPct}%`;

    // Status pill & button highlights
    timerStatusBadgeEl.className = "status-pill";
    startTimerBtn.classList.remove("is-active");
    pauseTimerBtn.classList.remove("is-active");

    if (state.timer.running) {
      timerStatusBadgeEl.classList.add("status-running");
      timerStatusBadgeEl.textContent = "집계 중 · 统计中";
      startTimerBtn.classList.add("is-active");
    } else if (elapsedMs > 0) {
      timerStatusBadgeEl.classList.add("status-paused");
      timerStatusBadgeEl.textContent = "일시정지 · 已暂停";
      pauseTimerBtn.classList.add("is-active");
    } else {
      timerStatusBadgeEl.classList.add("status-idle");
      timerStatusBadgeEl.textContent = "대기 중 · 未开始";
    }
  }

  function renderEvents() {
    const total = state.events.length;
    eventCountBadgeEl.textContent = `총 ${total}건 · 共 ${total} 项`;

    // Prune stale selected IDs
    const validIds = new Set(state.events.map((item) => item.id));
    for (const id of Array.from(selectedIds)) {
      if (!validIds.has(id)) {
        selectedIds.delete(id);
      }
    }

    const selectedCount = selectedIds.size;
    deleteSelectedBtn.textContent = `선택 삭제 (${selectedCount}) · 删除选中 (${selectedCount})`;
    selectAllCheckbox.checked = total > 0 && selectedCount === total;
    selectAllCheckbox.indeterminate = selectedCount > 0 && selectedCount < total;

    eventListEl.innerHTML = "";
    if (total === 0) {
      emptyEventsEl.style.display = "block";
      return;
    }

    emptyEventsEl.style.display = "none";

    // Sort by target date ascending for clear overview
    const sorted = [...state.events].sort((a, b) => a.date.localeCompare(b.date));

    for (const item of sorted) {
      const targetDate = parseValidDate(item.date);
      if (!targetDate) continue;

      const diffDays = getDayDifference(targetDate);
      let badgeText = "";
      let badgeClass = "dday-badge ";

      if (diffDays > 0) {
        badgeText = `D-${diffDays} · ${diffDays}일 남음 | 剩余 ${diffDays} 天`;
        badgeClass += "dday-future";
      } else if (diffDays === 0) {
        badgeText = "D-Day · 오늘입니다 | 就是今天";
        badgeClass += "dday-today";
      } else {
        const passed = Math.abs(diffDays);
        badgeText = `D+${passed} · ${passed}일 지남 | 已过 ${passed} 天`;
        badgeClass += "dday-past";
      }

      const li = document.createElement("li");
      li.className = "event-item";
      if (selectedIds.has(item.id)) {
        li.classList.add("is-selected");
      }

      const label = document.createElement("label");
      label.className = "event-check-wrap";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedIds.has(item.id);
      checkbox.setAttribute("aria-label", `${item.title} (${item.date})`);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          selectedIds.add(item.id);
        } else {
          selectedIds.delete(item.id);
        }
        setFeedback(listFeedbackEl, "");
        renderEvents();
      });

      const infoDiv = document.createElement("div");
      infoDiv.className = "event-info";

      const titleP = document.createElement("p");
      titleP.className = "event-title";
      titleP.textContent = item.title;

      const dateP = document.createElement("p");
      dateP.className = "event-date";
      dateP.textContent = `목표일 · 目标日期：${item.date}`;

      infoDiv.appendChild(titleP);
      infoDiv.appendChild(dateP);

      label.appendChild(checkbox);
      label.appendChild(infoDiv);

      const badgeSpan = document.createElement("span");
      badgeSpan.className = badgeClass;
      badgeSpan.textContent = badgeText;

      li.appendChild(label);
      li.appendChild(badgeSpan);
      eventListEl.appendChild(li);
    }
  }

  // Event Handlers
  salaryForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const rawSalary = salaryInput.value.trim();
    const rawWorkHours = workHoursInput.value.trim();

    if (!rawSalary) {
      setFeedback(
        salaryFeedbackEl,
        "월급을 입력해 주세요. (빈 값은 저장할 수 없습니다) ｜ 请输入月薪金额（不能为空）。",
        "error"
      );
      salaryInput.focus();
      return;
    }

    const parsedSalary = Number(rawSalary);
    if (!Number.isFinite(parsedSalary) || parsedSalary <= 0) {
      setFeedback(
        salaryFeedbackEl,
        "0보다 큰 올바른 숫자를 입력해 주세요. ｜ 请输入大于 0 的有效数字。",
        "error"
      );
      salaryInput.focus();
      return;
    }

    if (!rawWorkHours) {
      setFeedback(
        salaryFeedbackEl,
        "일일 근무시간을 입력해 주세요. ｜ 请输入每日上班时长（小时）。",
        "error"
      );
      workHoursInput.focus();
      return;
    }

    const parsedHours = Number(rawWorkHours);
    if (
      !Number.isFinite(parsedHours) ||
      parsedHours < MIN_WORK_HOURS_PER_DAY ||
      parsedHours > MAX_WORK_HOURS_PER_DAY
    ) {
      setFeedback(
        salaryFeedbackEl,
        `일일 근무시간은 ${MIN_WORK_HOURS_PER_DAY}~${MAX_WORK_HOURS_PER_DAY}시간 사이로 입력해 주세요. ｜ 每日上班时长请输入 ${MIN_WORK_HOURS_PER_DAY}~${MAX_WORK_HOURS_PER_DAY} 小时之间的数字。`,
        "error"
      );
      workHoursInput.focus();
      return;
    }

    const cleanHours = Number(parsedHours.toFixed(2));
    const hadNoSalaryBefore = state.monthlySalary === null;
    state.monthlySalary = parsedSalary;
    state.workHoursPerDay = cleanHours;
    workHoursInput.value = formatHoursLabel(cleanHours);

    // Clamp accumulated time if the user shortened daily work hours
    ensureTodayTimer();
    const maxWorkMs = getWorkMsPerDay();
    if (state.timer.accumulatedMs > maxWorkMs) {
      state.timer.accumulatedMs = maxWorkMs;
    }

    // Auto-start timer on first valid salary input so user sees real-time updates immediately
    if (hadNoSalaryBefore && !state.timer.running && state.timer.accumulatedMs < maxWorkMs) {
      state.timer.running = true;
      state.timer.startedAt = Date.now();
    }

    saveState();
    renderSalaryInfo();
    renderTimer();

    const hoursLabel = formatHoursLabel(cleanHours);
    setFeedback(
      salaryFeedbackEl,
      `월급 ${formatMoney(
        parsedSalary,
        2
      )} · 일일 ${hoursLabel}시간 기준으로 다시 계산했습니다. ｜ 已按月薪 ${formatMoney(
        parsedSalary,
        2
      )}、每日 ${hoursLabel} 小时保存并重新计算。`,
      "success"
    );
  });

  toggleSalaryVisibilityBtn.addEventListener("click", () => {
    state.salaryHidden = !state.salaryHidden;
    saveState();
    renderSalaryInfo();
  });

  startTimerBtn.addEventListener("click", () => {
    if (!state.monthlySalary || state.monthlySalary <= 0) {
      setFeedback(
        timerFeedbackEl,
        "먼저 아래에서 월급을 입력하고 저장해 주세요. ｜ 请先在下方输入并保存月薪。",
        "error"
      );
      salaryInput.focus();
      return;
    }

    ensureTodayTimer();
    const maxWorkMs = getWorkMsPerDay();
    const hoursLabel = formatHoursLabel(getWorkHoursPerDay());
    if (state.timer.accumulatedMs >= maxWorkMs) {
      setFeedback(
        timerFeedbackEl,
        `오늘 ${hoursLabel}시간 목표를 이미 채웠습니다. 다시 시작하려면 초기화를 눌러주세요. ｜ 今日已满 ${hoursLabel} 小时，如需重新计时请点击「重置今日」。`,
        "info"
      );
      return;
    }

    if (!state.timer.running) {
      state.timer.running = true;
      state.timer.startedAt = Date.now();
      saveState();
      renderTimer();
      setFeedback(
        timerFeedbackEl,
        "실시간 급여 집계를 시작했습니다. ｜ 已开始实时统计今日收入。",
        "success"
      );
    }
  });

  pauseTimerBtn.addEventListener("click", () => {
    ensureTodayTimer();
    if (!state.timer.running) {
      setFeedback(
        timerFeedbackEl,
        "현재 일시정지 또는 대기 상태입니다. ｜ 当前已处于暂停或未开始状态。",
        "info"
      );
      return;
    }

    state.timer.accumulatedMs = getElapsedMs(Date.now());
    state.timer.running = false;
    state.timer.startedAt = null;
    saveState();
    renderTimer();
    setFeedback(
      timerFeedbackEl,
      "집계를 일시정지했습니다. ｜ 已暂停今日计时。",
      "info"
    );
  });

  resetTimerBtn.addEventListener("click", () => {
    state.timer = {
      date: getLocalDateKey(),
      accumulatedMs: 0,
      running: false,
      startedAt: null,
    };
    saveState();
    updateEncouragementQuote(0, true);
    renderTimer();
    setFeedback(
      timerFeedbackEl,
      "오늘의 누적 시간과 수입을 초기화했습니다. ｜ 已重置今日累计时长与已赚金额。",
      "info"
    );
  });

  eventForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = eventNameInput.value.trim();
    const dateValue = eventDateInput.value.trim();

    if (!title) {
      setFeedback(
        eventFeedbackEl,
        "일정 이름을 입력해 주세요. ｜ 请输入事项名称。",
        "error"
      );
      eventNameInput.focus();
      return;
    }

    const parsedDate = parseValidDate(dateValue);
    if (!parsedDate) {
      setFeedback(
        eventFeedbackEl,
        "올바른 날짜(YYYY-MM-DD, 1900~2100년)를 선택해 주세요. ｜ 请选择有效日期（格式 YYYY-MM-DD，1900~2100年）。",
        "error"
      );
      eventDateInput.focus();
      return;
    }

    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      date: dateValue,
      createdAt: Date.now(),
    };

    state.events.push(newItem);
    saveState();
    renderEvents();

    eventNameInput.value = "";
    eventDateInput.value = "";
    setFeedback(
      eventFeedbackEl,
      `"${title}" 일정이 추가되었습니다. ｜ 已添加事项「${title}」。`,
      "success"
    );
    setFeedback(listFeedbackEl, "");
  });

  selectAllCheckbox.addEventListener("change", () => {
    if (state.events.length === 0) {
      selectAllCheckbox.checked = false;
      return;
    }
    if (selectAllCheckbox.checked) {
      for (const item of state.events) {
        selectedIds.add(item.id);
      }
    } else {
      selectedIds.clear();
    }
    setFeedback(listFeedbackEl, "");
    renderEvents();
  });

  deleteSelectedBtn.addEventListener("click", () => {
    if (state.events.length === 0) {
      setFeedback(
        listFeedbackEl,
        "삭제할 일정이 없습니다. ｜ 暂无可删除的事项。",
        "info"
      );
      return;
    }

    if (selectedIds.size === 0) {
      setFeedback(
        listFeedbackEl,
        "삭제할 일정을 먼저 선택해 주세요. ｜ 请先勾选需要删除的事项。",
        "error"
      );
      return;
    }

    const removedCount = selectedIds.size;
    state.events = state.events.filter((item) => !selectedIds.has(item.id));
    selectedIds.clear();
    saveState();
    renderEvents();
    setFeedback(
      listFeedbackEl,
      `선택한 ${removedCount}개의 일정을 삭제했습니다. ｜ 已删除选中的 ${removedCount} 项事项。`,
      "success"
    );
  });

  // Initialize UI from persisted state
  if (state.monthlySalary && state.monthlySalary > 0) {
    salaryInput.value = String(state.monthlySalary);
  }
  workHoursInput.value = formatHoursLabel(getWorkHoursPerDay());
  renderSalaryInfo();
  renderTimer();
  renderEvents();

  // Refresh clock, timer, and cross-midnight rollover smoothly
  let lastDateKey = getLocalDateKey();
  setInterval(() => {
    const currentKey = getLocalDateKey();
    if (currentKey !== lastDateKey) {
      lastDateKey = currentKey;
      renderSalaryInfo();
      renderEvents();
    }
    renderTimer();
  }, 200);
})();
