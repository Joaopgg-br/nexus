import { gradeAssessment } from '../services/assessment';
import { MINIGAME_XP, PRATICAS } from '../services/praticas';
import { CourseModule, courseModules, demoPixCode } from './course-catalog';

export type PaymentStatus = 'idle' | 'pending' | 'approved' | 'cancelled';
export interface Attempt { date: string; answers: number[] }
export interface Progress {
  payment: PaymentStatus;
  lessons: Record<string, string>;
  exercises: Record<string, string>;
  attempts: Record<string, Attempt[]>;
}
export interface Award { label: string; xp: number; date: string }

const initialProgress = (): Progress => ({ payment: 'idle', lessons: {}, exercises: {}, attempts: {} });

export class CourseProgressStore {
  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>, private readonly userId: string) {}

  private get key(): string { return `nexus:curso-completo:v1:${this.userId}`; }

  load(): Progress {
    const persisted = this.storage.getItem(this.key);
    if (!persisted) { return initialProgress(); }
    try {
      const data = JSON.parse(persisted) as Partial<Progress> | null;
      return {
        payment: data?.payment ?? 'idle',
        lessons: data?.lessons ?? {},
        exercises: data?.exercises ?? {},
        attempts: data?.attempts ?? {}
      };
    } catch {
      return initialProgress();
    }
  }

  changePayment(status: 'pending' | 'cancelled'): Progress {
    const progress = this.load();
    const allowed = status === 'pending'
      ? progress.payment === 'idle' || progress.payment === 'cancelled'
      : progress.payment === 'pending';
    if (!allowed) { return progress; }
    progress.payment = status;
    return this.save(progress);
  }

  confirmPix(code: string): Progress | null {
    const progress = this.load();
    if (progress.payment !== 'pending' || code.trim() !== demoPixCode) { return null; }
    progress.payment = 'approved';
    return this.save(progress);
  }

  completeLesson(module: CourseModule, date = new Date().toISOString()): Progress {
    const progress = this.load();
    if (progress.payment !== 'approved' || progress.lessons[module.id]) { return progress; }
    progress.lessons[module.id] = date;
    return this.save(progress);
  }

  completeExercise(module: CourseModule, id: string, date = new Date().toISOString()): Progress {
    const progress = this.load();
    const index = courseModules.findIndex(item => item.id === module.id);
    if (progress.payment !== 'approved' || progress.exercises[id] || !progress.lessons[module.id] ||
      !PRATICAS[index]?.some(game => game.id === id)) { return progress; }
    progress.exercises[id] = date;
    return this.save(progress);
  }

  recordAttempt(module: CourseModule, answers: number[], date = new Date().toISOString()): { progress: Progress; attempt: Attempt } | null {
    const progress = this.load();
    if (progress.payment !== 'approved' || !progress.lessons[module.id] || !gradeAssessment(module.questions, answers)) {
      return null;
    }
    const attempt = { date, answers: [...answers] };
    (progress.attempts[module.id] ??= []).push(attempt);
    return { progress: this.save(progress), attempt };
  }

  private save(progress: Progress): Progress {
    this.storage.setItem(this.key, JSON.stringify(progress));
    return progress;
  }
}

export function moduleCompletedAt(progress: Progress, module: CourseModule): string | undefined {
  const lesson = progress.lessons[module.id];
  const pass = progress.attempts[module.id]?.find(attempt => gradeAssessment(module.questions, attempt.answers)?.passed)?.date;
  return lesson && pass ? (lesson > pass ? lesson : pass) : undefined;
}

export function courseCompletedAt(progress: Progress): string | undefined {
  let latest = '';
  for (const module of courseModules) {
    const date = moduleCompletedAt(progress, module);
    if (!date) { return undefined; }
    if (date > latest) { latest = date; }
  }
  return latest;
}

export function courseAwards(progress: Progress): Award[] {
  const awards: Award[] = [];
  for (const [index, module] of courseModules.entries()) {
    const lessonDate = progress.lessons[module.id];
    if (lessonDate) { awards.push({ label: module.lesson, xp: 10, date: lessonDate }); }
    for (const game of PRATICAS[index] ?? []) {
      const date = progress.exercises[game.id];
      if (lessonDate && date) { awards.push({ label: `Minijogo · ${game.titulo}`, xp: MINIGAME_XP, date }); }
    }

    const attempts = progress.attempts[module.id] ?? [];
    if (attempts.length) { awards.push({ label: `Avaliação · ${module.title}`, xp: 30, date: attempts[0].date }); }
    module.questions.forEach((question, index) => {
      const firstCorrect = attempts.find(attempt => attempt.answers[index] === question.respostaCorreta);
      if (firstCorrect) {
        awards.push({ label: `Questão ${index + 1} · ${module.title}`, xp: 20, date: firstCorrect.date });
      }
    });

    const date = moduleCompletedAt(progress, module);
    if (date) { awards.push({ label: `Módulo concluído · ${module.title}`, xp: 50, date }); }
  }
  const completion = courseCompletedAt(progress);
  if (completion) { awards.push({ label: 'Curso completo concluído', xp: 200, date: completion }); }
  return awards.sort((first, second) => second.date.localeCompare(first.date));
}
