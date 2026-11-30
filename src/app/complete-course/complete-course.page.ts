import { CommonModule } from '@angular/common';
import { Component, inject, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonicModule } from '@ionic/angular';

import { AssessmentReportComponent } from '../components/assessment-report/assessment-report.component';
import { PraticaComponent } from '../components/pratica/pratica.component';
import { gradeAssessment } from '../services/assessment';
import { PRATICAS } from '../services/praticas';
import { SupabaseService } from '../services/supabase.service';
import { CourseModule, courseModules, demoPixCode } from './course-catalog';
import { Attempt, CourseProgressStore, Progress, courseAwards, courseCompletedAt, moduleCompletedAt } from './course-progress';
import { QrCameraComponent } from './qr-camera.component';

type CourseView = 'overview' | 'checkout' | 'lessons' | 'xp';

@Component({
  selector: 'app-complete-course',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterLink, PraticaComponent, AssessmentReportComponent, QrCameraComponent],
  templateUrl: './complete-course.page.html',
  styleUrls: ['./complete-course.page.scss', './learning-layout.scss']
})
export class CompleteCoursePage {
  @ViewChild(IonContent) content?: IonContent;
  private readonly auth = inject(SupabaseService);
  private store?: CourseProgressStore;
  private version = 0;

  readonly modules = courseModules;
  readonly pixCode = demoPixCode;
  readonly levelSize = 150;
  readonly paymentLabels = { idle: 'Disponível', pending: 'Pendente', approved: 'Aprovado', cancelled: 'Cancelado' };
  view: CourseView = 'overview';
  progress?: Progress;
  activeModule = this.modules[0];
  student = '';
  loading = true;
  error = '';
  status = '';
  paymentNotice = '';
  scannerOpen = false;
  videoWatched = false;
  videoError = false;
  assessmentOpen = false;
  answers: number[] = [];
  latest?: Attempt;

  async ionViewWillEnter(): Promise<void> {
    const version = ++this.version;
    this.loading = true;
    this.error = '';
    try {
      const { data, error } = await this.auth.sessaoAtual();
      if (version !== this.version) { return; }
      if (error || !data.session) {
        this.error = 'Entre na sua conta para acessar o curso completo.';
        return;
      }
      const user = data.session.user;
      const name = user.user_metadata['full_name'] ?? user.user_metadata['name'];
      this.student = typeof name === 'string' && name.trim() ? name.trim().slice(0, 90) : 'Estudante Nexus';
      this.store = new CourseProgressStore(window.localStorage, user.id);
      this.progress = this.store.load();
      this.selectModule(this.modules.find(module => !this.moduleDone(module)) ?? this.modules[0], false);
      this.view = this.progress.payment === 'approved' ? 'lessons' : 'overview';
    } catch {
      if (version === this.version) { this.error = 'Não foi possível carregar o progresso neste dispositivo.'; }
    } finally {
      if (version === this.version) { this.loading = false; }
    }
  }

  ionViewWillLeave(): void {
    this.version++;
    this.store = undefined;
    this.progress = undefined;
    this.scannerOpen = false;
    this.paymentNotice = '';
    this.resetModule();
  }

  go(view: CourseView): void {
    this.scannerOpen = false;
    this.error = '';
    this.status = '';
    this.view = view;
    void this.content?.scrollToTop(250);
  }

  changePayment(status: 'pending' | 'cancelled'): void {
    if (!this.store) { return; }
    this.scannerOpen = false;
    this.status = '';
    try {
      this.progress = this.store.changePayment(status);
      this.error = '';
    } catch {
      this.error = 'Não foi possível salvar o estado da simulação neste dispositivo.';
    }
  }

  confirmPix(code: string): void {
    this.scannerOpen = false;
    if (!this.store) { return; }
    try {
      const updated = this.store.confirmPix(code);
      if (!updated) {
        this.error = 'Leia o QR Code do Nexus ou cole o código demonstrativo do curso.';
        return;
      }
      this.progress = updated;
      this.go('lessons');
      this.paymentNotice = 'PIX simulado aprovado. Suas aulas estão liberadas.';
    } catch {
      this.error = 'Não foi possível salvar a confirmação neste dispositivo.';
    }
  }

