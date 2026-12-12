/* Toolion shared sound effects
 * Synthesised with the Web Audio API - no asset files needed.
 * Sound is OFF by default; the choice is persisted per browser.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'toolion_sfx';
  var enabled = false;
  var ctx = null;

  try {
    enabled = localStorage.getItem(STORAGE_KEY) === 'on';
  } catch (e) { enabled = false; }

  function getCtx() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  // name -> { type, freq, dur, vol, sweep }
  var PRESETS = {
    click:   { type: 'square',   freq: 620,  dur: 0.05, vol: 0.13 },
    tap:     { type: 'square',   freq: 480,  dur: 0.04, vol: 0.10 },
    pop:     { type: 'sine',     freq: 880,  dur: 0.09, vol: 0.16 },
    score:   { type: 'triangle', freq: 990,  dur: 0.11, vol: 0.16 },
    hit:     { type: 'square',   freq: 240,  dur: 0.08, vol: 0.18 },
    bonk:    { type: 'sawtooth', freq: 150,  dur: 0.18, vol: 0.16 },
    flap:    { type: 'sine',     freq: 540,  dur: 0.08, vol: 0.14 },
    flip:    { type: 'triangle', freq: 720,  dur: 0.08, vol: 0.13 },
    eat:     { type: 'sine',     freq: 1040, dur: 0.07, vol: 0.15 },
    slide:   { type: 'triangle', freq: 380,  dur: 0.07, vol: 0.12 },
    start:   { type: 'sine',     freq: 660,  dur: 0.10, vol: 0.15 },
    win:     { type: 'triangle', freq: 1046, dur: 0.38, vol: 0.18, sweep: [1046, 1568] },
    lose:    { type: 'sawtooth', freq: 300,  dur: 0.42, vol: 0.15, sweep: [300, 110] }
  };

  function tone(p) {
    var c = getCtx();
    if (!c) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(p.freq, now);
    if (p.sweep && p.sweep.length === 2) {
      try { osc.frequency.exponentialRampToValueAtTime(p.sweep[1], now + p.dur); } catch (e) {}
    }
    gain.gain.setValueAtTime(p.vol, now);
    try { gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur); } catch (e) {}
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + p.dur + 0.02);
  }

  var SFX = {
    isEnabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) {}
      if (enabled) { getCtx(); }
      SFX.syncButtons();
    },
    toggle: function () {
      SFX.setEnabled(!enabled);
      return enabled;
    },
    play: function (name) {
      if (!enabled) return;
      var p = PRESETS[name];
      if (!p) return;
      try { tone(p); } catch (e) {}
    },
    syncButtons: function () {
      var btns = document.querySelectorAll('[data-sfx-toggle]');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        b.textContent = enabled ? '🔊' : '🔇';
        b.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        b.setAttribute('title', enabled ? '关闭音效' : '开启音效');
        b.setAttribute('data-i18n-title', enabled ? 'gsfxOff' : 'gsfxOn');
      }
    },
    init: function () {
      document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-sfx-toggle]') : null;
        if (b) { e.preventDefault(); SFX.toggle(); }
      }, true);
      SFX.syncButtons();
      // keep the button label in sync when the language changes
      if (global.I18n && typeof global.I18n.applyTranslations === 'function' && !global.I18n.__sfxPatched) {
        var orig = global.I18n.applyTranslations;
        global.I18n.applyTranslations = function () {
          var res = orig.apply(this, arguments);
          SFX.syncButtons();
          return res;
        };
        global.I18n.__sfxPatched = true;
      }
    }
  };

  global.SFX = SFX;

  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', function () { SFX.init(); });
    } else {
      SFX.init();
    }
  }
})(window);
