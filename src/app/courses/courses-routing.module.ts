import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { CoursesPage } from './courses.page';

const routes: Routes = [
  {
    path: 'em-breve/:id',
    loadComponent: () => import('./coming-soon.page').then(m => m.ComingSoonPage)
  },
  {
    path: '',
    component: CoursesPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CoursesPageRoutingModule {}
