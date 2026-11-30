import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AssessmentResult } from '../../services/assessment';
import type { PerguntaQuiz } from '../../services/curso';

@Component({
  selector: 'app-assessment-report',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section aria-labelledby="report-title">
      <h2 id="report-title">Resultado da avaliação</h2>
      <div class="scores">
        <span><strong>{{ result.grade.toFixed(1).replace('.', ',') }}/10</strong> Nota final</span>
        <span><strong>{{ result.percent }}%</strong> Acertos</span>
        <span><strong>{{ result.correct }}</strong> Corretas</span>
        <span><strong>{{ result.incorrect }}</strong> Incorretas</span>
      </div>
      <p role="status">{{ result.passed ? 'Você atingiu a nota de aprovação.' : 'Revise as explicações e faça uma nova tentativa. A aprovação exige 70%.' }}</p>
      <h3>Revisão das respostas</h3>
      <article *ngFor="let question of questions; let index = index">
        <strong [class.correct]="answers[index] === question.respostaCorreta">
          {{ answers[index] === question.respostaCorreta ? 'Correta' : 'Incorreta' }} · Questão {{ index + 1 }}
        </strong>
        <h4>{{ question.pergunta }}</h4>
        <p>Sua resposta: {{ question.opcoes[answers[index]] }}</p>
        <p>Resposta correta: {{ question.opcoes[question.respostaCorreta] }}</p>
        <p>{{ question.explicacao }}</p>
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; color: #172e4e; text-align: left; }
    h2, h3 { margin-block: 1rem .75rem; }
    h4, p { margin: .45rem 0; }
    .scores { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: .5rem; }
    .scores span, article { padding: .8rem; border: 1px solid #dce6f2; border-radius: .8rem; background: #f7faff; }
    .scores strong { display: block; color: #164780; font-size: 1.4rem; }
    article { margin-block: .65rem; line-height: 1.45; }
    article strong { color: #9f2835; }
    article strong.correct { color: #17664a; }
  `]
})
export class AssessmentReportComponent {
  @Input({ required: true }) result!: AssessmentResult;
  @Input({ required: true }) questions!: PerguntaQuiz[];
  @Input({ required: true }) answers!: number[];
}
