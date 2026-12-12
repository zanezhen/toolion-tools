// Weight converter: full unit grid, any input updates all others.
// All units convert to/from kilograms as the base unit.
var UNITS = [
  { id: 'kg',   name: '千克',     nameEn: 'Kilogram', symbol: 'kg',   toBase: 1 },
  { id: 'g',    name: '克',       nameEn: 'Gram',     symbol: 'g',    toBase: 0.001 },
  { id: 'mg',   name: '毫克',     nameEn: 'Milligram',symbol: 'mg',   toBase: 0.000001 },
  { id: 't',    name: '公吨',     nameEn: 'Tonne',    symbol: 't',    toBase: 1000 },
  { id: 'ct',   name: '克拉',     nameEn: 'Carat',    symbol: 'ct',   toBase: 0.0002 },
  { id: 'oz',   name: '盎司',     nameEn: 'Ounce',    symbol: 'oz',   toBase: 0.028349523125 },
  { id: 'lb',   name: '磅',       nameEn: 'Pound',    symbol: 'lb',   toBase: 0.45359237 },
  { id: 'st',   name: '英石',     nameEn: 'Stone',    symbol: 'st',   toBase: 6.35029318 },
];

var UNIT_BY_ID = {};
UNITS.forEach(function(u) { UNIT_BY_ID[u.id] = u; });

function toBase(value, unitId) {
  return value * UNIT_BY_ID[unitId].toBase;
}

function fromBase(baseValue, unitId) {
  return baseValue / UNIT_BY_ID[unitId].toBase;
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
if (inputs['kg']) {
  inputs['kg'].value = '1';
  convertAll('kg');
} else if (inputs['g']) {
  inputs['g'].value = '1';
  convertAll('g');
}
