(function () {
  'use strict';

  function t(k) { return (window.I18n && window.I18n.t) ? window.I18n.t(k) : k; }

  var STORAGE_KEYS = {
    tasks: 'pomo_tasks',
    count: 'pomo_count',
    settings: 'pomo_settings',
    lastReset: 'pomo_last_reset'
  };

  var DEFAULT_SETTINGS = {
    focusTime: 25,
    breakTime: 5,
    currentMode: 'focus'
  };

  var state = {
    tasks: [],
    pomodoroCount: 0,
    settings: Object.assign({}, DEFAULT_SETTINGS),
    timeRemaining: 25 * 60,
    totalTime: 25 * 60,
    isRunning: false,
    isPaused: false,
    endTime: null,       // 修复：用绝对结束时间戳替代相对累减
    rafId: null
  };

  var elements = {
    taskInput: document.getElementById('task-input'),
    addBtn: document.getElementById('add-btn'),
    taskList: document.getElementById('task-list'),
    pomodoroCount: document.getElementById('pomodoro-count'),
    completedCount: document.getElementById('completed-count'),
    timerCircle: document.getElementById('timer-circle'),
    timerTime: document.getElementById('timer-time'),
    timerStatus: document.getElementById('timer-status'),
    ringProgress: document.getElementById('ring-progress'),
    timerBtn: document.getElementById('timer-btn'),
    resetBtn: document.getElementById('reset-btn'),
    presetBtns: document.querySelectorAll('.preset-btn'),
    modeTabs: document.querySelectorAll('.mode-tab')
  };

  var RING_CIRCUMFERENCE = 2 * Math.PI * 88;

  /* ---------- 数据持久化 ---------- */
  function loadFromStorage() {
    try {
      var savedTasks = localStorage.getItem(STORAGE_KEYS.tasks);
      var savedCount = localStorage.getItem(STORAGE_KEYS.count);
      var savedSettings = localStorage.getItem(STORAGE_KEYS.settings);

      if (savedTasks) {
        var parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) {
          state.tasks = parsed.filter(function (t) {
            return t && typeof t.text === 'string';
          }).map(function (t) {
            return {
              id: typeof t.id === 'string' || typeof t.id === 'number' ? String(t.id) : String(Date.now() + Math.random()),
              text: t.text,
              completed: !!t.completed,
              createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now()
            };
          });
        }
      }

      if (savedCount !== null) {
        var n = parseInt(savedCount, 10);
        state.pomodoroCount = isFinite(n) && n >= 0 ? n : 0;
      }

      if (savedSettings) {
        var s = JSON.parse(savedSettings);
        if (s && typeof s === 'object') {
          if (typeof s.focusTime === 'number' && s.focusTime > 0) state.settings.focusTime = s.focusTime;
          if (typeof s.breakTime === 'number' && s.breakTime > 0) state.settings.breakTime = s.breakTime;
          if (s.currentMode === 'focus' || s.currentMode === 'break') state.settings.currentMode = s.currentMode;
        }
      }

      var today = new Date().toDateString();
      var lastReset = localStorage.getItem(STORAGE_KEYS.lastReset);
      if (lastReset !== today) {
        state.tasks = [];
        state.pomodoroCount = 0;
        localStorage.setItem(STORAGE_KEYS.lastReset, today);
        // 修复：跨天重置后，立刻同步回存储，避免刷新后旧任务重新出现
        saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load from storage:', e);
    }
  }

  function saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(state.tasks));
      localStorage.setItem(STORAGE_KEYS.count, String(state.pomodoroCount));
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    } catch (e) {
      console.error('Failed to save to storage:', e);
    }
  }

  /* ---------- 计时核心 ---------- */
  function getModeTotalSeconds() {
    return state.settings.currentMode === 'focus'
      ? state.settings.focusTime * 60
      : state.settings.breakTime * 60;
  }

  // 分离更新逻辑：状态 UI
  function updateTimerState() {
    var isBreak = state.settings.currentMode === 'break';
    var isRunning = state.isRunning && !state.isPaused;
    var isPaused = state.isPaused;

    elements.timerCircle.classList.toggle('is-break', isBreak);
    elements.timerCircle.classList.toggle('is-idle', !isRunning && !isPaused);
    elements.timerBtn.classList.toggle('is-break', isBreak);

    if (isRunning) {
      elements.timerStatus.textContent = isBreak ? t('pomo_break') : t('pomo_focus');
      elements.timerBtn.textContent = t('pomo_pause');
    } else if (isPaused) {
      elements.timerStatus.textContent = t('pomo_paused');
      elements.timerBtn.textContent = t('pomo_resume');
    } else {
      elements.timerStatus.textContent = isBreak ? t('pomo_ready_break') : t('pomo_ready_focus');
      elements.timerBtn.textContent = isBreak ? t('pomo_start_break') : t('pomo_start_focus');
    }

    elements.modeTabs.forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.mode === state.settings.currentMode);
    });
  }

  // 分离更新逻辑：文字与标题（仅在秒数变化时更新）
  function updateTimeText() {
    var timeStr = formatTime(state.timeRemaining);
    if (elements.timerTime.textContent !== timeStr) {
      elements.timerTime.textContent = timeStr;
    }

    var isBreak = state.settings.currentMode === 'break';
    var title = t('pomo_title');
    if (state.isRunning && !state.isPaused) {
      title = (isBreak ? t('pomo_break') : t('pomo_focus')) + ' ' + timeStr + ' - ' + t('pomo_timer');
    } else if (state.isPaused) {
      title = t('pomo_paused') + ' (' + timeStr + ') - ' + t('pomo_timer');
    }
    if (document.title !== title) {
      document.title = title;
    }
  }

  // 分离更新逻辑：圆环（流畅动画）
  function updateRingProgress() {
    var progress = state.totalTime > 0
      ? (state.totalTime - state.timeRemaining) / state.totalTime
      : 0;
    progress = Math.max(0, Math.min(1, progress));
    var offset = RING_CIRCUMFERENCE * (1 - progress);
    elements.ringProgress.style.strokeDashoffset = offset.toFixed(2);
  }

  function resetToMode() {
    state.totalTime = getModeTotalSeconds();
    state.timeRemaining = state.totalTime;
    updateTimerState();
    updateTimeText();
    updateRingProgress();
  }

  function formatTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function startTimerLoop() {
    state.isRunning = true;
    state.isPaused = false;
    
    // 修复：利用用户点击事件初始化 AudioContext，防止被浏览器静音
    if (!sharedAudioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }

    updateTimerState();
    updateTimeText();
    updateRingProgress();

    // 修复：改用基于绝对结束时间计算，避免页面切后台导致计时停滞
    state.endTime = Date.now() + state.timeRemaining * 1000;

    var tick = function () {
      if (!state.isRunning || state.isPaused) return;

      var now = Date.now();
      var remaining = (state.endTime - now) / 1000;

      if (remaining <= 0) {
        state.timeRemaining = 0;
        updateTimeText();
        updateRingProgress();
        endTimer();
        return;
      }

      state.timeRemaining = remaining;
      updateTimeText();
      updateRingProgress();

      state.rafId = requestAnimationFrame(tick);
    };

    state.rafId = requestAnimationFrame(tick);
  }

  function pauseTimer() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.isPaused = true;
    updateTimerState();
    updateTimeText();
  }

  function resumeTimer() {
    state.isPaused = false;
    // 重新校准结束时间
    state.endTime = Date.now() + state.timeRemaining * 1000;
    startTimerLoop();
  }

  function stopTimer() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.isRunning = false;
    state.isPaused = false;
    state.endTime = null;
  }

  function resetTimer() {
    stopTimer();
    resetToMode();
  }

  function handleTimerButton() {
    if (state.isRunning && !state.isPaused) {
      pauseTimer();
    } else if (state.isPaused) {
      resumeTimer();
    } else {
      resetToMode();
      startTimerLoop();
    }
  }

  function endTimer() {
    stopTimer();

    var wasFocus = state.settings.currentMode === 'focus';

    if (wasFocus) {
      state.pomodoroCount += 1;
      updatePomodoroCount(true);
      saveToStorage();
    }

    state.settings.currentMode = wasFocus ? 'break' : 'focus';
    resetToMode();

    elements.timerCircle.classList.remove('flash');
    void elements.timerCircle.offsetWidth;
    elements.timerCircle.classList.add('flash');

    playNotificationSound(wasFocus);
    notifyCompletion(wasFocus);
  }

  /* ---------- 模式切换 ---------- */
  function setMode(mode) {
    if (mode !== 'focus' && mode !== 'break') return;
    if (state.settings.currentMode === mode) return;

    stopTimer();
    state.settings.currentMode = mode;
    resetToMode();
    saveToStorage();
  }

  /* ---------- 预设时长 ---------- */
  function syncPresetButtons() {
    elements.presetBtns.forEach(function (btn) {
      var preset = btn.dataset.preset;
      if (!preset) return;
      var parts = preset.split(',').map(Number);
      if (parts.length !== 2 || !isFinite(parts[0]) || !isFinite(parts[1])) return;
      var active = (parts[0] === state.settings.focusTime && parts[1] === state.settings.breakTime);
      btn.classList.toggle('active', active);
    });
  }

  function applyPreset(focus, breakTime) {
    stopTimer();

    state.settings.focusTime = focus;
    state.settings.breakTime = breakTime;
    state.settings.currentMode = 'focus';
    resetToMode();

    syncPresetButtons();
    saveToStorage();
  }

  /* ---------- 通知与声音 ---------- */
  var sharedAudioCtx = null;

  function playNotificationSound(isFocus) {
    try {
      if (!sharedAudioCtx) return;

      var osc = sharedAudioCtx.createOscillator();
      var gain = sharedAudioCtx.createGain();
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);

      var now = sharedAudioCtx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isFocus ? 880 : 660, now);
      osc.frequency.exponentialRampToValueAtTime(isFocus ? 660 : 880, now + 0.25);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      console.warn('Notification sound unavailable:', e);
    }
  }

  function notifyCompletion(wasFocus) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        new Notification(wasFocus ? t('pomo_focus_done') : t('pomo_break_done'), {
          body: wasFocus ? t('pomo_focus_done_msg') : t('pomo_break_done_msg'),
          tag: 'pomo-board'
        });
      } catch (e) { }
    }
  }

  /* ---------- 任务管理 ---------- */
  function renderTasks() {
    elements.taskList.innerHTML = '';

    if (state.tasks.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>' +
        '<rect x="9" y="3" width="6" height="4" rx="1"/>' +
        '<path d="M9 12h6M9 16h4"/>' +
        '</svg>' +
        '<p>' + t('pomo_no_tasks') + '</p>';
      elements.taskList.appendChild(empty);
      return;
    }

    var frag = document.createDocumentFragment();
    state.tasks.forEach(function (task) {
      frag.appendChild(createTaskElement(task));
    });
    elements.taskList.appendChild(frag);
  }

  function createTaskElement(task) {
    var item = document.createElement('div');
    item.className = 'task-item';
    item.dataset.id = task.id;

    var checkbox = document.createElement('div');
    checkbox.className = 'task-checkbox' + (task.completed ? ' checked' : '');
    checkbox.setAttribute('role', 'checkbox');
    checkbox.setAttribute('aria-checked', task.completed ? 'true' : 'false');
    checkbox.setAttribute('tabindex', '0');

    var text = document.createElement('span');
    text.className = 'task-text' + (task.completed ? ' completed' : '');
    text.textContent = task.text;

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-delete';
      delBtn.setAttribute('aria-label', t('pomo_del_task'));
    delBtn.textContent = '×';

    var toggle = function () { toggleTask(task.id); };

    checkbox.addEventListener('click', toggle);
    checkbox.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
    text.addEventListener('click', toggle);

    delBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      deleteTask(task.id);
    });

    item.appendChild(checkbox);
    item.appendChild(text);
    item.appendChild(delBtn);
    return item;
  }

  function updatePomodoroCount(pulse) {
    elements.pomodoroCount.textContent = String(state.pomodoroCount);
    if (pulse) {
      elements.pomodoroCount.style.transition = 'transform .18s ease';
      elements.pomodoroCount.style.transform = 'scale(1.3)';
      setTimeout(function () {
        elements.pomodoroCount.style.transform = 'scale(1)';
      }, 180);
    }
  }

  function updateCompletedCount() {
    var n = state.tasks.filter(function (t) { return t.completed; }).length;
    elements.completedCount.textContent = String(n);
  }

  function addTask() {
    var text = elements.taskInput.value.trim();
    if (!text) return;
    if (state.tasks.some(function (t) { return t.text === text && !t.completed; })) {
      showToast(t('pomo_dup_task'));
      return;
    }

    state.tasks.unshift({
      id: String(Date.now()) + Math.random().toString(36).slice(2, 8),
      text: text,
      completed: false,
      createdAt: Date.now()
    });

    elements.taskInput.value = '';
    renderTasks();
    updateCompletedCount();
    saveToStorage();
    elements.taskInput.focus();
  }

  function toggleTask(id) {
    var task = state.tasks.find(function (t) { return t.id === id; });
    if (!task) return;
    task.completed = !task.completed;
    renderTasks();
    updateCompletedCount();
    saveToStorage();
  }

  function deleteTask(id) {
    var idx = state.tasks.findIndex(function (t) { return t.id === id; });
    if (idx === -1) return;
    state.tasks.splice(idx, 1);
    renderTasks();
    updateCompletedCount();
    saveToStorage();
  }

  /* ---------- 提示 ---------- */
  var toastTimer = null;
  function showToast(msg) {
    var existing = document.querySelector('.toast');
    if (existing) existing.remove();
    if (toastTimer) clearTimeout(toastTimer);

    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);

    toastTimer = setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 1800);
  }

  /* ---------- 键盘快捷键 ---------- */
  function handleGlobalKey(e) {
    if (e.key !== ' ' && e.code !== 'Space') return;

    var tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || e.target.isContentEditable) return;

    if (e.target.closest && e.target.closest('.task-item')) return;

    e.preventDefault();
    handleTimerButton();
  }

  /* ---------- 初始化 ---------- */
  function init() {
    loadFromStorage();
    resetToMode();
    renderTasks();
    updatePomodoroCount(false);
    updateCompletedCount();

    syncPresetButtons();

    elements.addBtn.addEventListener('click', addTask);
    elements.taskInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTask();
      }
    });

    elements.timerBtn.addEventListener('click', handleTimerButton);
    elements.resetBtn.addEventListener('click', resetTimer);

    elements.presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.dataset.preset;
        if (!preset) return;
        var parts = preset.split(',').map(Number);
        if (parts.length !== 2 || !isFinite(parts[0]) || !isFinite(parts[1])) return;
        applyPreset(parts[0], parts[1]);
      });
    });

    elements.modeTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        setMode(tab.dataset.mode);
      });
    });

    document.addEventListener('keydown', handleGlobalKey);

    // 修复：移除原先存在缺陷的 visibilitychange 事件，依靠 endTime 即可保障切后台后的精确计时

    if ('Notification' in window && Notification.permission === 'default') {
      var askOnce = function () {
        Notification.requestPermission().catch(function () { });
        document.removeEventListener('click', askOnce, true);
        document.removeEventListener('keydown', askOnce, true);
      };
      document.addEventListener('click', askOnce, true);
      document.addEventListener('keydown', askOnce, true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();