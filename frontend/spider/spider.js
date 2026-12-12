(function () {
  'use strict';
  var BASE = document.currentScript.src.replace(/[^/]*$/, '');

  /* ---- EDIT HERE ---- */
  var CONFIG = {
    defaultName: 'Mochi',
    threadLength: 120,
    // optional recordings by mood, e.g. { happy: 'audio/happy.mp3', crying: 'audio/cry.mp3' }
    sounds: {}
  };
  var LINES = {
    happy: ['Hehe!', 'Yay!', 'That tickles!', "Hi! I'm {name}!"],
    surprised: ['Hey!', 'Oh! You startled me!', 'Whoa!'],
    angry: ['What are you doing?', 'Stop poking me!', 'Hmph!', '{name} is not a button!'],
    crying: ['Ouch! That hurts.', "I'm sad...", "Waaah! Be gentle with {name}."],
    shy: ['Um... hi.', "You're looking at me..."],
    sad: ["Don't leave me!", 'Come back soon...'],
    dizzy: ['So dizzy!', 'Huff! Too fast!'],
    sleepy: ['Yawn... so sleepy.'],
    calm: ["Okay, I feel better now.", '{name} forgives you.'],
    button: ['Ooh, a button!', 'Nice click!', 'What does that do?'],
    person: ['Hello, {user}!', 'Oh, it is {user}!', 'Say hi to {user}!', 'Nice to meet you, {user}!']
  };
  // lid: top eyelid, low: bottom eyelid, tilt: + angry / - sad, mw/mo/mc: mouth width, opening, curve
  var MOODS = {
    neutral:  {lid:0,  low:0,  tilt:0,   mw:38, mo:0,  mc:18,  blush:0,  y:0},
    happy:    {lid:0,  low:.2, tilt:0,   mw:55, mo:16, mc:34,  blush:.5, y:-4},
    curious:  {lid:0,  low:0,  tilt:0,   mw:20, mo:8,  mc:8,   blush:0,  y:6},
    surprised:{lid:0,  low:0,  tilt:0,   mw:24, mo:34, mc:0,   blush:0,  y:-14},
    sad:      {lid:.3, low:0,  tilt:-.5, mw:28, mo:0,  mc:-22, blush:0,  y:16},
    crying:   {lid:.28,low:.1, tilt:-.6, mw:34, mo:20, mc:-26, blush:.3, y:14},
    angry:    {lid:.34,low:.12,tilt:.7,  mw:30, mo:0,  mc:-16, blush:.8, y:0},
    shy:      {lid:.12,low:.12,tilt:-.2, mw:20, mo:0,  mc:10,  blush:1,  y:6},
    sleepy:   {lid:.62,low:0,  tilt:0,   mw:16, mo:4,  mc:4,   blush:0,  y:10},
    dizzy:    {lid:.15,low:.15,tilt:0,   mw:30, mo:14, mc:-6,  blush:0,  y:4}
  };

  var store = {
    get: function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var petName = store.get('spiderName', CONFIG.defaultName);
  var muted = store.get('spiderMuted', '') === '1';
  var synth = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;

  function img(n) { return '<image href="' + BASE + 'layers/' + n + '.png" x="230" y="620" width="1086" height="700"/>'; }
  function eye(s, x) {
    return '<clipPath id="c' + s + '"><circle cx="' + x + '" cy="885" r="106"/></clipPath>' +
      '<circle cx="' + x + '" cy="885" r="106" fill="#fff"/>' +
      '<g clip-path="url(#c' + s + ')"><g id="p' + s + '">' + img('pupil' + s) + '</g>' +
      '<path id="lid' + s + '" fill="#282828" stroke="#000" stroke-width="10"/>' +
      '<path id="low' + s + '" fill="#282828" stroke="#000" stroke-width="10"/></g>' +
      '<circle cx="' + x + '" cy="885" r="106" fill="none" stroke="#000" stroke-width="9"/>' +
      '<ellipse class="blush" cx="' + (x + (s === 'L' ? -40 : 40)) + '" cy="1015" rx="52" ry="24" fill="#ff6f91"/>' +
      '<path class="tear" fill="#8fd8ff" stroke="#fff" stroke-width="4" d="M0 -30Q24 6 0 22Q-24 6 0 -30Z"/>';
  }
  var legs = ['leg1', 'leg2', 'leg3', 'front', 'foot'];
  function leg(n) { return '<g class="leg" data-n="' + n + '">' + img(n) + '</g>'; }

  var host = document.createElement('div');
  document.body.appendChild(host);
  var root = host.attachShadow({mode: 'open'});
  root.innerHTML = '<link rel="stylesheet" href="' + BASE + 'spider.css">' +
    '<div class="swing" style="visibility:hidden"><div class="thread"></div>' +
    '<svg viewBox="230 620 1086 700"><g class="body-hit" tabindex="0" role="button" aria-label="Pet the spider">' +
    ['leg1', 'leg2', 'leg3'].map(function (n) { return leg(n + 'L') + leg(n + 'R'); }).join('') +
    img('body') + eye('L', 618) + eye('R', 925) +
    '<path id="mouth" fill="#6b1428" stroke="#ff9bb0" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>' +
    leg('frontL') + leg('footL') + leg('frontR') + leg('footR') +
    '</g></svg><div class="bubble" aria-live="polite"></div></div>' +
    '<details><summary>Spider settings</summary><input maxlength="24" aria-label="Spider name">' +
    '<button id="save">Save name</button><select aria-label="Voice"></select><button id="mute"></button></details>';

  function $(s) { return root.querySelector(s); }
  var swing = $('.swing'), thread = $('.thread'), svg = $('svg'), mouth = $('#mouth'), bubble = $('.bubble');
  $('link').onload = function () { swing.style.visibility = 'visible'; };

  /* ---- voice and sound ---- */
  var speaking = false, sayText = '', sayPos = 0, lastSay = 0, bubbleTimer, voices = [], utter, recording, audioCtx;
  function pick(a) {
    var v; do { v = a[Math.random() * a.length | 0]; } while (a.length > 1 && v === a.last);
    return (a.last = v);
  }
  function say(text, force) {
    var now = Date.now();
    if (!force && (speaking || now - lastSay < 6000)) return;
    lastSay = now;
    text = text.replace('{name}', function () { return petName; });
    bubble.textContent = text; bubble.classList.add('on');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.classList.remove('on'); }, 2000 + text.length * 60);
    if (synth) { utter = null; synth.cancel(); speaking = false; }
    if (muted || !synth) return;
    var u = utter = new SpeechSynthesisUtterance(text);
    var v = voices[$('select').value]; if (v) u.voice = v;
    u.pitch = 1.6; u.rate = 1.02;
    u.onstart = function () { if (utter === u) { speaking = true; sayText = text; sayPos = 0; } };
    u.onboundary = function (e) { if (utter === u) sayPos = e.charIndex; };
    u.onend = u.onerror = function () { if (utter === u) speaking = false; };
    synth.speak(u);
  }
  function tone(from, to, dur, delay) {
    if (muted) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    audioCtx = audioCtx || new AC(); if (audioCtx.state === 'suspended') audioCtx.resume();
    var t = audioCtx.currentTime + (delay || 0), o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  }
  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices();
    var sel = $('select'), saved = store.get('spiderVoice', '');
    sel.innerHTML = '';
    voices.forEach(function (v, i) { sel.add(new Option(v.name, i, false, v.name === saved)); });
  }
  loadVoices(); if (synth) synth.onvoiceschanged = loadVoices;
  if (!synth) $('select').replaceWith('Speech is not supported in this browser.');
  $('select') && ($('select').onchange = function () { store.set('spiderVoice', voices[this.value].name); say('Do you like this voice?', true); });
  function muteLabel() { $('#mute').textContent = muted ? 'Unmute' : 'Mute'; }
  muteLabel();
  $('#mute').onclick = function () {
    muted = !muted; store.set('spiderMuted', muted ? '1' : ''); muteLabel();
    if (muted) { utter = null; speaking = false; if (synth) synth.cancel(); if (recording) recording.pause(); }
  };
  $('input').value = petName;
  function saveName() {
    var v = $('input').value.trim(); if (!v) return;
    petName = v; store.set('spiderName', v); feel('happy', 3); say('Yay! My name is {name}!', true);
  }
  $('#save').onclick = saveName;
  $('input').onkeydown = function (e) { if (e.key === 'Enter') saveName(); };

  /* ---- emotions ---- */
  var mood = 'neutral', until = 0, pokes = 0, lastPoke = 0, lastMove = Date.now();
  function feel(m, secs) { mood = m; until = Date.now() + secs * 1000; }
  function react(m, secs, force) {
    feel(m, secs);
    if (CONFIG.sounds[m]) {
      if (!muted) { if (recording) recording.pause(); recording = new Audio(BASE + CONFIG.sounds[m]); recording.play().catch(function () {}); }
    } else if (LINES[m]) say(pick(LINES[m]), force);
  }
  function poke() {
    pokes++; lastPoke = lastMove = Date.now();
    var m = pokes === 1 ? 'happy' : pokes === 2 ? 'surprised' : pokes < 7 ? 'angry' : 'crying';
    if (m === 'crying') { tone(700, 300, .4); tone(650, 250, .5, .45); }
    else if (m === 'angry') tone(180, 90, .25);
    else tone(600, 1100, .15);
    react(m, m === 'crying' ? 6 : 3, true);
  }
  $('.body-hit').addEventListener('click', poke);
  $('.body-hit').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); } });

  /* ---- cursor ---- */
  var mx = innerWidth / 2, my = innerHeight / 2, mt = 0, speed = 0, near = false, nearSince = 0, fastCount = 0, glance = null;
  function centre() { var r = svg.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; }
  document.addEventListener('pointermove', function (e) {
    var now = performance.now(), c = centre();
    var dt = Math.max(now - mt, 8);
    speed = mt && dt < 150 ? Math.hypot(e.clientX - mx, e.clientY - my) / dt : 0;
    mx = e.clientX; my = e.clientY; mt = now; lastMove = Date.now(); glance = null;
    var d = Math.hypot(mx - c.x, my - c.y), was = near, busy = Date.now() < until && mood !== 'curious';
    near = d < 260;
    if (near && !was) nearSince = Date.now();
    fastCount = speed > 4 ? fastCount + 1 : Math.max(0, fastCount - .2);
    if (busy) return;
    if (fastCount > 14) { fastCount = 0; tone(250, 120, .3); react('dizzy', 3); }
    else if (near && speed > 2.5) react('surprised', 1.2);
    else if (near && !was) feel('curious', 2);
    else if (!near && was && Date.now() - nearSince > 2500) { if (Math.random() < .5) react('sad', 2); else feel('sad', 2); }
  });

  /* ---- react to the existing page, without editing it ---- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b) return;
    var r = b.getBoundingClientRect();
    glance = {x: r.left + r.width / 2, y: r.top + r.height / 2, t: Date.now() + 1500};
    lastMove = Date.now(); feel('curious', 1.5);
    if (!/toggleUser|randomUser/.test(b.getAttribute('onclick') || '') && Math.random() < .5) say(pick(LINES.button));
  });
  var userName = document.getElementById('user-name');
  if (userName) new MutationObserver(function () {
    var n = userName.textContent.trim();
    feel('happy', 3); say(pick(LINES.person).replace('{user}', function () { return n; }), true);
  }).observe(userName, {childList: true, characterData: true, subtree: true});

  /* ---- animation loop ---- */
  var cur = Object.assign({}, MOODS.neutral), look = {x: 0, y: 0}, nextBlink = 2000, blinkAt = -1e4, idleLook = {x: 0, y: 0}, nextLook = 0, hoverCalm = 0;
  var legEls = root.querySelectorAll('.leg'), lids = {L: $('#lidL'), R: $('#lidR')}, lows = {L: $('#lowL'), R: $('#lowR')};
  var tears = root.querySelectorAll('.tear'), blushes = root.querySelectorAll('.blush');
  var calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches ? .2 : 1;
  var PIVOT = {leg1: [500, 800], leg2: [500, 920], leg3: [515, 1010], front: [530, 1060], foot: [650, 1085]};

  function frame(t) {
    var now = Date.now();
    if (pokes && now - lastPoke > 3000) { pokes--; lastPoke = now - 1500; if (!pokes) react('calm', 0); }
    if (now > until) {
      mood = pokes >= 7 ? 'sad' : pokes >= 3 ? 'angry' : now - lastMove > 30000 ? 'sleepy' : near ? 'curious' : 'neutral';
    }
    // a still cursor resting near the spider makes it shy
    hoverCalm = near && now - lastMove > 2500 && now - lastMove < 7000;
    var m = MOODS[hoverCalm && now > until && !pokes ? 'shy' : mood] || MOODS.neutral;
    for (var k in m) cur[k] += (m[k] - cur[k]) * .12;

    var c = centre(), g = glance && now < glance.t ? glance : {x: mx, y: my};
    var dx = g.x - c.x, dy = g.y - c.y, d = Math.hypot(dx, dy) || 1, reach = Math.min(d / 200, 1) * 24;
    var tx = dx / d * reach, ty = dy / d * reach;
    if (now - lastMove > 4000) {
      if (t > nextLook) { idleLook = {x: Math.random() * 44 - 22, y: Math.random() * 24 - 12}; nextLook = t + 1200 + Math.random() * 2000; }
      tx = idleLook.x; ty = idleLook.y;
    }
    if (hoverCalm && !pokes) { tx = -24; ty = 14; }
    if (mood === 'dizzy') { tx = Math.cos(t / 80) * 22; ty = Math.sin(t / 80) * 22; }
    look.x += (tx - look.x) * .18; look.y += (ty - look.y) * .18;

    if (t > nextBlink) { blinkAt = t; nextBlink = t + (mood === 'sleepy' ? 1800 : 2000 + Math.random() * 3500); }
    var bd = mood === 'sleepy' ? 500 : 160, bp = (t - blinkAt) / bd, blink = bp < 1 ? Math.sin(bp * Math.PI) : 0;

    ['L', 'R'].forEach(function (s, i) {
      var x = s === 'L' ? 618 : 925, dir = i ? -1 : 1, lid = Math.max(cur.lid, blink);
      var y = 760 + lid * 248, sl = cur.tilt * 55 * dir * (1 - blink);
      lids[s].setAttribute('d', 'M' + (x - 130) + ' 700H' + (x + 130) + 'V' + (y + sl) + 'Q' + x + ' ' + (y + 18) + ' ' + (x - 130) + ' ' + (y - sl) + 'Z');
      var yl = 1010 - cur.low * 200;
      lows[s].setAttribute('d', 'M' + (x - 130) + ' 1100H' + (x + 130) + 'V' + yl + 'Q' + x + ' ' + (yl - 40) + ' ' + (x - 130) + ' ' + yl + 'Z');
      var wide = mood === 'surprised' ? .9 : 1, px = s === 'L' ? 632 : 911;
      $('#p' + s).setAttribute('transform', 'translate(' + (x - px + (i ? -6 : 6) + look.x) + ' ' + look.y + ') translate(' + px + ' 887) scale(' + wide + ') translate(' + -px + ' -887)');
      var fall = (t / 900 + i * .5) % 1;
      tears[i].setAttribute('transform', 'translate(' + (x + 55 * -dir) + ' ' + (975 + fall * 220) + ')');
      tears[i].style.opacity = mood === 'crying' ? 1 - fall : 0;
      blushes[i].style.opacity = cur.blush * .75;
    });

    // mouth: shapes follow the letters being spoken
    var w = cur.mw, o = cur.mo, curve = cur.mc;
    if (speaking) {
      sayPos += .22;
      var ch = (sayText[Math.floor(sayPos)] || ' ').toLowerCase();
      var v = 'a'.indexOf(ch) === 0 ? [36, 34] : /[ei]/.test(ch) ? [46, 18] : /[ou]/.test(ch) ? [22, 28] : /[mbp .,!?]/.test(ch) ? [32, 0] : [34, 12];
      w = v[0]; o = v[1]; curve *= .4;
    }
    mouth._o = (mouth._o || 0) + (o - (mouth._o || 0)) * .4;
    o = mouth._o;
    var X = 772, Y = 1040 - curve / 2;
    mouth.setAttribute('d', 'M' + (X - w) + ' ' + Y + 'Q' + X + ' ' + (Y + curve - o) + ' ' + (X + w) + ' ' + Y + 'Q' + X + ' ' + (Y + curve + o * 1.6) + ' ' + (X - w) + ' ' + Y + 'Z');

    legEls.forEach(function (el, i) {
      var id = el.getAttribute('data-n'), p = PIVOT[id.slice(0, -1)], right = id.slice(-1) === 'R';
      var a = Math.sin(t / (mood === 'angry' || mood === 'happy' ? 120 : 600) + i * 1.7) * 2.5 * calmMotion;
      el.setAttribute('transform', 'rotate(' + (right ? -a : a) + ' ' + (right ? 1543 - p[0] : p[0]) + ' ' + p[1] + ')');
    });

    var shake = mood === 'angry' ? Math.sin(t / 30) * 3 : mood === 'crying' ? Math.sin(t / 45) * 2 : 0;
    var amp = (mood === 'sleepy' ? 6 : 4) * calmMotion;
    thread.style.height = CONFIG.threadLength + cur.y + Math.sin(t / (mood === 'happy' ? 180 : 700)) * 5 * calmMotion + 'px';
    swing.style.transform = 'translateX(' + shake + 'px) rotate(' + Math.sin(t / 1100) * amp + 'deg)';
    var puff = mood === 'angry' ? 1.04 + Math.sin(t / 200) * .03 : 1;
    svg.style.transform = 'scale(' + puff + ')';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
