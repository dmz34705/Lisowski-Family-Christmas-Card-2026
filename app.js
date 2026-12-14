const $ = selector => document.querySelector(selector);
const notes = window.CARD_CONTENT;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const opened = new Set();
const dialog = $('dialog');
let audio, clip, sound = false, chosenSound = false;

function setSound(value) {
  sound = value;
  $('#sound').setAttribute('aria-pressed', String(value));
  $('#sound span').textContent = value ? 'Sound on' : 'Sound off';
  if (!value) {
    clip?.pause();
    audio?.suspend();
  } else audio?.resume();
}
function bells(pitches) {
  if (!sound || !window.AudioContext) return;
  audio ||= new AudioContext();
  audio.resume();
  pitches.forEach((pitch, i) => {
    const time = audio.currentTime + i * .19;
    const voice = audio.createOscillator(), gain = audio.createGain();
    voice.frequency.value = pitch;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(.055, time + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, time + 1.65);
    voice.connect(gain).connect(audio.destination);
    voice.start(time);
    voice.stop(time + 1.7);
  });
}
$('#sound').onclick = () => {
  chosenSound = true;
  setSound(!sound);
  bells([660, 880]);
};

function page(id) {
  stopPrompts();

  for (const section of document.querySelectorAll('.page')) section.hidden = section.id !== id;
  document.body.dataset.page = id;
  window.scrollTo(0, 0);
  $('#' + id + ' h2')?.focus({preventScroll:true});
}
$('#begin').onclick = () => {
  if (!chosenSound) setSound(true);
  bells([523, 659, 784, 1046]);
  page('inside');
  progress();
};
const icons = [
  '<path d="M5 33q6-6 12 0t12 0t12 0t12 0M5 42q6-6 12 0t12 0t12 0t12 0M17 22a12 12 0 0 1 24 0M29 2v4M10 10l4 4m30 0 4-4"/>',
  '<path d="M29 48 9 28C-5 10 18-1 29 15 40-1 63 10 49 28Z M12 23l9 9 16-16M20 19l6 6M29 34l15-15M36 34l10-10"/>',
  '<text x="29" y="39" text-anchor="middle" fill="currentColor" stroke="none" font-size="42" font-family="SerifCard, Georgia">40</text>'
];
function photo([file, alt]) {
  const image = new Image();
  image.src = 'assets/' + file + '.jpg';
  image.alt = alt;
  image.className = file;
  return image;
}
notes.forEach((note, i) => {
  const cat = i >= 3;
  const button = document.createElement('button');
  button.className = 'keepsake ' + note.id;
  const decoration = cat
    ? '<span class="box"><i></i></span><span class="hint">meow!</span>'
    : '<span class="ball"><svg viewBox="0 0 58 54">' + icons[i] + '</svg></span>';
  button.setAttribute('aria-label', 'Open ' + note.name + (cat ? '’s gift' : '’s ornament'));
  button.innerHTML = '<span aria-hidden="true" class="art">' + decoration + '</span><span>' + note.name + '</span>';
  button.onclick = () => {
    stopPrompts();

    clip?.pause();
    if (cat && sound) {
      clip = new Audio('assets/' + note.id + '-meow.m4a');
      clip.volume = .65;
      clip.play().catch(() => bells([784, 988]));
    } else if (!cat) bells([523, 659, 784].slice(0, i+1));
    dialog.className = note.id;
    $('#photos').replaceChildren(...note.photos.map(photo));
    $('#note-title').textContent = note.title;
    $('#message').textContent = note.message;
    $('#signature').textContent = note.signature ?? note.name;
    $('#back').textContent = !cat && !opened.has(i) ? 'Light the tree  ✧' : 'Back to the tree';
    opened.add(i);
    button.classList.add('opened');
    button.setAttribute('aria-label', 'Reopen ' + note.name + '’s greeting');
    dialog.showModal();
    dialog.scrollTop = 0;
    promptAfterPause();
  };
  $(cat ? '#gifts' : '#ornaments').append(button);
});
$('#family-print').append(photo(['family','The Lisowski family together in the driveway with their cars']));
// Keep the eight closing prints independent of extra greeting photos.
const portraits = notes.flatMap(note => note.id === 'anniversary' ? note.photos : note.photos.slice(0, 1));
for (const [side, order] of [['left',[0,1,2,3]], ['right',[4,5,6,7]]]) {
  for (const i of order) $('#' + side + '-prints').append(photo(portraits[i]));
}
// Positions in the painting's 900 x 506 coordinate system.
const strands = [
  [[267,363,634,394,26],[301,326,599,341,25]],
  [[328,276,573,293,24],[351,228,553,248,23]],
  [[370,180,528,196,18],[397,138,500,149,13],[418,98,482,102,11]]
];
const groups = strands.map(rows => {
  const group = document.createElementNS('http://www.w3.org/2000/svg','g');
  let bulbs = '';
  for (const [left,y,right,end,sag] of rows) {
    const steps = Math.round((right-left)/16);
    bulbs += '<path fill="none" stroke="#b18c4c" stroke-width=".85" d="M'+left+' '+y+' Q'+((left+right)/2)+' '+((y+end)/2+2*sag)+' '+right+' '+end+'"/>';
    for(let i=0; i<=steps; i++) {
      const t = i/steps, x = left+(right-left)*t;
      const h = y+(end-y)*t+4*sag*t*(1-t);
      bulbs += '<g class="bulb" style="--delay:'+Math.round(500*t)+'ms" transform="translate('+x+' '+h+')"><circle r="16" fill="url(#halo)"/><circle r="2.1" fill="#fffada"/></g>';
    }
  }
  group.innerHTML = bulbs;
  $('#lights').append(group);
  return group;
});
function progress() {
  const count = [0,1,2].filter(i => opened.has(i)).length;
  groups.forEach((group,i) => {
    if (count > i && !group.classList.contains('lit')) bells(i === 2 ? [784,988,1046,1318] : [659,784]);
    group.classList.toggle('lit',count > i);
  });
  const gifts = opened.size - count;
  const done = opened.size === notes.length;
  $('#progress').textContent = count + ' of 3 strands lit · ' + gifts + ' of 3 gifts opened';
  $('#finish').disabled = !done;
  $('#inside h2').textContent = count < 3 ? 'Light the tree' : done ? 'Make a wish' : 'Open the gifts';
  $('#guide').textContent = count < 3 ? 'Tap an ornament to read a wish and light the tree.' :
    done ? 'Our family card will open in a moment.' : 'Tap each wrapped present beneath the tree.';
  $('.gift-guide').textContent = done ? 'Tap the star to see it now.' :
    gifts === 3 ? 'With love from Miller, Bean & Rosie' : 'There’s a little meow in every gift.';
  promptAfterPause();
}
function finale() {
  page('final');
  bells([523,659,784,988,1046]);
}
$('#finish').onclick = finale;
$('#close').onclick = $('#back').onclick = () => dialog.close();
dialog.onclose = progress;
dialog.onclick = event => {
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
};
document.onvisibilitychange = () => {
  if (document.hidden) clip?.pause();
  promptAfterPause();
};
$('#replay').onclick = () => {
  opened.clear();
  document.querySelectorAll('.opened').forEach(button => {
    button.classList.remove('opened');
    button.setAttribute('aria-label',button.getAttribute('aria-label').replace('Reopen','Open'));
  });
  progress();
  page('cover');
  $('#begin').focus();
  promptAfterPause();
};
// One cue at a time. Reading a greeting never starts the finale timer.
let reminder, reveal;
const pointer = document.createElement('span');
pointer.className = 'tap-cue';
pointer.setAttribute('aria-hidden', 'true');
pointer.innerHTML = '<svg viewBox="0 0 48 52"><circle cx="17" cy="12" r="10" fill="none" stroke="#ffdc91" stroke-width="3"/><path fill="#fff3d5" stroke="#283d3a" stroke-width="2" stroke-linejoin="round" d="M14 30V12a3 3 0 0 1 6 0v12-4a3 3 0 0 1 6 0v5-3a3 3 0 0 1 6 0v5-2a3 3 0 0 1 6 0v10l-5 13H18L6 31q-2-6 4-5Z"/></svg>';
function stopPrompts() {
  clearTimeout(reminder);
  clearTimeout(reveal);
  pointer.parentElement?.classList.remove('suggested');
  pointer.remove();
}
function promptAfterPause() {
  stopPrompts();
  if (document.hidden || !$('#final').hidden) return;
  const reading = dialog.open;
  const cover = !$('#cover').hidden;
  if (!reading && !cover && opened.size === notes.length) {
    reveal = setTimeout(finale, 4000);
    return;
  }
  reminder = setTimeout(() => {
    let target;
    if (reading) {
      const back = $('#back');
      target = back.getBoundingClientRect().bottom <= dialog.getBoundingClientRect().bottom ? back : $('#close');
    } else if (cover) target = $('#begin');
    else {
      target = $('.keepsake:not(.opened)');
      if (!target) return;
      const titles = ['red ornament','green ornament','gold ornament','red present','green present','pink present'];
      const idx = notes.findIndex(note => target.classList.contains(note.id));
      $('#guide').textContent = 'Tap the ' + titles[idx] + ' for a note from ' + notes[idx].name + '.';
    }
    target.classList.add('suggested');
    target.append(pointer);
  }, reading ? 15000 : 6500);
}
promptAfterPause();

// A single transparent layer keeps the snowfall independent of the artwork.
const canvas = $('#snow'), ctx = canvas.getContext('2d');
const flakes = Array.from({length:120}, () => ({
  x:Math.random(), y:Math.random(), depth:.3 + Math.random(), phase:Math.random()*6
}));
let frame;
function snowfall(time) {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for (const f of flakes) {
    const x = f.x * canvas.width + 13 * Math.sin(time / 3100 + f.phase);
    const y = (f.y * canvas.height + time * .025 * f.depth) % canvas.height;
    ctx.fillStyle = 'rgba(255,252,230,' + (.46 * f.depth) + ')';
    ctx.beginPath();
    ctx.arc(x,y,1.55*f.depth,0,Math.PI*2);
    ctx.fill();
  }
  if (!reduced.matches) frame = requestAnimationFrame(snowfall);
}
function resize() {
  cancelAnimationFrame(frame);
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  snowfall(performance.now());
}
window.addEventListener('resize',resize);
reduced.addEventListener('change',resize);
resize();
