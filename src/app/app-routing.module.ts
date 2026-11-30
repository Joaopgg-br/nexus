import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { AuthGuard } from './services/auth.guard';
import { StartupGuard } from './services/startup.guard';
import { passwordRecoveryPath } from './password-recovery/recovery-link';

const routes: Routes = [
  {
    path: passwordRecoveryPath,
    canMatch: [StartupGuard],
    loadComponent: () => import('./password-recovery/password-recovery.page')
      .then(m => m.PasswordRecoveryPage)
  },
  {
    path: '',
    redirectTo: 'splash',
    pathMatch: 'full'
  },
  {
    path: 'splash',
    canMatch: [StartupGuard],
    loadChildren: () =>
      import('./splash/splash.module').then(
        m => m.SplashPageModule
      )
  },
  {
    path: 'home',
    canMatch: [StartupGuard],
    loadChildren: () =>
      import('./home/home.module').then(
        m => m.HomePageModule
      )
  },
  {
    path: 'dashboard',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./dashboard/dashboard.module').then(
        m => m.DashboardPageModule
      )
  },
  {
    path: 'courses',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./courses/courses.module').then(
        m => m.CoursesPageModule
      )
  },
  {
    path: 'curso-completo',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadComponent: () => import('./complete-course/complete-course.page')
      .then(m => m.CompleteCoursePage)
  },
  {
    path: 'quiz',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./quiz/quiz.module').then(
        m => m.QuizPageModule
      )
  },
  {
    path: 'profile',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./profile/profile.module').then(
        m => m.ProfilePageModule
      )
  },
  {
    path: 'lesson',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./lesson/lesson.module').then(
        m => m.LessonPageModule
      )
  },
  {
    path: 'activities',
    canMatch: [StartupGuard],
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./activities/activities.module').then(
        m => m.ActivitiesPageModule
      )
  },
  {
    path: '**',
    redirectTo: 'splash'
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
