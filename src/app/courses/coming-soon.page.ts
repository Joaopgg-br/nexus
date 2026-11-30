import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';

import { TabBarModule } from '../components/tab-bar/tab-bar.module';
import { upcomingCourses } from './upcoming-courses';

@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterLink, TabBarModule],
  template: `
    <ion-content class="coming-soon-content with-tab-bar">
      <main class="coming-soon">
        <a routerLink="/dashboard" class="back">
          <ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon> Voltar ao catálogo
        </a>
        <article *ngIf="curso as item; else ausente" class="course-preview">
          <img [src]="item.imagem" alt="">
          <div>
            <span class="badge">Em breve</span>
            <p class="category">{{ item.categoria }}</p>
            <h1>{{ item.titulo }}</h1>
            <p>{{ item.descricao }}</p>
            <ion-button routerLink="/courses" fill="outline">Explorar Cibersegurança</ion-button>
          </div>
        </article>
        <ng-template #ausente>
          <h1>Curso não encontrado</h1>
          <p>Escolha um curso no catálogo.</p>
        </ng-template>
      </main>
    </ion-content>
    <app-tab-bar></app-tab-bar>
  `,
  styles: [`
    .coming-soon-content { --background: #f3f6fb; }
    .coming-soon { width: min(100% - 2rem, 45rem); margin: calc(1rem + env(safe-area-inset-top, 0px)) auto 2rem; color: #101e35; }
    .back { display: inline-flex; align-items: center; gap: .4rem; margin-bottom: 1rem; color: #25478f; font-weight: 650; }
    .course-preview { overflow: hidden; border: 1px solid #dce4ef; border-radius: 1.35rem; background: white; }
    .course-preview img { display: block; width: 100%; height: clamp(170px, 42vw, 330px); object-fit: cover; }
    .course-preview div { padding: clamp(1rem, 4vw, 2rem); }
    .badge { display: inline-block; padding: .35rem .6rem; border-radius: .6rem; background: #eaf4ff; color: #204881; font-weight: 700; }
    .category { color: #087e85; font-weight: 650; }
    h1 { margin: .65rem 0; }
    p { line-height: 1.5; }
  `]
})
export class ComingSoonPage {
  constructor(private readonly route: ActivatedRoute) {}

  get curso() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    return upcomingCourses.find(item => item.id === id);
  }
}
