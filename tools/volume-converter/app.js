// Volume converter: full unit grid, any input updates all others.
// All units convert to/from cubic meters as the base unit.
var UNITS = [
  { id: 'm3',   name: '立方米',   nameEn: 'Cubic meter',      symbol: 'm³',   toBase: 1 },
  { id: 'km3',  name: '立方千米', nameEn: 'Cubic kilometer',  symbol: 'km³',  toBase: 1e9 },
  { id: 'dm3',  name: '立方分米', nameEn: 'Cubic decimeter',  symbol: 'dm³',  toBase: 0.001 },
  { id: 'cm3',  name: '立方厘米', nameEn: 'Cubic centimeter', symbol: 'cm³',  toBase: 1e-6 },
  { id: 'mm3',  name: '立方毫米', nameEn: 'Cubic millimeter', symbol: 'mm³',  toBase: 1e-9 },
  { id: 'l',    name: '升',       nameEn: 'Liter',            symbol: 'L',    toBase: 0.001 },
  { id: 'ml',   name: '毫升',     nameEn: 'Milliliter',       symbol: 'mL',   toBase: 1e-6 },
  { id: 'gal',  name: '加仑',     nameEn: 'Gallon',           symbol: 'gal',  toBase: 0.003785411784 },
  { id: 'qt',   name: '夸脱',     nameEn: 'Quart',            symbol: 'qt',   toBase: 0.000946352946 },
  { id: 'pt',   name: '品脱',     nameEn: 'Pint',             symbol: 'pt',   toBase: 0.000473176473 },
  { id: 'cup',  name: '杯',       nameEn: 'Cup',              symbol: 'cup',  toBase: 0.0002365882365 },
  { id: 'floz', name: '液量盎司', nameEn: 'Fluid ounce',      symbol: 'fl oz',toBase: 2.95735295625e-5 },
  { id: 'cuft', name: '立方英尺', nameEn: 'Cubic foot',       symbol: 'cu ft',toBase: 0.028316846592 },
  { id: 'cuyd', name: '立方码',   nameEn: 'Cubic yard',       symbol: 'cu yd',toBase: 0.764554858 },
  { id: 'cuin', name: '立方英寸', nameEn: 'Cubic inch',       symbol: 'cu in',toBase: 1.6387064e-5 },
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
if (inputs['m3']) {
  inputs['m3'].value = '1';
  convertAll('m3');
} else if (inputs['l']) {
  inputs['l'].value = '1';
  convertAll('l');
}
