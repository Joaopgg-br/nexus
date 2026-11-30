import type { PerguntaQuiz } from './curso';

export interface AssessmentResult {
  correct: number;
  incorrect: number;
  percent: number;
  grade: number;
  passed: boolean;
}

export function gradeAssessment(questions: readonly PerguntaQuiz[], answers: readonly number[]): AssessmentResult | null {
  if (!questions.length || questions.length !== answers.length || questions.some((question, index) =>
    !Number.isInteger(answers[index]) || answers[index] < 0 || answers[index] >= question.opcoes.length
  )) {
    return null;
  }
  const correct = questions.reduce((total, question, index) => total + Number(answers[index] === question.respostaCorreta), 0);
  const percent = correct / questions.length * 100;
  return { correct, incorrect: questions.length - correct, percent: Math.round(percent), grade: Math.round(percent) / 10, passed: percent >= 70 };
}
