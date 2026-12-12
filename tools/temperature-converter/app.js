// Temperature converter: full unit grid, any input updates all others.
// Temperature conversion is not a pure multiply — it needs offset handling.
// Base unit: Celsius (°C)
var UNITS = [
  { id: 'c',  name: '摄氏度', nameEn: 'Celsius',    symbol: '°C' },
  { id: 'f',  name: '华氏度', nameEn: 'Fahrenheit', symbol: '°F' },
  { id: 'k',  name: '开尔文', nameEn: 'Kelvin',     symbol: 'K' },
];

function cToF(c) { return c * 9 / 5 + 32; }
function fToC(f) { return (f - 32) * 5 / 9; }
function cToK(c) { return c + 273.15; }
function kToC(k) { return k - 273.15; }

// Convert any unit to Celsius (base)
function toBase(value, unitId) {
  switch (unitId) {
    case 'c': return value;
    case 'f': return fToC(value);
    case 'k': return kToC(value);
    default: return value;
  }
}

// Convert Celsius (base) to any unit
function fromBase(baseValue, unitId) {
  switch (unitId) {
    case 'c': return baseValue;
    case 'f': return cToF(baseValue);
    case 'k': return cToK(baseValue);
    default: return baseValue;
  }
}

function formatNumber(num) {
  if (num === null || num === undefined || isNaN(num)) return '';
  var rounded = Math.round(num * 1e10) / 1e10;
  var str = rounded.toString();
  if (str.length > 16) {
    str = rounded.toExponential(6);
  }
  return str;
}

var $grid = document.getElementById('units-grid');
var inputs = {}; // unitId -> input element
var updating = false;

function renderGrid() {
  $grid.innerHTML = '';
  UNITS.forEach(function(u) {
    var card = document.createElement('div');
    card.className = 'unit-card';

    var label = document.createElement('div');
    label.className = 'unit-label';
    var name = document.createElement('span');
    name.className = 'unit-name';
    var isEn = (window.I18n && I18n.getLang && I18n.getLang() === 'en');
    name.textContent = isEn ? (u.nameEn || u.name) : u.name;
    var symbol = document.createElement('span');
    symbol.className = 'unit-symbol';
    symbol.textContent = u.symbol;
    label.appendChild(name);
    label.appendChild(symbol);

    var wrapper = document.createElement('div');
    wrapper.className = 'unit-input-wrapper';

    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'unit-input';
    input.placeholder = '0';
    input.dataset.unit = u.id;
    input.id = 'input-' + u.id;

    wrapper.appendChild(input);
    card.appendChild(label);
    card.appendChild(wrapper);
    $grid.appendChild(card);

    inputs[u.id] = input;
  });
}

function convertAll(fromUnitId) {
  if (updating) return;
  updating = true;

  var fromInput = inputs[fromUnitId];
  var raw = fromInput.value.trim();
  var val = parseFloat(raw);
  var isValid = raw !== '' && !isNaN(val);

  var base = isValid ? toBase(val, fromUnitId) : NaN;

  UNITS.forEach(function(u) {
    var input = inputs[u.id];
    if (u.id === fromUnitId) return;

    if (!isValid) {
      input.value = '';
      input.classList.remove('active');
      return;
    }

    var result = fromBase(base, u.id);
    input.value = formatNumber(result);
    input.classList.add('active');
  });

  fromInput.classList.add('active');
  updating = false;
}

function focusInput(unitId) {
  Object.values(inputs).forEach(function(input) {
    input.classList.remove('active');
  });
  var input = inputs[unitId];
  if (input) input.classList.add('active');
}

renderGrid();

UNITS.forEach(function(u) {
  var input = inputs[u.id];
  input.addEventListener('input', function() {
    focusInput(u.id);
    convertAll(u.id);
  });
  input.addEventListener('focus', function() {
    focusInput(u.id);
  });
  input.addEventListener('blur', function() {
    input.classList.remove('active');
  });
});

// Seed a default value
if (inputs['c']) {
  inputs['c'].value = '0';
  convertAll('c');
} else if (inputs['f']) {
  inputs['f'].value = '32';
  convertAll('f');
} else if (inputs['k']) {
  inputs['k'].value = '273.15';
  convertAll('k');
}
