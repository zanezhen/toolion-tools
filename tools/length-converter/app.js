// Length converter: full unit grid, any input updates all others.
// All units convert to/from meters as the base unit.
var UNITS = [
  { id: 'm',    name: '米',     nameEn: 'Meter',          symbol: 'm',   toMeter: 1 },
  { id: 'km',   name: '千米',   nameEn: 'Kilometer',      symbol: 'km',  toMeter: 1000 },
  { id: 'dm',   name: '分米',   nameEn: 'Decimeter',      symbol: 'dm',  toMeter: 0.1 },
  { id: 'cm',   name: '厘米',   nameEn: 'Centimeter',     symbol: 'cm',  toMeter: 0.01 },
  { id: 'mm',   name: '毫米',   nameEn: 'Millimeter',     symbol: 'mm',  toMeter: 0.001 },
  { id: 'um',   name: '微米',   nameEn: 'Micrometer',     symbol: 'μm',  toMeter: 0.000001 },
  { id: 'nm',   name: '纳米',   nameEn: 'Nanometer',      symbol: 'nm',  toMeter: 1e-9 },
  { id: 'pm',   name: '皮米',   nameEn: 'Picometer',      symbol: 'pm',  toMeter: 1e-12 },
  { id: 'ly',   name: '光年',   nameEn: 'Light-year',     symbol: 'ly',  toMeter: 9.4607e15 },
  { id: 'au',   name: '天文单位', nameEn: 'Astronomical unit', symbol: 'AU', toMeter: 1.496e11 },
  { id: 'mi',   name: '英里',   nameEn: 'Mile',           symbol: 'mi',  toMeter: 1609.344 },
  { id: 'ft',   name: '英尺',   nameEn: 'Foot',           symbol: 'ft',  toMeter: 0.3048 },
  { id: 'inch', name: '英寸',   nameEn: 'Inch',           symbol: 'in',  toMeter: 0.0254 },
  { id: 'yd',   name: '码',     nameEn: 'Yard',           symbol: 'yd',  toMeter: 0.9144 },
  { id: 'nmi',  name: '海里',   nameEn: 'Nautical mile',  symbol: 'nmi', toMeter: 1852 },
  { id: 'fath', name: '英寻',   nameEn: 'Fathom',         symbol: 'fm',  toMeter: 1.8288 },
  { id: 'fur',  name: '弗隆',   nameEn: 'Furlong',        symbol: 'fur', toMeter: 201.168 },
  { id: 'mil',  name: '密尔',   nameEn: 'Mil',            symbol: 'mil', toMeter: 0.0000254 },
];

var UNIT_BY_ID = {};
UNITS.forEach(function(u) { UNIT_BY_ID[u.id] = u; });

function toMeter(value, unitId) {
  return value * UNIT_BY_ID[unitId].toMeter;
}

function fromMeter(meterValue, unitId) {
  return meterValue / UNIT_BY_ID[unitId].toMeter;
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

  var meter = isValid ? toMeter(val, fromUnitId) : NaN;

  UNITS.forEach(function(u) {
    var input = inputs[u.id];
    if (u.id === fromUnitId) return;

    if (!isValid) {
      input.value = '';
      input.classList.remove('active');
      return;
    }

    var result = fromMeter(meter, u.id);
    input.value = formatNumber(result);
    input.classList.add('active');
  });

  // mark the source as active too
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

// Seed a default value so the page isn't blank
inputs['m'] ? null : null;
// Default: 1 meter
if (inputs['m']) {
  inputs['m'].value = '1';
  convertAll('m');
} else if (inputs['km']) {
  inputs['km'].value = '1';
  convertAll('km');
}
