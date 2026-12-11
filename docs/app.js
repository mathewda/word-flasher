'use strict';
const $ = id => document.getElementById(id);
const setup = $('setup'), display = $('display'), stage = $('stage'), word = $('word');
const message = $('message'), speed = $('speed'), loop = $('loop'), manual = $('manual');
const panel = $('panel'), reveal = $('reveal');
const colors = {white:'#fff', yellow:'#ffe45e', green:'#63ff8c', red:'#ff636d'};
const key = 'word-flasher/preferences/v1';
let words = [], index = 0, running = false, active = false, timer, hintTimer, frame;
let wake, acquiring = false;
const color = () => document.querySelector('input[name=color]:checked').value;
try {
  const saved = JSON.parse(localStorage.getItem(key) || '{}');
  if (typeof saved.message === 'string') message.value = saved.message;
  if (Number.isFinite(saved.speed) && saved.speed >= .3 && saved.speed <= 3) speed.value = saved.speed;
  if (typeof saved.loop === 'boolean') loop.checked = saved.loop;
  if (typeof saved.manual === 'boolean') manual.checked = saved.manual;
  if (Object.hasOwn(colors, saved.color)) document.querySelector('input[value='+saved.color+']').checked = true;
} catch {}
function prefs() {
  $('rate').value = Number(speed.value).toFixed(1) + ' s';
  try { localStorage.setItem(key, JSON.stringify({message:message.value, speed:+speed.value, loop:loop.checked, manual:manual.checked, color:color()})); } catch {}
}
$('form').addEventListener('input', () => { $('error').hidden = true; prefs(); });
$('form').addEventListener('change', prefs);
prefs();
function fit() {
  if (!active) return;
  const w = stage.clientWidth - 8, h = stage.clientHeight - 6;
  if (w <= 0 || h <= 0) return;
  let low = 0, high = h;
  // Measure the rendered glyph string with the actual font, direction and emoji fallback.
  for (let i=0; i<15; i++) {
    const size = (low + high) / 2;
    word.style.fontSize = size + 'px';
    const rect = word.getBoundingClientRect();
    if (rect.width <= w && rect.height <= h) low = size; else high = size;
  }
  word.style.fontSize = low + 'px';
}
function requestFit() { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); }
if ('ResizeObserver' in window) new ResizeObserver(requestFit).observe(stage);
window.addEventListener('resize', requestFit);
window.visualViewport?.addEventListener('resize', requestFit);
function render() {
  word.textContent = words[index];
  $('progress').textContent = (index+1) + ' / ' + words.length + (manual.checked ? ' · Manual' : '');
  $('previous').disabled = !loop.checked && index === 0;
  $('next').disabled = !loop.checked && index === words.length-1;
  $('pause').textContent = running ? 'Pause' : 'Resume';
  fit();
}
function wantsWake() { return active && (running || manual.checked) && document.visibilityState === 'visible'; }
async function syncWake() {
  if (!wantsWake()) {
    const old = wake; wake = null;
    if (old && !old.released) { try { await old.release(); } catch {} }
    return;
  }
  if ((wake && !wake.released) || acquiring || !navigator.wakeLock) return;
  acquiring = true;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (wantsWake() && !lock.released) {
      wake = lock;
      lock.addEventListener('release', () => { if (wake === lock) wake = null; });
    } else if (!lock.released) await lock.release();
  } catch {} finally { acquiring = false; }
}
function schedule() {
  clearTimeout(timer);
  if (running && active && !manual.checked && document.visibilityState === 'visible') {
    timer = setTimeout(() => {
      if (!loop.checked && index === words.length-1) {
        setRunning(false);
        controls(true);
      } else step(1);
    }, +speed.value * 1000);
  }
}
document.addEventListener('visibilitychange', () => { schedule(); syncWake(); });
function setRunning(value) { running = value; render(); schedule(); syncWake(); }
function step(delta) {
  const candidate = index + delta;
  index = loop.checked ? (candidate + words.length) % words.length : Math.max(0, Math.min(words.length-1, candidate));
  render(); schedule(); syncWake();
}
function controls(show, focus = false) {
  panel.hidden = !show;
  reveal.hidden = show;
  reveal.setAttribute('aria-expanded', String(show));
  display.classList.toggle('open', show);
  fit();
  if (focus) (show ? $('hide') : reveal).focus({preventScroll:true});
}
function leave() {
  active = false; running = false; schedule(); syncWake(); clearTimeout(hintTimer);
  display.hidden = true; setup.hidden = false;
  document.body.classList.remove('playing');
  $('start').focus({preventScroll:true});
}
$('form').addEventListener('submit', e => {
  e.preventDefault();
  words = message.value.match(/\S+/gu) || [];
  if (!words.length) { $('error').hidden = false; message.focus(); return; }
  prefs(); document.activeElement?.blur();
  active = true; index = 0;
  word.style.color = colors[color()];
  setup.hidden = true; display.hidden = false;
  document.body.classList.add('playing');
  controls(false);
  reveal.focus({preventScroll:true});
  $('hint').textContent = manual.checked ? 'Tap for next word · ••• for controls' : 'Tap the screen for controls';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { $('hint').textContent = ''; }, 3300);
  setRunning(!manual.checked);
});
reveal.addEventListener('click', () => controls(true,true));
$('hide').addEventListener('click', () => controls(false,true));
stage.addEventListener('click', () => manual.checked ? step(1) : controls(panel.hidden));
$('previous').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('restart').addEventListener('click', () => { index = 0; setRunning(!manual.checked); controls(false,true); });
$('edit').addEventListener('click', leave);
$('pause').addEventListener('click', () => {
  if (!running && !loop.checked && index === words.length-1) index = 0;
  setRunning(!running);
  if (running) controls(false,true);
});
document.addEventListener('keydown', e => {
  if (!active || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { e.preventDefault(); if (panel.hidden) controls(true,true); else leave(); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
});
manual.addEventListener('change', () => {
  $('pause').hidden = manual.checked;
  speed.disabled = manual.checked;
});
manual.dispatchEvent(new Event('change'));
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'}).catch(() => {});
}
