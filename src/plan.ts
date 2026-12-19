import { parse } from 'yaml';
import type { ExerciseDef } from './exercise';
import type { Exercise } from './skeleton';

// Упражнения — модули src/exercises/<id>.ts, планы зарядки — файлы plans/<имя>.yaml.
const exerciseModules = import.meta.glob<ExerciseDef>('./exercises/*.ts', {
  eager: true,
  import: 'default',
});
const planFiles = import.meta.glob<string>('../plans/*.yaml', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const baseName = (path: string) => path.replace(/^.*\//, '').replace(/\.[^.]+$/, '');

const exercises = new Map<string, ExerciseDef>();
for (const [path, def] of Object.entries(exerciseModules)) exercises.set(baseName(path), def);

const plans = new Map<string, string>();
for (const [path, text] of Object.entries(planFiles)) plans.set(baseName(path), text);

export interface PlanItem {
  exercise: Exercise;
  /** Сколько секунд выполнять. */
  seconds: number;
  /** Пауза перед упражнением, секунды; 0 — без паузы. */
  rest: number;
}

export interface Plan {
  name: string;
  items: PlanItem[];
}

const seconds = (value: unknown, what: string): number => {
  if (typeof value !== 'number' || !(value > 0)) {
    throw new Error(`${what}: нужно положительное число секунд, а указано "${value}"`);
  }
  return value;
};

/** План из одного упражнения src/exercises/<id>.ts — для просмотра упражнения отдельно от зарядки. */
export function singleExercisePlan(id: string): Plan {
  const def = exercises.get(id);
  if (!def) {
    throw new Error(`Нет упражнения "${id}". Есть: ${[...exercises.keys()].join(', ')}`);
  }
  return { name: 'Просмотр упражнения', items: [{ exercise: { ...def, id }, seconds: 1, rest: 1 }] };
}

/** Пауза: число секунд, ноль означает "без паузы". */
const pause = (value: unknown, what: string): number => {
  if (typeof value !== 'number' || !(value >= 0)) {
    throw new Error(`${what}: нужно число секунд не меньше нуля, а указано "${value}"`);
  }
  return value;
};

/** Читает и проверяет план зарядки plans/<id>.yaml. */
export function loadPlan(id: string): Plan {
  const text = plans.get(id);
  if (text === undefined) {
    throw new Error(`Нет плана "${id}". Есть планы: ${[...plans.keys()].join(', ')}`);
  }
  const raw = parse(text) ?? {};
  if (!Array.isArray(raw.exercises) || raw.exercises.length === 0) {
    throw new Error(`План "${id}": нужен непустой список exercises`);
  }
  const rest = raw.rest === undefined ? 10 : pause(raw.rest, `План "${id}", rest`);
  // Перед первым упражнением паузы нет, если план не задаёт подготовку явно.
  const prepare = raw.prepare === undefined ? 0 : pause(raw.prepare, `План "${id}", prepare`);

  const items = raw.exercises.map((it: Record<string, unknown>, i: number): PlanItem => {
    const where = `План "${id}", упражнение ${i + 1}`;
    const key = String(it?.exercise);
    const def = exercises.get(key);
    if (!def) {
      throw new Error(`${where}: нет упражнения "${key}". Есть: ${[...exercises.keys()].join(', ')}`);
    }
    return {
      exercise: {
        ...def,
        id: key,
        name: typeof it.name === 'string' ? it.name : def.name,
        period: it.period === undefined ? def.period : seconds(it.period, `${where}, period`),
      },
      seconds: seconds(it.seconds, `${where}, seconds`),
      // Своя пауза упражнения действует только перед ним; без неё — общая (перед первым — подготовка).
      rest: it.rest === undefined ? (i === 0 ? prepare : rest) : pause(it.rest, `${where}, rest`),
    };
  });
  return { name: typeof raw.name === 'string' ? raw.name : id, items };
}
