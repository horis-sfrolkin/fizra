import { FigureView } from './figure';
import { loadPlan, singleExercisePlan, type Plan } from './plan';
import { samplePose, type Exercise } from './skeleton';
import { beep, say, setSoundEnabled, stopSpeech, unlockSound } from './voice';

interface Step {
  kind: 'rest' | 'work';
  exercise: Exercise;
  seconds: number;
  /** Номер упражнения в программе. */
  item: number;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Показывает причину, по которой приложение не может запуститься. */
function fail(title: string, error: unknown, hint?: string): never {
  $('title').textContent = title;
  $('next').textContent = hint ?? (error instanceof Error ? error.message : String(error));
  throw error;
}

// Адрес ?plan=<имя> запускает зарядку plans/<имя>.yaml.
// Адрес ?exercise=<имя> показывает одно упражнение src/exercises/<имя>.ts по кругу, без таймера;
// &speed=0.5 замедляет его вдвое.
const params = new URLSearchParams(location.search);
const previewId = params.get('exercise');
const previewSpeed = Number(params.get('speed')) || 1;

let program: Plan;
try {
  program = previewId ? singleExercisePlan(previewId) : loadPlan(params.get('plan') ?? 'morning');
} catch (e) {
  fail(previewId ? 'Ошибка в адресе' : 'Ошибка в плане зарядки', e);
}
// В режиме просмотра зарядка не запускается: человечек бесконечно повторяет упражнение.
document.body.classList.toggle('preview', previewId !== null);
const steps: Step[] = [];
program.items.forEach((it, item) => {
  steps.push({ kind: 'rest', exercise: it.exercise, seconds: it.rest, item });
  steps.push({ kind: 'work', exercise: it.exercise, seconds: it.seconds, item });
});
const totalSeconds = steps.reduce((s, st) => s + st.seconds, 0);

let view: FigureView;
try {
  view = new FigureView($<HTMLCanvasElement>('scene'));
} catch (e) {
  fail('Нужен WebGL', e, 'Включите аппаратное ускорение в настройках браузера и обновите страницу.');
}
const phaseEl = $('phase');
const titleEl = $('title');
const nextEl = $('next');
const timerEl = $('timer');
const barEl = $('bar');
const playBtn = $<HTMLButtonElement>('play');
const soundBtn = $<HTMLButtonElement>('sound');
const listEl = $('program');

listEl.innerHTML = program.items
  .map((it) => `<li>${it.exercise.name}<span>${it.seconds} с</span></li>`)
  .join('');

let index = 0;
let remaining = steps[0].seconds;
let running = false;
let started = false;
let finished = false;
let animTime = 0;
let soundOn = true;
let wakeLock: WakeLockSentinel | undefined;

function enter(i: number): void {
  index = i;
  const step = steps[i];
  remaining = step.seconds;
  animTime = 0;
  if (step.kind === 'work') {
    beep(true);
    say('Начали', 450);
  } else {
    // Перед самой первой фразой — пауза, чтобы звуковое устройство успело включиться.
    if (i === 0) say(`Приготовьтесь. ${step.exercise.name}`, 600);
    else say(`Отдых. Далее: ${step.exercise.name}`);
  }
}

function finish(): void {
  finished = true;
  running = false;
  beep(true);
  say('Зарядка окончена', 450);
  void wakeLock?.release();
  wakeLock = undefined;
}

function go(i: number): void {
  if (!started) return;
  finished = false;
  if (i >= steps.length) finish();
  else enter(Math.max(0, i));
}

async function keepScreenOn(): Promise<void> {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    // Нет поддержки или вкладка неактивна — экран просто может погаснуть.
  }
}

playBtn.addEventListener('click', () => {
  unlockSound();
  if (finished || !started) {
    started = true;
    finished = false;
    running = true;
    enter(0);
    void keepScreenOn();
  } else {
    running = !running;
    if (running) void keepScreenOn();
    else stopSpeech();
  }
});
$('skip').addEventListener('click', () => go(index + 1));
$('prev').addEventListener('click', () => go(index - 1));
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  setSoundEnabled(soundOn);
  soundBtn.classList.toggle('off', !soundOn);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && running) void keepScreenOn();
});

function tick(dt: number): void {
  if (!running) return;
  animTime += dt;
  const before = Math.ceil(remaining);
  remaining -= dt;
  const after = Math.ceil(remaining);
  if (after < before) {
    const step = steps[index];
    if (step.kind === 'work' && after === 10 && step.seconds >= 20) say('Осталось 10 секунд');
    if (after >= 1 && after <= 3) beep();
  }
  if (remaining <= 0) go(index + 1);
}

// Страница перерисовывается каждый кадр, поэтому DOM трогаем только при реальном изменении.
function setText(el: Element, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

function setClass(el: Element, name: string): void {
  if (el.className !== name) el.className = name;
}

function draw(): void {
  const step = steps[index];
  const secs = finished ? 0 : Math.max(0, Math.ceil(remaining));
  setText(timerEl, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
  timerEl.classList.toggle('ending', started && !finished && secs <= 3);

  let phase = program.name;
  if (finished) phase = 'Готово';
  else if (started) phase = step.kind === 'work' ? 'Выполняем' : index === 0 ? 'Приготовьтесь' : 'Отдых';
  setText(phaseEl, phase);
  setClass(phaseEl, `phase ${started && !finished ? step.kind : ''}`);
  setText(titleEl, finished ? 'Зарядка окончена' : step.exercise.name);
  const upcoming = steps[index + 2];
  setText(nextEl, !finished && upcoming ? `Далее: ${upcoming.exercise.name}` : '');

  let done = finished ? totalSeconds : step.seconds - remaining;
  if (!finished) for (let i = 0; i < index; i++) done += steps[i].seconds;
  barEl.style.width = `${started ? (done / totalSeconds) * 100 : 0}%`;

  setText(playBtn, finished ? 'Заново' : !started ? 'Старт' : running ? 'Пауза' : 'Продолжить');
  [...listEl.children].forEach((li, i) => {
    setClass(li, finished || i < step.item ? 'done' : started && i === step.item ? 'current' : '');
  });

  // До старта и во время отдыха человечек показывает предстоящее упражнение.
  const ex = step.exercise;
  view.render(samplePose(ex, (animTime / ex.period) % 1), ex.props);
}

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!started) animTime += dt * previewSpeed;
  tick(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
