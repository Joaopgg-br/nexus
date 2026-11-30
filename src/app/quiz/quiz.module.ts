import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';
import { AssessmentReportComponent } from '../components/assessment-report/assessment-report.component';

import { QuizPageRoutingModule } from './quiz-routing.module';
import { QuizPage } from './quiz.page';

@NgModule({
  imports: [
    AssessmentReportComponent,
    CommonModule,
    FormsModule,
    IonicModule,
    QuizPageRoutingModule
  ],
  declarations: [
    QuizPage
  ]
})
export class QuizPageModule {}
