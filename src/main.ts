import { FigureView } from './figure';
import { loadPlan, singleExercisePlan, type Plan } from './plan';
import { buildPose, samplePose, type Exercise } from './skeleton';
import { beep, muteSound, say, stopSpeech, unlockSound } from './voice';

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
  $('error').textContent = hint ?? (error instanceof Error ? error.message : String(error));
  throw error;
}

// Адрес ?plan=<имя> запускает зарядку plans/<имя>.yaml.
// Адрес ?exercise=<имя> показывает одно упражнение src/exercises/<имя>.ts по кругу, без таймера;
// &speed=0.5 замедляет его вдвое. Параметр mute отключает голос и сигналы.
const params = new URLSearchParams(location.search);
const previewId = params.get('exercise');
const previewSpeed = Number(params.get('speed')) || 1;
if (params.has('mute') && params.get('mute') !== '0') muteSound();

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
  // Нулевая пауза шага не создаёт: упражнение начинается сразу после предыдущего.
  if (it.rest > 0) steps.push({ kind: 'rest', exercise: it.exercise, seconds: it.rest, item });
  steps.push({ kind: 'work', exercise: it.exercise, seconds: it.seconds, item });
});
const totalSeconds = steps.reduce((s, st) => s + st.seconds, 0);

let view: FigureView;
try {
  view = new FigureView($<HTMLCanvasElement>('scene'));
} catch (e) {
  fail('Нужен WebGL', e, 'Включите аппаратное ускорение в настройках браузера и обновите страницу.');
}
const titleEl = $('title');
const timerEl = $('timer');
const barEl = $('bar');
const playBtn = $<HTMLButtonElement>('play');
const totalEl = $('total');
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
/** Номер упражнения, название которого голос уже объявил. */
let announcedItem = -1;
/** Первая фраза после запуска звучит с задержкой, чтобы звуковое устройство успело включиться. */
let firstPhrase = true;
let wakeLock: WakeLockSentinel | undefined;

function enter(i: number): void {
  index = i;
  const step = steps[i];
  remaining = step.seconds;
  animTime = 0;
  const wakeUp = firstPhrase ? 600 : 0;
  firstPhrase = false;
  if (step.kind === 'work') {
    beep(true);
    // После паузы звучит "Начали"; если название ещё не объявлялось (паузы не было или упражнение
    // выбрано в списке), вместо этого называется само упражнение.
    say(announcedItem === step.item ? 'Начали' : step.exercise.name, Math.max(wakeUp, 450));
  } else {
    say(i === 0 ? `Приготовьтесь. ${step.exercise.name}` : `Далее: ${step.exercise.name}`, wakeUp);
  }
  announcedItem = step.item;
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
    announcedItem = -1;
    enter(0);
    void keepScreenOn();
  } else {
    running = !running;
    if (running) void keepScreenOn();
    else stopSpeech();
  }
});
// Пробел ставит зарядку на паузу и возобновляет её, где бы ни был фокус.
// Обычное действие пробела (нажатие кнопки в фокусе, прокрутка) отменяется, чтобы не сработать дважды.
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || previewId !== null) return;
  e.preventDefault();
  if (!e.repeat) playBtn.click();
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') e.preventDefault();
});
// Нажатие на упражнение в списке сразу начинает его — в том числе уже пройденное и до старта зарядки.
listEl.addEventListener('click', (e) => {
  const li = (e.target as HTMLElement).closest('li');
  if (!li) return;
  const item = [...listEl.children].indexOf(li);
  unlockSound();
  started = true;
  finished = false;
  running = true;
  announcedItem = -1;
  enter(steps.findIndex((st) => st.kind === 'work' && st.item === item));
  void keepScreenOn();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && running) void keepScreenOn();
});

/** За сколько секунд до конца упражнения голос называет оставшееся время. */
const COUNTDOWN_MARKS = [60, 45, 30, 15, 5, 4, 3, 2, 1];

function tick(dt: number): void {
  if (!running) return;
  animTime += dt;
  const before = Math.ceil(remaining);
  remaining -= dt;
  const after = Math.ceil(remaining);
  if (after < before) {
    const step = steps[index];
    // Во время упражнения называется только число секунд, оставшихся до конца.
    // Отсчёт голосом идёт только во время упражнения; отдых проходит без сигналов.
    if (step.kind === 'work' && COUNTDOWN_MARKS.includes(after)) say(String(after));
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
  // Секунды показываются только во время упражнения: в отдыхе и до старта таймера на экране нет.
  timerEl.hidden = !started || finished || step.kind !== 'work';

  setText(titleEl, finished ? 'Зарядка окончена' : step.exercise.name);

  let done = finished ? totalSeconds : step.seconds - remaining;
  if (!finished) for (let i = 0; i < index; i++) done += steps[i].seconds;
  barEl.style.width = `${started ? (done / totalSeconds) * 100 : 0}%`;
  // Сколько осталось до конца всей зарядки, вместе с паузами.
  const left = Math.max(0, Math.ceil(totalSeconds - (started ? done : 0)));
  setText(totalEl, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);

  setText(playBtn, finished ? 'Заново' : !started ? 'Старт' : running ? 'Пауза' : 'Продолжить');
  [...listEl.children].forEach((li, i) => {
    setClass(li, finished || i < step.item ? 'done' : started && i === step.item ? 'current' : '');
  });

  const ex = step.exercise;
  // Цветной человечек — только пока упражнение выполняется. До старта, на паузе, в отдыхе и после
  // окончания он серый и просто стоит ровно, без движений и без предметов упражнения.
  // В режиме просмотра одного упражнения он цветной всегда.
  const resting = previewId === null && (!running || step.kind === 'rest');
  if (resting) view.render(STANDING, undefined, true);
  else view.render(samplePose(ex, (animTime / ex.period) % 1), ex.props, false);
}

/** Человечек стоит ровно, руки опущены: так он выглядит, пока упражнение не выполняется. */
const STANDING = samplePose(
  { id: 'standing', name: '', period: 1, anchor: 'feet', keyframes: [{ t: 0, pose: buildPose({}) }] },
  0,
);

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
