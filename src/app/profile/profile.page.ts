import { Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';

import { SupabaseService } from '../services/supabase.service';
import { defaultProfilePhoto, loadProfilePhoto, readProfilePhoto, renderProfilePhoto, saveProfilePhoto } from './profile-photo';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: false
})
export class ProfilePage implements OnDestroy {
  nome = '';
  email = '';
  fotoPerfil = defaultProfilePhoto;
  statusConta = '';
  carregando = true;
  salvando = false;
  mensagem = '';
  mensagemErro = '';
  processandoFoto = false;
  cameraAberta = false;
  cameraPronta = false;
  fotoPendente?: string;
  readonly fotoPadrao = defaultProfilePhoto;
  private usuarioId?: string;
  private nomeSalvo = '';
  private stream?: MediaStream;
  private cameraVideo?: HTMLVideoElement;
  private versaoCamera = 0;
  private versaoPerfil = 0;

  constructor(
    private readonly router: Router,
    private readonly supabase: SupabaseService
  ) {}

  async ionViewWillEnter(): Promise<void> {
    const versao = ++this.versaoPerfil;
    this.carregando = true;
    this.salvando = false;
    this.processandoFoto = false;
    this.fotoPendente = undefined;
    this.mensagem = '';
    this.mensagemErro = '';

    const { data, error } = await this.supabase.usuarioAtual();
    if (versao !== this.versaoPerfil) { return; }
    if (error || !data.user) {
      await this.router.navigateByUrl('/home', { replaceUrl: true });
      return;
    }

    const metadata = data.user.user_metadata;
    this.usuarioId = data.user.id;
    this.nome = this.nomeSalvo = metadata?.['full_name'] ?? metadata?.['name'] ?? '';
    this.email = data.user.email ?? '';
    this.fotoPerfil = loadProfilePhoto(data.user.id, metadata ?? {});
    this.statusConta = data.user.email_confirmed_at ? 'E-mail confirmado' : 'Confirmação de e-mail pendente';
    this.carregando = false;
  }

  ionViewWillLeave(): void {
    ++this.versaoPerfil;
    this.usuarioId = undefined;
    this.fecharCamera();
  }

  ngOnDestroy(): void { this.ionViewWillLeave(); }

  async salvarPerfil(): Promise<void> {
    if (!this.usuarioId || this.salvando || this.processandoFoto || this.cameraAberta) { return; }
    const usuarioId = this.usuarioId;
    const versao = this.versaoPerfil;
    const foto = this.fotoPendente;
    this.salvando = true;
    this.mensagem = '';
    this.mensagemErro = '';

    try {
      const nome = this.nome.trim();
      if (nome !== this.nomeSalvo) {
        const { data, error } = await this.supabase.atualizarPerfil(nome);
        if (versao !== this.versaoPerfil) { return; }
        if (error || !data.user) {
          this.mensagemErro = 'Não foi possível salvar o nome. Tente novamente.';
          return;
        }
        this.nome = this.nomeSalvo = data.user.user_metadata?.['full_name'] ?? '';
      }
      if (foto !== undefined) {
        try {
          saveProfilePhoto(usuarioId, foto);
        } catch {
          this.mensagemErro = 'O dispositivo não conseguiu armazenar a foto. Você pode tentar salvar novamente.';
          return;
        }
        this.fotoPendente = undefined;
      }
      this.mensagem = 'Perfil atualizado.';
    } catch {
      if (versao === this.versaoPerfil) { this.mensagemErro = 'Não foi possível salvar o perfil. Tente novamente.'; }
    } finally {
      if (versao === this.versaoPerfil) { this.salvando = false; }
    }
  }

  async escolherFoto(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.salvando || this.processandoFoto || this.cameraAberta) { return; }
    this.mensagem = '';
    this.mensagemErro = '';
    if (file.size > 25 * 1024 * 1024) {
      this.mensagemErro = 'Escolha uma imagem de até 25 MB.';
      return;
    }

    const versao = this.versaoPerfil;
    this.processandoFoto = true;
    try {
      const foto = await readProfilePhoto(file);
      if (versao === this.versaoPerfil) { this.mostrarPrevia(foto); }
    } catch {
      if (versao === this.versaoPerfil) { this.mensagemErro = 'Não consegui abrir a imagem. Tente uma foto JPG, PNG ou WebP.'; }
    } finally {
      if (versao === this.versaoPerfil) { this.processandoFoto = false; }
    }
  }

  async abrirCamera(video: HTMLVideoElement): Promise<void> {
    if (this.cameraAberta || this.salvando || this.processandoFoto) { return; }
    this.mensagem = '';
    this.mensagemErro = '';
    if (!navigator.mediaDevices?.getUserMedia) {
      this.mensagemErro = 'A câmera está indisponível aqui. Você pode escolher uma foto dos arquivos.';
      return;
    }

    const versao = ++this.versaoCamera;
    this.cameraAberta = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } }
      });
      if (versao !== this.versaoCamera) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      this.stream = stream;
      this.cameraVideo = video;
      video.srcObject = stream;
      await video.play();
      if (versao === this.versaoCamera) { this.cameraPronta = true; }
    } catch (error) {
      if (versao !== this.versaoCamera) { return; }
      this.fecharCamera();
      this.mensagemErro = error instanceof Error && error.name === 'NotAllowedError'
        ? 'Autorize a câmera ou escolha uma imagem dos arquivos.'
        : 'Não foi possível abrir a câmera. Você pode escolher uma imagem dos arquivos.';
    }
  }

  tirarFoto(video: HTMLVideoElement): void {
    if (!this.cameraPronta || !video.videoWidth || !video.videoHeight) { return; }
    try {
      this.mostrarPrevia(renderProfilePhoto(video, video.videoWidth, video.videoHeight));
      this.fecharCamera();
    } catch {
      this.mensagemErro = 'Não consegui capturar a foto. Tente novamente.';
    }
  }

  fecharCamera(): void {
    ++this.versaoCamera;
    this.stream?.getTracks().forEach(track => track.stop());
    if (this.cameraVideo) { this.cameraVideo.srcObject = null; }
    this.cameraVideo = undefined;
    this.stream = undefined;
    this.cameraAberta = false;
    this.cameraPronta = false;
  }

  async sair(): Promise<void> {
    this.mensagemErro = '';
    this.fecharCamera();
    const { error } = await this.supabase.logout();
    if (error) {
      this.mensagemErro = 'Não foi possível encerrar a sessão.';
      return;
    }
    await this.router.navigateByUrl('/home', { replaceUrl: true });
  }

  usarFotoPadrao(): void {
    this.mostrarPrevia('');
  }

  private mostrarPrevia(foto: string): void {
    this.fotoPendente = foto;
    this.fotoPerfil = foto || defaultProfilePhoto;
    this.mensagem = '';
    this.mensagemErro = '';
  }
}
