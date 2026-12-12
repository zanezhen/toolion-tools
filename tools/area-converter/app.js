// Area converter: full unit grid, any input updates all others.
// All units convert to/from square meters as the base unit.
var UNITS = [
  { id: 'm2',   name: '平方米',   nameEn: 'Square meter',      symbol: 'm²',   toBase: 1 },
  { id: 'km2',  name: '平方千米', nameEn: 'Square kilometer',  symbol: 'km²',  toBase: 1000000 },
  { id: 'ha',   name: '公顷',     nameEn: 'Hectare',           symbol: 'ha',   toBase: 10000 },
  { id: 'mu',   name: '亩',       nameEn: 'Mu',                symbol: 'mu',   toBase: 666.666666667 },
  { id: 'acre', name: '英亩',     nameEn: 'Acre',              symbol: 'acre', toBase: 4046.8564224 },
  { id: 'dm2',  name: '平方分米', nameEn: 'Square decimeter',  symbol: 'dm²',  toBase: 0.01 },
  { id: 'cm2',  name: '平方厘米', nameEn: 'Square centimeter', symbol: 'cm²',  toBase: 0.0001 },
  { id: 'mm2',  name: '平方毫米', nameEn: 'Square millimeter', symbol: 'mm²',  toBase: 0.000001 },
  { id: 'sqft', name: '平方英尺', nameEn: 'Square foot',       symbol: 'sq ft', toBase: 0.09290304 },
  { id: 'sqin', name: '平方英寸', nameEn: 'Square inch',       symbol: 'sq in', toBase: 0.00064516 },
  { id: 'sqyd', name: '平方码',   nameEn: 'Square yard',       symbol: 'sq yd', toBase: 0.83612736 },
  { id: 'sqmi', name: '平方英里', nameEn: 'Square mile',       symbol: 'sq mi', toBase: 2589988.110336 },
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
if (inputs['m2']) {
  inputs['m2'].value = '1';
  convertAll('m2');
} else if (inputs['km2']) {
  inputs['km2'].value = '1';
  convertAll('km2');
}
