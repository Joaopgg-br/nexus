import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { Curso } from '../services/curso';
import { SupabaseService } from '../services/supabase.service';
import { defaultProfilePhoto, loadProfilePhoto } from '../profile/profile-photo';
import { CourseSummary, upcomingCourses } from '../courses/upcoming-courses';

const searchText = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false
})
export class DashboardPage {

  termoBusca = '';
  nomeUsuario = '';
  fotoPerfil = defaultProfilePhoto;
  readonly cursos: CourseSummary[];

  constructor(
    private readonly router: Router,
    private readonly supabase: SupabaseService,
    curso: Curso
  ) {
    this.cursos = [{
      id: curso.id,
      titulo: curso.nome,
      categoria: curso.categoria,
      imagem: curso.imagem,
      duracao: curso.cargaHoraria,
      descricao: '5 capítulos com práticas guiadas',
      disponivel: true
    }, ...upcomingCourses];
  }

  async ionViewWillEnter(): Promise<void> {
    const { data } = await this.supabase.usuarioAtual();
    const metadata = data.user?.user_metadata;

    this.nomeUsuario =
      metadata?.['full_name'] ??
      metadata?.['name'] ??
      '';

    this.fotoPerfil = data.user ? loadProfilePhoto(data.user.id, metadata ?? {}) : defaultProfilePhoto;
  }

  get cursosFiltrados(): CourseSummary[] {
    const termo = searchText(this.termoBusca.trim());

    if (!termo) {
      return this.cursos;
    }

    return this.cursos.filter(curso =>
      searchText(curso.titulo).includes(termo) ||
      searchText(curso.categoria).includes(termo)
    );
  }

  async abrirCurso(curso: CourseSummary): Promise<void> {
    if (!curso.disponivel) {
      await this.router.navigate(['/courses/em-breve', curso.id]);
      return;
    }
    try {
      await this.supabase.registrarAtividade({
        tipo: 'curso_acessado',
        titulo: 'Curso acessado',
        descricao: curso.titulo,
        cursoId: curso.id
      });
    } catch (error) {
      console.error(
        'Não foi possível registrar o acesso ao curso.',
        error
      );
    }

    await this.router.navigate(['/courses']);
  }

  abrirPerfil(): void {
    void this.router.navigate(['/profile']);
  }

  usarAvatarPadrao(): void {
    this.fotoPerfil = defaultProfilePhoto;
  }
}