  async copyPix(input: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.pixCode);
      this.status = 'Código demonstrativo copiado.';
    } catch {
      input.select();
      this.status = 'Código selecionado. Use a opção Copiar do dispositivo.';
    }
  }

  selectModule(module: CourseModule, scroll = true): void {
    if (scroll && module === this.activeModule) { return; }
    this.activeModule = module;
    this.resetModule();
    if (scroll) { void this.content?.scrollToTop(180); }
  }

  private resetModule(): void {
    this.status = '';
    this.videoWatched = false;
    this.videoError = false;
    this.assessmentOpen = false;
    this.latest = undefined;
    this.answers = [];
  }

  get media(): string { return `assets/curso-completo/${this.activeModule.id}`; }
  get exercises() { return PRATICAS[this.modules.indexOf(this.activeModule)] ?? []; }
  get attempts(): Attempt[] { return [...(this.progress?.attempts[this.activeModule.id] ?? [])].reverse(); }
  get result() { return this.latest ? gradeAssessment(this.activeModule.questions, this.latest.answers) : null; }
  get completedCount(): number { return this.modules.filter(module => this.moduleDone(module)).length; }
  get percent(): number { return Math.round(this.completedCount / this.modules.length * 100); }
  get completedAt(): string | undefined { return this.progress && courseCompletedAt(this.progress); }
  get awards() { return this.progress ? courseAwards(this.progress) : []; }
  get xp(): number { return this.awards.reduce((total, award) => total + award.xp, 0); }
  get level(): number { return Math.floor(this.xp / this.levelSize) + 1; }
  get levelProgress(): number { return this.xp % this.levelSize; }
  get badges(): string[] {
    const badges: string[] = [];
    if (Object.keys(this.progress?.lessons ?? {}).length) { badges.push('Primeira aula'); }
    if (this.completedCount) { badges.push('Primeiro módulo'); }
    if (this.modules.some(module => this.progress?.attempts[module.id]?.some(attempt =>
      gradeAssessment(module.questions, attempt.answers)?.percent === 100))) { badges.push('Nota máxima'); }
    if (this.completedAt) { badges.push('Trilha concluída'); }
    return badges;
  }
  get ranking() {
    return [
      { name: 'Lia', xp: 820 }, { name: 'Ravi', xp: 610 }, { name: 'Sol', xp: 380 },
      { name: 'Você', xp: this.xp }
    ].sort((first, second) => second.xp - first.xp);
  }
  get bestGrades(): number[] {
    return this.modules.reduce<number[]>((grades, module) => {
      const attempts = this.progress?.attempts[module.id] ?? [];
      if (attempts.length) { grades.push(Math.max(...attempts.map(attempt => this.attemptGrade(module, attempt)))); }
      return grades;
    }, []);
  }
  get performance(): number | null {
    const grades = this.bestGrades;
    return grades.length ? grades.reduce((total, grade) => total + grade, 0) / grades.length : null;
  }

  moduleDone(module: CourseModule): boolean { return !!this.progress && !!moduleCompletedAt(this.progress, module); }
  attemptGrade(module: CourseModule, attempt: Attempt): number { return gradeAssessment(module.questions, attempt.answers)?.grade ?? 0; }

  onVideoEnded(video: HTMLVideoElement): void {
    if (this.progress?.lessons[this.activeModule.id]) { return; }
    let played = 0;
    for (let i = 0; i < video.played.length; i++) { played += video.played.end(i) - video.played.start(i); }
    this.videoWatched = Number.isFinite(video.duration) && video.duration > 0 && played >= video.duration * .9;
    if (this.videoWatched) {
      this.completeLesson();
    } else {
      this.status = 'Assista ao vídeo sem pular trechos para ganhar os 10 XP.';
    }
  }

  completeLesson(): void {
    if (!this.videoWatched || !this.store || this.progress?.lessons[this.activeModule.id]) { return; }
    try {
      this.progress = this.store.completeLesson(this.activeModule);
      if (this.progress.lessons[this.activeModule.id]) { this.status = 'Aula concluída. +10 XP.'; }
      this.error = '';
    } catch {
      this.status = 'Não foi possível salvar a conclusão da aula neste dispositivo.';
    }
  }

  completeExercise(id: string): void {
    if (!this.store) { return; }
    try {
      this.progress = this.store.completeExercise(this.activeModule, id);
      this.error = '';
    } catch {
      this.error = 'Não foi possível salvar a prática neste dispositivo.';
    }
  }

  startAssessment(): void {
    this.answers = this.activeModule.questions.map(() => -1);
    this.latest = undefined;
    this.assessmentOpen = true;
    this.error = '';
  }

  get readyToSubmit(): boolean { return this.answers.length > 0 && this.answers.every(answer => answer >= 0); }
  get answeredCount(): number { return this.answers.filter(answer => answer >= 0).length; }

  submitAssessment(): void {
    if (!this.store || !this.assessmentOpen || !this.readyToSubmit) { return; }
    try {
      const submission = this.store.recordAttempt(this.activeModule, this.answers);
      if (!submission) { return; }
      this.progress = submission.progress;
      this.latest = submission.attempt;
      this.assessmentOpen = false;
      this.error = '';
    } catch {
      this.error = 'Não foi possível salvar esta tentativa. Suas respostas continuam disponíveis.';
    }
  }

  downloadCertificate(): void {
    const completed = this.completedAt;
    if (!completed) { return; }
    const xmlName = this.student.replace(/[<>&"']/g, symbol => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
    }[symbol] ?? symbol));
    const date = new Date(completed).toLocaleDateString('pt-BR');
    const size = Math.min(53, 1300 / Math.max(this.student.length, 1));
    const certificate = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="760" viewBox="0 0 1100 760">
      <rect width="1100" height="760" fill="#0b1d39"/><rect x="35" y="35" width="1030" height="690" rx="15" fill="#f5faff" stroke="#52bafa" stroke-width="4"/>
      <g text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" fill="#142b4b">
        <text x="550" y="136" font-size="30" font-weight="700">NEXUS</text>
        <text x="550" y="240" font-size="47" font-weight="700">Certificado de conclusão</text>
        <text x="550" y="307" font-size="22">Projeto acadêmico · Cibersegurança</text>
        <text x="550" y="400" font-size="${size}" font-weight="700">${xmlName}</text>
        <text x="550" y="483" font-size="23">Concluiu os cinco módulos do curso completo de Cibersegurança.</text>
        <text x="550" y="549" font-size="21">${date}</text>
        <text x="550" y="636" font-size="17">Emitido pelo Nexus para fins acadêmicos</text>
      </g></svg>`;
    const url = URL.createObjectURL(new Blob([certificate], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'certificado-nexus.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
