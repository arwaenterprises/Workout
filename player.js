/* Workout player. Written in plain ES5 so older TV browsers can run it. */
(function () {
  'use strict';

  var GET_READY = 10;
  var data = null;
  var pick = { workout: null, who: null, level: null };
  var page = 'workout';
  var steps = [], index = 0, remaining = 0, lastTick = 0, timer = null;
  var paused = false, musicOn = true, audioCtx = null, wakeLock = null;
  var exitArmed = 0, lastBeep = null, segment = -1, pass = 1;

  function $(id) { return document.getElementById(id); }
  var video = $('video'), music = $('music');

  function url(workout, file) {
    return encodeURIComponent(workout.folder) + '/' + encodeURIComponent(file);
  }

  /* ---------- program ---------- */

  function sum(list) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i].seconds;
    return total;
  }

  function setsFor(workout, levelKey) {
    if (workout.sets && workout.sets[levelKey]) return workout.sets[levelKey];
    return data.levels[levelKey].sets;
  }

  function weightText(ex) {
    if (ex.hold === 'bodyweight') return 'Bodyweight';
    var table = (ex.weights && ex.weights[pick.who]) || data.defaultWeights[pick.who];
    return table[pick.level] + ' kg ' + (ex.hold || 'each hand');
  }

  function repsText(ex) {
    var reps = ex.reps && ex.reps[pick.level] ? ex.reps[pick.level] : data.levels[pick.level].reps;
    if (ex.halfReps) return Math.ceil(reps / 2) + ' reps';
    if (ex.perSide) return Math.ceil(reps / 2) + ' reps each side';
    return reps + ' reps';
  }

  function buildSteps() {
    var w = pick.workout, level = data.levels[pick.level], sets = w.playOnce ? 1 : setsFor(w, pick.level);
    var list = [], i, s, ex;
    // A ready-made video plays once, start to finish, with no sets or rests added.
    if (w.playOnce) {
      return w.exercises.map(function (e, n) { return { type: 'video', ex: e, num: n + 1, seconds: e.segments && e.repeat ? repeatedSeconds(e, e.seconds) : e.holdSeconds || e.seconds || 60 }; });
    }
    for (i = 0; i < data.warmup.length; i++) {
      list.push({ type: 'warmup', item: data.warmup[i], seconds: data.warmup[i].seconds, num: i + 1, of: data.warmup.length });
    }
    for (i = 0; i < w.exercises.length; i++) {
      ex = w.exercises[i];
      for (s = 1; s <= sets; s++) {
        // Before the first exercise there is no rest, only a short get-ready.
        if (i === 0 && s === 1) list.push({ type: 'ready', ex: ex, set: s, sets: sets, num: i + 1, seconds: GET_READY });
        else list.push({ type: 'rest', ex: ex, set: s, sets: sets, num: i + 1, seconds: level.restSeconds });
        list.push({ type: 'work', ex: ex, set: s, sets: sets, num: i + 1, seconds: level.workSeconds });
      }
    }
    for (i = 0; i < data.cooldown.length; i++) {
      list.push({ type: 'cooldown', item: data.cooldown[i], seconds: data.cooldown[i].seconds, num: i + 1, of: data.cooldown.length });
    }
    return list;
  }

  function listItem(text, iconName) {
    var li = document.createElement('li');
    var holder = document.createElement('span');
    holder.innerHTML = window.icon(iconName || 'dumbbell');
    li.appendChild(holder);
    li.appendChild(document.createTextNode(text));
    $('overview').appendChild(li);
  }

  function setIcon(name) { $('icon').innerHTML = name ? window.icon(name) : ''; }

  function holdText(seconds) {
    return seconds % 60 === 0 ? (seconds / 60) + (seconds === 60 ? ' minute' : ' minutes') : seconds + ' seconds';
  }

  function minutes(list) { return Math.round(sum(list) / 60); }

  /* ---------- menu ---------- */

  function button(label, sub, onClick, iconName) {
    var b = document.createElement('button');
    if (iconName) {
      var holder = document.createElement('span');
      holder.className = 'icoWrap';
      holder.innerHTML = window.icon(iconName);
      b.appendChild(holder);
    }
    b.appendChild(document.createTextNode(label));
    if (sub) {
      var s = document.createElement('span');
      s.appendChild(document.createTextNode(sub));
      b.appendChild(s);
    }
    b.onclick = onClick;
    $('choices').appendChild(b);
    return b;
  }

  function showMenu(name) {
    page = name;
    $('player').hidden = true;
    $('menu').hidden = false;
    $('choices').innerHTML = '';
    $('overview').innerHTML = '';
    $('overview').className = '';
    $('backBtn').hidden = name === 'workout' || name === 'done';
    var title = '', sub = '';

    if (name === 'workout') {
      title = 'Choose your workout';
      data.workouts.forEach(function (w) {
        var detail = w.playOnce ? (w.detail || 'Follow-along video') : w.exercises.length + ' exercises';
        button(w.title, detail, function () { pick.workout = w; showMenu(w.playOnce ? 'start' : 'who'); }, w.icon);
      });
    } else if (name === 'who') {
      title = pick.workout.title;
      sub = 'Who is training? This sets the suggested weights.';
      button('Men', '', function () { pick.who = 'men'; showMenu('level'); });
      button('Women', '', function () { pick.who = 'women'; showMenu('level'); });
    } else if (name === 'level') {
      title = 'Choose your level';
      sub = pick.workout.title;
      Object.keys(data.levels).forEach(function (key) {
        var l = data.levels[key];
        var detail = setsFor(pick.workout, key) + ' sets x ' + l.reps + ' reps, ' + l.restSeconds + ' s rest';
        button(l.label, detail, function () { pick.level = key; showMenu('start'); });
      });
    } else if (name === 'start' && pick.workout.playOnce) {
      title = pick.workout.title;
      sub = 'About ' + minutes(buildSteps()) + ' minutes. ' + (pick.workout.intro || 'Just follow the video.');
      pick.workout.exercises.forEach(function (ex) {
        var items = ex.segments ? ex.segments.filter(function (s) { return !s.rest && !s.intro; }) : [ex];
        items.forEach(function (s) {
          listItem(s.name + (s.holdSeconds ? ': hold ' + holdText(s.holdSeconds) : ''), s.icon || ex.icon || pick.workout.icon);
        });
      });
      // Long lists (such as 16 stretches) go in two columns so they fit on the TV.
      $('overview').className = $('overview').children.length > 8 ? 'two' : '';
      button('Start workout', '', startWorkout);
    } else if (name === 'start') {
      var list = buildSteps();
      title = pick.workout.title + ' - ' + data.levels[pick.level].label;
      sub = 'About ' + minutes(list) + ' minutes. ' +
        setsFor(pick.workout, pick.level) + ' sets of each:';
      pick.workout.exercises.forEach(function (ex) {
        listItem(ex.name + ': ' + repsText(ex) + ', ' + weightText(ex), ex.icon || pick.workout.icon);
      });
      button('Start workout', '', startWorkout);
    } else if (name === 'done') {
      title = 'Workout complete!';
      sub = 'Great job. Drink some water.';
      button('Back to menu', '', function () { showMenu('workout'); });
    }

    $('menuTitle').textContent = title;
    $('menuSub').textContent = sub;
    var first = $('choices').querySelector('button');
    if (first) first.focus();
  }

  function menuBack() {
    var previous = { who: 'workout', level: 'who', start: 'level', done: 'workout' }[page];
    if (page === 'start' && pick.workout.playOnce) previous = 'workout';
    if (previous) showMenu(previous);
  }

  /* ---------- sound ---------- */

  function beep(freq, length) {
    if (!audioCtx) return;
    var osc = audioCtx.createOscillator(), gain = audioCtx.createGain(), now = audioCtx.currentTime;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + length);
  }

  function playSafe(el) {
    var p = el.play();
    if (p && p['catch']) p['catch'](function () {});
  }

  function videoHasSound() {
    var step = steps[index];
    return !!(step && step.type === 'video' && step.ex.audio);
  }

  function syncMusic() {
    if (musicOn && !paused && !$('player').hidden && !videoHasSound()) playSafe(music);
    else music.pause();
    $('musicBtn').textContent = 'Music: ' + (musicOn ? 'On' : 'Off');
  }

  function keepAwake() {
    if (navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(function (lock) { wakeLock = lock; })['catch'](function () {});
    }
  }

  /* ---------- player ---------- */

  function startWorkout() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx && !audioCtx) audioCtx = new Ctx();
    if (audioCtx && audioCtx.resume) audioCtx.resume();
    steps = buildSteps();
    paused = false;
    $('menu').hidden = true;
    $('player').hidden = false;
    if (document.activeElement) document.activeElement.blur();
    music.volume = 0.35;
    music.currentTime = 0;
    keepAwake();
    go(0);
    syncMusic();
    clearInterval(timer);
    timer = setInterval(tick, 200);
  }

  function stopWorkout() {
    clearInterval(timer);
    video.pause();
    music.pause();
    if (wakeLock) { wakeLock.release()['catch'](function () {}); wakeLock = null; }
  }

  function setClip(file, sound) {
    var src = file ? url(pick.workout, file) : '';
    if (video.getAttribute('data-src') !== src) {
      video.setAttribute('data-src', src);
      if (src) {
        video.src = src;
      } else {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    }
    video.muted = !sound;
    if (src && !paused) playSafe(video);
  }

  function describe(step) {
    if (!step) return 'Finish';
    if (step.type === 'warmup' || step.type === 'cooldown') return step.item.name;
    return step.ex.name + ' (set ' + step.set + ' of ' + step.sets + ')';
  }

  /* ---------- follow-along video: on-screen names in step with the video ---------- */

  // With "repeat": 3, every named part plays 3 times before the next one (not the intro or rests).
  function playsOf(ex, part) { return part.rest || part.intro ? 1 : ex.repeat || 1; }

  function partLength(ex, i, duration) {
    var list = ex.segments;
    return (list[i + 1] ? list[i + 1].at : duration) - list[i].at;
  }

  function repeatedSeconds(ex, duration) {
    var i, total = 0;
    for (i = 0; i < ex.segments.length; i++) total += playsOf(ex, ex.segments[i]) * partLength(ex, i, duration);
    return total;
  }

  function clipLength() {
    return video.duration > 0 && isFinite(video.duration) ? video.duration : steps[index].ex.seconds;
  }

  // At the end of a part, jump back to its start until it has played enough times.
  function repeatPart() {
    var list = segmentsNow(), ex = steps[index].ex;
    if (!list || !ex.repeat || segment < 0 || pass >= playsOf(ex, list[segment])) return;
    var end = list[segment + 1] ? list[segment + 1].at : clipLength();
    if (!video.ended && video.currentTime < end - 0.25) return;
    pass++;
    video.currentTime = list[segment].at + 0.05;
    playSafe(video);
    $('reps').textContent = 'Repeat ' + pass + ' of ' + playsOf(ex, list[segment]);
    beep(990, 0.25);
  }

  function segmentsNow() {
    var step = steps[index];
    return step && step.type === 'video' ? step.ex.segments : null;
  }

  function segmentAt(list, time) {
    var i, found = 0;
    for (i = 0; i < list.length; i++) if (time >= list[i].at) found = i;
    return found;
  }

  function moveCount(list, upTo) {
    var i, n = 0;
    for (i = 0; i <= upTo; i++) if (!list[i].rest && !list[i].intro) n++;
    return n;
  }

  function showSegment() {
    var list = segmentsNow();
    if (!list) return;
    var time = video.currentTime, at = segmentAt(list, time);
    var now = list[at], after = list[at + 1], ex = steps[index].ex;
    var end = now.timerEnds || (after ? after.at : ex.repeat ? clipLength() : steps[index].seconds);
    if (at !== segment) pass = 1;
    var plays = playsOf(ex, now);
    var left = Math.max(0, Math.ceil(end - time + (plays - pass) * (end - now.at)));

    if (at !== segment) {
      segment = at;
      lastBeep = null;
      $('player').className = 'screen video guided' + (now.rest ? ' resting' : '') + (paused ? ' paused' : '');
      setIcon(now.rest ? 'rest' : now.icon || steps[index].ex.icon || pick.workout.icon);
      $('phase').textContent = now.rest ? 'REST' : now.intro ? 'GET READY' : 'GO!';
      $('name').textContent = now.rest ? 'Rest' : now.name;
      $('setLine').textContent = now.rest ? 'Coming up: ' + after.name : now.intro ? 'Follow along' :
        (steps[index].ex.unit || 'Round') + ' ' + moveCount(list, at) + ' of ' + moveCount(list, list.length - 1);
      $('reps').textContent = plays > 1 ? 'Repeat ' + pass + ' of ' + plays : '';
      $('weight').textContent = '';
      $('tip').textContent = now.rest ? 'Catch your breath.' : now.tip || '';
      $('next').textContent = now.rest ? '' : !after ? 'Last one!' :
        after.rest ? 'Next: rest, then ' + (list[at + 2] ? list[at + 2].name : 'finish') : 'Next: ' + after.name;
      beep(now.rest ? 660 : 1320, 0.5);
    } else if (!paused && left <= 3 && left >= 1 && left !== lastBeep) {
      lastBeep = left;
      beep(880, 0.15);
    }
    $('clock').textContent = clockText(left);
  }

  function seekSegment(i) {
    var list = segmentsNow();
    segment = -1;
    video.currentTime = list[i].at + 0.05;
    showSegment();
    if (!paused) playSafe(video);
  }

  function forward() {
    var list = segmentsNow();
    if (list) {
      var at = segmentAt(list, video.currentTime);
      if (at + 1 < list.length) { seekSegment(at + 1); return; }
    }
    go(index + 1);
  }

  function go(i) {
    if (i >= steps.length) { stopWorkout(); showMenu('done'); return; }
    index = Math.max(0, i);
    var step = steps[index];
    remaining = step.seconds;
    lastTick = Date.now();
    lastBeep = null;
    exitArmed = 0;

    var isTimed = step.type === 'warmup' || step.type === 'cooldown';
    var isBreak = step.type === 'rest' || step.type === 'ready';
    var isVideo = step.type === 'video';
    $('player').className = 'screen ' + (isBreak ? step.type : isVideo ? 'video guided' : 'work') + (paused ? ' paused' : '');
    video.loop = !isVideo;

    if (isVideo) {
      $('noVideo').textContent = '';
      setClip(step.ex.file, step.ex.audio);
      if (video.readyState) video.currentTime = 0;
      segment = -1;
      if (!step.ex.segments) {
        setIcon(step.ex.icon || pick.workout.icon);
        $('phase').textContent = step.ex.holdSeconds ? 'HOLD' : 'GO!';
        $('name').textContent = step.ex.name;
        $('setLine').textContent = (pick.workout.unit || 'Move') + ' ' + step.num + ' of ' + steps.length;
        $('reps').textContent = step.ex.holdSeconds ? 'Hold ' + holdText(step.ex.holdSeconds) : 'Once, slowly';
        $('weight').textContent = '';
        $('tip').textContent = step.ex.tip || '';
        $('next').textContent = steps[index + 1] ? 'Next: ' + steps[index + 1].ex.name : 'Last one!';
      }
    } else if (isTimed) {
      setClip(null);
      $('noVideo').textContent = step.item.name;
      setIcon('stretch');
      $('phase').textContent = step.type === 'warmup' ? 'WARM-UP' : 'COOL-DOWN';
      $('name').textContent = step.item.name;
      $('setLine').textContent = 'Move ' + step.num + ' of ' + step.of;
      $('reps').textContent = '';
      $('weight').textContent = '';
      $('tip').textContent = step.item.tip;
      $('next').textContent = 'Next: ' + describe(steps[index + 1]);
    } else {
      $('noVideo').textContent = '';
      setClip(step.ex.file);
      // No video while resting (the CSS hides it too).
      if (step.type === 'rest') video.pause();
      setIcon(step.type === 'rest' ? 'rest' : step.ex.icon || pick.workout.icon);
      $('phase').textContent = step.type === 'work' ? 'GO!' : step.type === 'rest' ? 'REST' : 'GET READY';
      $('name').textContent = step.ex.name;
      $('setLine').textContent = (isBreak ? 'Coming up: ' : '') + 'Set ' + step.set + ' of ' + step.sets +
        '  |  Exercise ' + step.num + ' of ' + pick.workout.exercises.length;
      $('reps').textContent = repsText(step.ex);
      $('weight').textContent = weightText(step.ex);
      $('tip').textContent = step.ex.tip || '';
      $('next').textContent = step.type === 'work' ? 'Finished your reps early? Press Next.' : 'Pick up your weight and get into position.';
    }
    if (!(isVideo && step.ex.segments)) beep(step.type === 'work' || isVideo ? 1320 : 660, 0.5);
    draw();
    syncMusic();
  }

  function clockText(seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  function draw() {
    if (segmentsNow()) showSegment();
    else $('clock').textContent = clockText(remaining);
    var total = sum(steps), done = 0, i;
    for (i = 0; i < index; i++) done += steps[i].seconds;
    done += steps[index].seconds - remaining;
    $('barFill').style.width = (100 * done / total) + '%';
    $('left').textContent = Math.ceil((total - done) / 60) + ' min left';
  }

  function tick() {
    var now = Date.now(), passed = (now - lastTick) / 1000;
    lastTick = now;
    if (paused) return;
    var step = steps[index];
    if (step.type === 'video') {
      if (step.ex.holdSeconds) {
        // A timed hold: the clip repeats until the time is up.
        remaining -= passed;
        if (video.ended) { video.currentTime = step.ex.loopFrom || 0; playSafe(video); }
        countdownBeep();
        if (remaining <= 0) go(index + 1);
        else draw();
        return;
      }
      // Follow the video itself, so slow loading never cuts off the end.
      if (step.ex.segments && step.ex.repeat) {
        repeatPart();
        var length = clipLength(), at = segmentAt(step.ex.segments, video.currentTime), done = 0, i;
        for (i = 0; i < at; i++) done += playsOf(step.ex, step.ex.segments[i]) * partLength(step.ex, i, length);
        done += (at === segment ? pass - 1 : 0) * partLength(step.ex, at, length) + video.currentTime - step.ex.segments[at].at;
        step.seconds = repeatedSeconds(step.ex, length);
        remaining = step.seconds - done;
      } else {
        if (video.duration > 0 && isFinite(video.duration)) step.seconds = video.duration;
        remaining = step.seconds - video.currentTime;
      }
      if (!step.ex.segments) countdownBeep();
      if (video.ended) go(index + 1);
      else draw();
      return;
    }
    remaining -= passed;
    countdownBeep();
    if (remaining <= 0) go(index + 1);
    else draw();
  }

  function countdownBeep() {
    var whole = Math.ceil(remaining);
    if (whole <= 3 && whole >= 1 && whole !== lastBeep) {
      lastBeep = whole;
      beep(880, 0.15);
    }
  }

  function resumeVideo() {
    if (steps[index].type !== 'rest' && video.getAttribute('data-src')) playSafe(video);
  }

  function togglePause() {
    paused = !paused;
    lastTick = Date.now();
    if (paused) video.pause();
    else resumeVideo();
    $('player').classList.toggle('paused', paused);
    $('pauseBtn').textContent = paused ? 'Resume (OK)' : 'Pause (OK)';
    syncMusic();
  }

  function previous() {
    var list = segmentsNow();
    if (list) {
      var at = segmentAt(list, video.currentTime);
      seekSegment(video.currentTime - list[at].at > 3 || pass > 1 ? at : Math.max(0, at - 1));
      return;
    }
    // Restart the current step; if it has only just begun, go back one.
    go(steps[index].seconds - remaining > 3 ? index : index - 1);
  }

  function exit() {
    if (Date.now() - exitArmed < 4000) {
      $('exitBtn').textContent = 'Exit';
      stopWorkout();
      showMenu('start');
      return;
    }
    exitArmed = Date.now();
    $('next').textContent = 'Press Exit / Back again to quit the workout.';
    $('exitBtn').textContent = 'Press again to quit';
    setTimeout(function () { $('exitBtn').textContent = 'Exit'; }, 4000);
  }

  function toggleMusic() { musicOn = !musicOn; syncMusic(); }

  function control(id, fn) {
    $(id).onclick = function () { this.blur(); fn(); };
  }
  control('prevBtn', previous);
  control('pauseBtn', function () { togglePause(); });
  control('nextBtn', forward);
  control('musicBtn', toggleMusic);
  control('exitBtn', exit);
  $('backBtn').onclick = menuBack;
  video.onclick = function () { togglePause(); };

  /* ---------- keyboard and TV remote ---------- */

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    var back = k === 27 || k === 8 || k === 461 || k === 10009;
    var ok = k === 13 || k === 32;
    if (!$('player').hidden) {
      if (ok || k === 415 || k === 19 || k === 10252) togglePause();
      else if (k === 39 || k === 417) forward();
      else if (k === 37 || k === 412) previous();
      else if (k === 38 || k === 40) toggleMusic();
      else if (back) exit();
      else return;
      e.preventDefault();
      return;
    }
    if (back) { menuBack(); e.preventDefault(); return; }
    if (k >= 37 && k <= 40) {
      var all = Array.prototype.slice.call(document.querySelectorAll('#menu button'))
        .filter(function (b) { return !b.hidden; });
      if (!all.length) return;
      var at = all.indexOf(document.activeElement);
      var step = (k === 39 || k === 40) ? 1 : -1;
      all[at < 0 ? 0 : (at + step + all.length) % all.length].focus();
      e.preventDefault();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !$('player').hidden) {
      keepAwake();
      if (!paused) resumeVideo();
    }
  });

  /* ---------- load ---------- */

  function fail() {
    $('menuTitle').textContent = 'Could not load the workouts';
    $('menuSub').textContent = 'Check your internet connection and reload the page.';
  }

  var request = new XMLHttpRequest();
  request.open('GET', 'workouts.json?t=' + Date.now());
  request.onload = function () {
    try { data = JSON.parse(request.responseText); } catch (err) { fail(); return; }
    showMenu('workout');
  };
  request.onerror = fail;
  request.send();
})();
