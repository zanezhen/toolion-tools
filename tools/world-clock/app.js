// World Clock App

// Predefined cities with timezones
var CITIES = [
  { name: '北京', timezone: 'Asia/Shanghai', country: '中国' },
  { name: '上海', timezone: 'Asia/Shanghai', country: '中国' },
  { name: '香港', timezone: 'Asia/Hong_Kong', country: '中国' },
  { name: '台北', timezone: 'Asia/Taipei', country: '中国' },
  { name: '东京', timezone: 'Asia/Tokyo', country: '日本' },
  { name: '首尔', timezone: 'Asia/Seoul', country: '韩国' },
  { name: '新加坡', timezone: 'Asia/Singapore', country: '新加坡' },
  { name: '迪拜', timezone: 'Asia/Dubai', country: '阿联酋' },
  { name: '莫斯科', timezone: 'Europe/Moscow', country: '俄罗斯' },
  { name: '伊斯坦布尔', timezone: 'Europe/Istanbul', country: '土耳其' },
  { name: '柏林', timezone: 'Europe/Berlin', country: '德国' },
  { name: '巴黎', timezone: 'Europe/Paris', country: '法国' },
  { name: '伦敦', timezone: 'Europe/London', country: '英国' },
  { name: '纽约', timezone: 'America/New_York', country: '美国' },
  { name: '芝加哥', timezone: 'America/Chicago', country: '美国' },
  { name: '丹佛', timezone: 'America/Denver', country: '美国' },
  { name: '洛杉矶', timezone: 'America/Los_Angeles', country: '美国' },
  { name: '温哥华', timezone: 'America/Vancouver', country: '加拿大' },
  { name: '多伦多', timezone: 'America/Toronto', country: '加拿大' },
  { name: '圣保罗', timezone: 'America/Sao_Paulo', country: '巴西' },
  { name: '布宜诺斯艾利斯', timezone: 'America/Argentina/Buenos_Aires', country: '阿根廷' },
  { name: '悉尼', timezone: 'Australia/Sydney', country: '澳大利亚' },
  { name: '墨尔本', timezone: 'Australia/Melbourne', country: '澳大利亚' },
  { name: '奥克兰', timezone: 'Pacific/Auckland', country: '新西兰' },
  { name: '檀香山', timezone: 'Pacific/Honolulu', country: '美国' },
];

var $grid = document.getElementById('clocks-grid');
var $citySelect = document.getElementById('city-select');
var $addBtn = document.getElementById('add-city-btn');
var $emptyState = document.getElementById('empty-state');

var clocks = [];
var updateInterval = null;

// Initialize city select
function initCitySelect() {
  CITIES.forEach(function(city) {
    var opt = document.createElement('option');
    opt.value = city.timezone;
    // 处理同一个时区有多个城市的情况，用名称区分
    opt.textContent = city.name + ' (' + city.country + ')';
    $citySelect.appendChild(opt);
  });
}

// Load saved clocks from localStorage
function loadClocks() {
  try {
    var saved = localStorage.getItem('wc-clocks');
    if (saved) {
      clocks = JSON.parse(saved);
    }
  } catch (e) {
    clocks = [];
  }
  // Add local timezone if empty
  if (clocks.length === 0) {
    var localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    var localCity = CITIES.find(function(c) { return c.timezone === localTz; });
    if (localCity) {
      addClock(localCity);
    } else {
      // Fallback: use local timezone with generic name
      clocks.push({
        name: '本地',
        timezone: localTz,
        country: '',
        isLocal: true
      });
      saveClocks();
    }
  }
  renderClocks();
  startUpdateLoop();
}

function saveClocks() {
  try {
    localStorage.setItem('wc-clocks', JSON.stringify(clocks));
  } catch (e) {}
}

function addClock(city) {
  if (clocks.find(function(c) { return c.timezone === city.timezone; })) {
    return false;
  }
  var localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  clocks.push({
    name: city.name,
    timezone: city.timezone,
    country: city.country || '',
    isLocal: city.isLocal || (city.timezone === localTz)
  });
  saveClocks();
  renderClocks();
  return true;
}

function removeClock(timezone) {
  clocks = clocks.filter(function(c) { return c.timezone !== timezone; });
  saveClocks();
  renderClocks();
}

function getTimeInZone(timezone) {
  try {
    var now = new Date();
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(now);
  } catch (e) {
    return '--:--:--';
  }
}

function getDateInZone(timezone) {
  try {
    var now = new Date();
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    }).format(now);
  } catch (e) {
    return '';
  }
}

