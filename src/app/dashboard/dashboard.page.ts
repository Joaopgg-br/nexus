import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { Curso } from '../services/curso';
import { SupabaseService } from '../services/supabase.service';
import { defaultProfilePhoto, loadProfilePhoto } from '../profile/profile-photo';
import { CourseSummary, upcomingCourses } from '../courses/upcoming-courses';
import { courseCertificateDate, downloadCourseCertificate } from '../services/course-certificate';
import { MINIGAME_XP } from '../services/praticas';

const searchText = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss', './dashboard-journey.scss'],
  standalone: false
})
export class DashboardPage {

  termoBusca = '';
  nomeUsuario = '';
  fotoPerfil = defaultProfilePhoto;
  aulasConcluidas: number | null = null;
  xpMinijogos = 0;
  proximaAula?: number;
  certificadoEm?: string;
  erroTrilha = '';
  baixandoCertificado = false;
  readonly cursos: CourseSummary[];

  constructor(
    private readonly router: Router,
    private readonly supabase: SupabaseService,
    public readonly curso: Curso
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
    this.aulasConcluidas = null;
    this.xpMinijogos = 0;
    this.proximaAula = undefined;
    this.certificadoEm = undefined;
    this.erroTrilha = '';
    const { data } = await this.supabase.usuarioAtual();
    const metadata = data.user?.user_metadata;

    const nome = metadata?.['full_name'] ?? metadata?.['name'];
    this.nomeUsuario = typeof nome === 'string' ? nome.trim() : '';

    this.fotoPerfil = data.user ? loadProfilePhoto(data.user.id, metadata ?? {}) : defaultProfilePhoto;
    if (!data.user) { return; }
    try {
      const history = await this.supabase.buscarHistorico();
      const concluida = new Set(history
        .filter(item => item.curso_id === this.curso.id && item.tipo === 'aula_concluida')
        .map(item => item.aula_indice)
        .filter((index): index is number => typeof index === 'number' && !!this.curso.aulas[index])
      );
      this.aulasConcluidas = concluida.size;
      const jogosSalvos = history.filter(item => item.curso_id === this.curso.id && item.tipo === 'quiz_concluido');
      this.xpMinijogos = MINIGAME_XP * this.curso.aulas.reduce((total, _, index) => total +
        this.curso.praticasDaAula(index).filter(jogo => jogosSalvos.some(item =>
          item.aula_indice === index && item.titulo === this.curso.tituloRegistroPratica(jogo)
        )).length, 0);
      const next = this.curso.aulas.findIndex((_, index) => !concluida.has(index));
      this.proximaAula = next < 0 ? undefined : next;
      this.certificadoEm = courseCertificateDate(history, this.curso.id);
    } catch {
      this.erroTrilha = 'Não foi possível carregar a trilha. Você ainda pode abrir o curso.';
    }
  }

  async retomarTrilha(): Promise<void> {
    if (this.certificadoEm || this.aulasConcluidas === null || this.aulasConcluidas === 0) {
      await this.abrirCurso(this.cursos[0]);
      return;
    }
    await this.router.navigate(this.proximaAula === undefined ? ['/quiz'] : ['/lesson', this.proximaAula]);
  }

  async baixarCertificado(): Promise<void> {
    if (!this.certificadoEm || this.baixandoCertificado) { return; }
    this.baixandoCertificado = true;
    this.erroTrilha = '';
    try {
      await downloadCourseCertificate(this.nomeUsuario, this.curso.nome, this.certificadoEm);
    } catch {
      this.erroTrilha = 'Não foi possível baixar o certificado. Tente novamente.';
    } finally {
      this.baixandoCertificado = false;
    }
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
