/* 长夜电台 · 存档 —— 交互与解谜逻辑 */
(function () {
  'use strict';

  var KEY = 'latenight-arg-v1';
  var FLAGS = ['radio', 'tape', 'guestbook', 'door', 'ending'];
  var LABELS = {
    radio: '调频台 · 87.6',
    tape: '磁带编号 · B-07',
    guestbook: '404 背后的留言板',
    door: '信里的那扇门',
    ending: '最后的四个字'
  };

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function write(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  var ARG = {
    has: function (f) { return !!read()[f]; },
    mark: function (f) {
      var s = read();
      if (!s[f]) {
        s[f] = Date.now();
        write(s);
      }
      renderProgress();
    },
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
    }
  };
  window.ARG = ARG;

  function renderProgress() {
    var el = document.getElementById('progress');
    if (!el) return;
    var s = read();
    var n = 0;
    for (var i = 0; i < FLAGS.length; i++) {
      if (s[FLAGS[i]]) n++;
    }
    el.textContent = '已拾取信号 ' + n + ' / ' + FLAGS.length;
  }

  function normKey(v) {
    return String(v || '').replace(/[\s《》「」『』“”"'‘’。，,.!！?？:：;；·\-—_]/g, '');
  }

  /* 首页：最终口令 */
  window.checkFinal = function () {
    var input = document.getElementById('final-key');
    var msg = document.getElementById('final-msg');
    if (!input || !msg) return;
    if (normKey(input.value) === '无人接听') {
      msg.className = 'form-msg ok';
      msg.textContent = '信号已接通……';
      setTimeout(function () { location.href = 'ending.html'; }, 700);
    } else {
      msg.className = 'form-msg bad';
      msg.textContent = '没有回应。也许口令还藏在别的页面里。';
      input.select();
    }
  };

  /* 档案库：磁带编号 B-07 */
  function showFolder() {
    var f = document.getElementById('folder');
    if (!f) return;
    if (f.hidden) {
      f.hidden = false;
      setTimeout(function () {
        if (f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      f.hidden = false;
    }
  }

  window.unlockArchive = function () {
    var input = document.getElementById('tape-code');
    var msg = document.getElementById('archive-msg');
    if (!input || !msg) return;
    var v = String(input.value || '').toUpperCase().replace(/[\s\-_]/g, '');
    if (v === 'B07') {
      ARG.mark('tape');
      msg.className = 'form-msg ok';
      msg.textContent = '编号匹配。B-07 文件夹已调取。';
      showFolder();
    } else {
      msg.className = 'form-msg bad';
      msg.textContent = '编号不存在，或者这盘磁带不在架上。';
      input.select();
    }
  };

  /* 门：四位数字 1103 */
  window.checkDoor = function () {
    var input = document.getElementById('code');
    var msg = document.getElementById('door-msg');
    if (!input || !msg) return;
    var digits = String(input.value || '').replace(/\D/g, '');
    if (digits === '1103') {
      ARG.mark('door');
      msg.className = 'form-msg ok';
      msg.textContent = '门开了。';
      input.disabled = true;
      setTimeout(function () { location.href = 'truth.html'; }, 700);
    } else {
      msg.className = 'form-msg bad';
      msg.textContent = '门没有动。再想想那个日期。';
      input.classList.remove('shake');
      void input.offsetWidth;
      input.classList.add('shake');
      input.select();
    }
  };

  window.resetProgress = function () {
    ARG.reset();
    location.reload();
  };

  /* 调频台 */
  function initRadio() {
    var slider = document.getElementById('freq-slider');
    if (!slider) return;

    var tuner = document.getElementById('tuner');
    var freqEl = document.getElementById('freq-num');
    var statusEl = document.getElementById('freq-status');
    var transcript = document.getElementById('transcript');
    var toArchive = document.getElementById('to-archive');
    var canvas = document.getElementById('scope');
    var ctx = canvas ? canvas.getContext('2d') : null;

    var TARGET = 87.6;
    var TOL = 0.25;
    var freq = ARG.has('radio') ? TARGET : 93.2;
    var phase = 0;

    slider.value = String(freq);

    function locked() { return Math.abs(freq - TARGET) <= TOL; }

    function drawNoise() {
      if (!ctx) return;
      var w = canvas.width, h = canvas.height, i, x, y;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      if (locked()) {
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (x = 0; x <= w; x += 3) {
          var env = Math.sin((x / w) * Math.PI);
          y = h / 2 +
            Math.sin(x / 21 + phase) * Math.sin(x / 6.5 + phase * 1.37) * h * 0.30 * env +
            Math.sin(x / 3.1 - phase * 2.1) * 2.2 * env;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();
      } else {
        for (i = 0; i < 110; i++) {
          y = Math.floor(Math.random() * h) + 0.5;
          x = Math.random() * w;
          var ww = Math.random() * w * 0.5;
          ctx.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.26).toFixed(2) + ')';
          ctx.fillRect(x, y, ww, 1);
        }
        ctx.fillStyle = 'rgba(0,0,0,.5)';
        ctx.fillRect(0, (Math.random() * h) | 0, w, 1);
      }
    }

    function paint() {
      if (freqEl) freqEl.textContent = freq.toFixed(1);
      var on = locked();
      if (tuner) tuner.classList.toggle('locked', on);
      if (statusEl) {
        statusEl.textContent = on
          ? 'SIGNAL LOCKED · 87.6 MHz · 第 7 期录音残留'
          : 'NOISE · 没有信号';
      }
      if (transcript) transcript.hidden = !on;
      if (toArchive) toArchive.hidden = !on;
      if (on && !ARG.has('radio')) ARG.mark('radio');
    }

    function setFreq(v) {
      v = Math.max(85, Math.min(108, Math.round(v * 10) / 10));
      freq = v;
      slider.value = String(v);
      paint();
    }

    slider.addEventListener('input', function () {
      setFreq(parseFloat(slider.value));
    });

    var steps = document.querySelectorAll('[data-step]');
    for (var i = 0; i < steps.length; i++) {
      steps[i].addEventListener('click', function () {
        setFreq(freq + parseFloat(this.getAttribute('data-step')));
      });
    }

    paint();
    setInterval(function () {
      phase += 0.075;
      drawNoise();
    }, 70);
  }

  /* 结局清单 */
  function initChecklist() {
    var el = document.getElementById('checklist');
    if (!el) return;
    var s = read();
    el.innerHTML = '';
    FLAGS.forEach(function (f) {
      var li = document.createElement('li');
      var name = document.createElement('span');
      name.textContent = LABELS[f];
      var mark = document.createElement('b');
      var found = !!s[f];
      mark.textContent = found ? '已找到 ✓' : '未找到';
      if (!found) mark.style.color = '#888888';
      li.appendChild(name);
      li.appendChild(mark);
      el.appendChild(li);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderProgress();

    var page = document.body.getAttribute('data-page');
    if (page === 'guestbook') ARG.mark('guestbook');
    if (page === 'ending') ARG.mark('ending');

    initRadio();
    initChecklist();

    var folder = document.getElementById('folder');
    if (folder && ARG.has('tape')) folder.hidden = false;

    var keyInput = document.getElementById('final-key');
    if (keyInput) {
      keyInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') checkFinal();
      });
    }
    var tapeInput = document.getElementById('tape-code');
    if (tapeInput) {
      tapeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') unlockArchive();
      });
    }
    var codeInput = document.getElementById('code');
    if (codeInput) {
      codeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') checkDoor();
      });
    }
  });
})();