function getDayDiff(localTz, targetTz) {
  try {
    var now = new Date();
    var localDate = new Intl.DateTimeFormat('en-CA', { timeZone: localTz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    var targetDate = new Intl.DateTimeFormat('en-CA', { timeZone: targetTz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    if (localDate === targetDate) return 0;
    var localTime = Date.parse(localDate + 'T00:00:00Z');
    var targetTime = Date.parse(targetDate + 'T00:00:00Z');
    var diff = Math.round((targetTime - localTime) / 86400000);
    return diff;
  } catch (e) {
    return 0;
  }
}

// 格式化时间差
function formatDiff(minutes) {
  var h = Math.floor(minutes / 60);
  var m = minutes % 60;
  if (h > 0 && m > 0) return h + ' 小时 ' + m + ' 分钟';
  if (h > 0) return h + ' 小时';
  return m + ' 分钟';
}

function renderClocks() {
  var localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  $grid.innerHTML = '';

  if (clocks.length === 0) {
    $grid.style.display = 'none';
    if ($emptyState) $emptyState.style.display = 'block';
    return;
  }

  $grid.style.display = 'grid';
  if ($emptyState) $emptyState.style.display = 'none';

  clocks.forEach(function(clock, index) {
    var time = getTimeInZone(clock.timezone);
    var date = getDateInZone(clock.timezone);
    var dayDiff = getDayDiff(localTz, clock.timezone);
    var isLocal = clock.isLocal || clock.timezone === localTz;
    var safeTz = clock.timezone.replace(/\//g, '-');

    var card = document.createElement('div');
    card.className = 'clock-card' + (isLocal ? ' local' : '');
    card.dataset.timezone = clock.timezone;

    var dayClass = 'same-day';
    var dayText = '今天';
    if (dayDiff === 1) {
      dayClass = 'next-day'; dayText = '+1天';
    } else if (dayDiff === -1) {
      dayClass = 'prev-day'; dayText = '-1天';
    } else if (dayDiff !== 0) {
      dayClass = 'next-day'; dayText = (dayDiff > 0 ? '+' : '') + dayDiff + '天';
    }

    card.innerHTML = 
      '<button class="delete-btn" data-timezone="' + clock.timezone + '" title="删除" aria-label="删除城市">' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
      '</button>' +
      '<div class="clock-city">' + clock.name + (clock.country ? ' ' + clock.country : '') + '</div>' +
      '<div class="clock-time" id="time-' + safeTz + '">--:--:--</div>' +
      '<div class="clock-timezone">' + clock.timezone + '</div>' +
      '<div class="clock-diff" id="diff-' + safeTz + '"></div>' +
      '<span class="clock-day-indicator ' + dayClass + '" id="day-' + safeTz + '">' + dayText + '</span>';

    $grid.appendChild(card);
  });

  // Bind delete buttons
  $grid.querySelectorAll('.delete-btn').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var tz = btn.dataset.timezone;
      if (confirm('确定要删除 ' + (clocks.find(function(c) { return c.timezone === tz; }) || {name: tz}).name + ' 吗？')) {
        removeClock(tz);
      }
    });
  });

  // 渲染后立刻刷新一次时间
  updateAllClocks();
}

function updateAllClocks() {
  var localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  clocks.forEach(function(clock) {
    var safeTz = clock.timezone.replace(/\//g, '-');
    var timeEl = document.getElementById('time-' + safeTz);
    var diffEl = document.getElementById('diff-' + safeTz);
    var dayEl = document.getElementById('day-' + safeTz);
    
    if (timeEl) {
      timeEl.textContent = getTimeInZone(clock.timezone);
    }
    
    if (diffEl) {
      var localTime = new Date();
      var targetTime = new Date(localTime.toLocaleString('en-US', { timeZone: clock.timezone }));
      // 改用分钟计算，避免半小时时区导致显示偏差
      var diffMinutes = Math.round((targetTime - localTime) / 60000);
      
      if (diffMinutes === 0) {
        diffEl.textContent = '同一时区';
        diffEl.style.color = 'var(--accent)';
      } else if (diffMinutes > 0) {
        diffEl.textContent = '比本地早 ' + formatDiff(diffMinutes);
        diffEl.style.color = 'var(--accent)';
      } else {
        diffEl.textContent = '比本地晚 ' + formatDiff(Math.abs(diffMinutes));
        diffEl.style.color = 'var(--warn)';
      }
    }

    if (dayEl) {
      var dayDiff = getDayDiff(localTz, clock.timezone);
      if (dayDiff === 1) {
        dayEl.className = 'clock-day-indicator next-day';
        dayEl.textContent = '+1天';
      } else if (dayDiff === -1) {
        dayEl.className = 'clock-day-indicator prev-day';
        dayEl.textContent = '-1天';
      } else if (dayDiff !== 0) {
        dayEl.className = 'clock-day-indicator next-day';
        dayEl.textContent = (dayDiff > 0 ? '+' : '') + dayDiff + '天';
      } else {
        dayEl.className = 'clock-day-indicator same-day';
        dayEl.textContent = '今天';
      }
    }
  });
}

function startUpdateLoop() {
  if (updateInterval) clearInterval(updateInterval);
  updateAllClocks();
  updateInterval = setInterval(updateAllClocks, 1000);
}

// Event: Add city
$addBtn.addEventListener('click', function() {
  var tz = $citySelect.value;
  if (!tz) return;
  var city = CITIES.find(function(c) { return c.timezone === tz; });
  
  var added = false;
  if (city) {
    added = addClock(city);
  } else {
    // Custom timezone (fallback)
    added = addClock({ name: tz, timezone: tz, country: '', isLocal: false });
  }

  if (added) {
    $citySelect.value = '';
  } else {
    alert('该城市已添加');
    $citySelect.value = '';
  }
});

// Initialize
initCitySelect();
loadClocks();