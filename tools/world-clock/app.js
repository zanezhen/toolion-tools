// World Clock App

// Predefined cities with timezones
var CITIES = [
  { name: 'Beijing', timezone: 'Asia/Shanghai', country: 'China' },
  { name: 'Shanghai', timezone: 'Asia/Shanghai', country: 'China' },
  { name: 'Hong Kong', timezone: 'Asia/Hong_Kong', country: 'China' },
  { name: 'Taipei', timezone: 'Asia/Taipei', country: 'China' },
  { name: 'Tokyo', timezone: 'Asia/Tokyo', country: 'Japan' },
  { name: 'Seoul', timezone: 'Asia/Seoul', country: 'South Korea' },
  { name: 'Singapore', timezone: 'Asia/Singapore', country: 'Singapore' },
  { name: 'Dubai', timezone: 'Asia/Dubai', country: 'UAE' },
  { name: 'Moscow', timezone: 'Europe/Moscow', country: 'Russia' },
  { name: 'Istanbul', timezone: 'Europe/Istanbul', country: 'Turkey' },
  { name: 'Berlin', timezone: 'Europe/Berlin', country: 'Germany' },
  { name: 'Paris', timezone: 'Europe/Paris', country: 'France' },
  { name: 'London', timezone: 'Europe/London', country: 'United Kingdom' },
  { name: 'New York', timezone: 'America/New_York', country: 'United States' },
  { name: 'Chicago', timezone: 'America/Chicago', country: 'United States' },
  { name: 'Denver', timezone: 'America/Denver', country: 'United States' },
  { name: 'Los Angeles', timezone: 'America/Los_Angeles', country: 'United States' },
  { name: 'Vancouver', timezone: 'America/Vancouver', country: 'Canada' },
  { name: 'Toronto', timezone: 'America/Toronto', country: 'Canada' },
  { name: 'Sao Paulo', timezone: 'America/Sao_Paulo', country: 'Brazil' },
  { name: 'Buenos Aires', timezone: 'America/Argentina/Buenos_Aires', country: 'Argentina' },
  { name: 'Sydney', timezone: 'Australia/Sydney', country: 'Australia' },
  { name: 'Melbourne', timezone: 'Australia/Melbourne', country: 'Australia' },
  { name: 'Auckland', timezone: 'Pacific/Auckland', country: 'New Zealand' },
  { name: 'Honolulu', timezone: 'Pacific/Honolulu', country: 'United States' },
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
    // Distinguish cities that share the same timezone by name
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
        name: 'Local',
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
    return new Intl.DateTimeFormat('en-US', {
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
    return new Intl.DateTimeFormat('en-US', {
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

// Format the time difference
function formatDiff(minutes) {
  var h = Math.floor(minutes / 60);
  var m = minutes % 60;
  if (h > 0 && m > 0) return h + ' hr ' + m + ' min';
  if (h > 0) return h + ' hr';
  return m + ' min';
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
    var dayText = 'Today';
    if (dayDiff === 1) {
      dayClass = 'next-day'; dayText = '+1 day';
    } else if (dayDiff === -1) {
      dayClass = 'prev-day'; dayText = '-1 day';
    } else if (dayDiff !== 0) {
      dayClass = 'next-day'; dayText = (dayDiff > 0 ? '+' : '') + dayDiff + ' day';
    }

    card.innerHTML = 
      '<button class="delete-btn" data-timezone="' + clock.timezone + '" title="Delete" aria-label="Delete city">' +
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
      if (confirm('Remove ' + (clocks.find(function(c) { return c.timezone === tz; }) || {name: tz}).name + '?')) {
        removeClock(tz);
      }
    });
  });

  // Refresh the times right after rendering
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
      // Use minutes (not hours) to avoid drift from half-hour timezones
      var diffMinutes = Math.round((targetTime - localTime) / 60000);
      
      if (diffMinutes === 0) {
        diffEl.textContent = 'Same timezone';
        diffEl.style.color = 'var(--accent)';
      } else if (diffMinutes > 0) {
        diffEl.textContent = 'Ahead of local by ' + formatDiff(diffMinutes);
        diffEl.style.color = 'var(--accent)';
      } else {
        diffEl.textContent = 'Behind local by ' + formatDiff(Math.abs(diffMinutes));
        diffEl.style.color = 'var(--warn)';
      }
    }

    if (dayEl) {
      var dayDiff = getDayDiff(localTz, clock.timezone);
      if (dayDiff === 1) {
        dayEl.className = 'clock-day-indicator next-day';
        dayEl.textContent = '+1 day';
      } else if (dayDiff === -1) {
        dayEl.className = 'clock-day-indicator prev-day';
        dayEl.textContent = '-1 day';
      } else if (dayDiff !== 0) {
        dayEl.className = 'clock-day-indicator next-day';
        dayEl.textContent = (dayDiff > 0 ? '+' : '') + dayDiff + ' day';
      } else {
        dayEl.className = 'clock-day-indicator same-day';
        dayEl.textContent = 'Today';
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
    alert('This city is already added');
    $citySelect.value = '';
  }
});

// Initialize
initCitySelect();
loadClocks();