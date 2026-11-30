import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, NgZone, OnDestroy, Output, ViewChild } from '@angular/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'app-qr-camera',
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <section aria-label="Leitor do QR Code">
      <p *ngIf="!error" role="status">{{ ready ? 'Aponte para o QR Code exibido na outra tela.' : 'Abrindo a câmera…' }}</p>
      <p *ngIf="error" role="alert">{{ error }}</p>
      <video #preview muted playsinline autoplay [hidden]="!ready" aria-label="Prévia da câmera"></video>
      <ion-button type="button" fill="outline" (click)="closed.emit()">Fechar câmera</ion-button>
    </section>
  `,
  styles: [`
    :host { display: block; margin-block: .75rem; }
    section { padding: .85rem; border: 1px solid #dce6f2; border-radius: .75rem; }
    p { margin: 0 0 .6rem; }
    video { display: block; width: 100%; max-height: 45vh; object-fit: contain; border-radius: .5rem; background: #081225; }
    video[hidden] { display: none; }
  `]
})
export class QrCameraComponent implements AfterViewInit, OnDestroy {
  @ViewChild('preview', { static: true }) private preview!: ElementRef<HTMLVideoElement>;
  @Output() readonly detected = new EventEmitter<string>();
  @Output() readonly closed = new EventEmitter<void>();
  ready = false;
  error = '';
  private stream?: MediaStream;
  private timer?: ReturnType<typeof setInterval>;
  private destroyed = false;

  constructor(private readonly zone: NgZone) {}

  ngAfterViewInit(): void {
    void this.start();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.release();
  }

  private async start(): Promise<void> {
    try {
      const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      if (!navigator.mediaDevices?.getUserMedia || !context) {
        throw new Error('Camera unavailable');
      }
      const { default: decode } = await import('jsqr');
      if (this.destroyed) { return; }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }
      });
      if (this.destroyed) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      this.stream = stream;
      const video = this.preview.nativeElement;
      video.srcObject = stream;
      await video.play();
      if (this.destroyed) { return; }
      this.zone.run(() => { this.ready = true; });
      this.zone.runOutsideAngular(() => {
        this.timer = setInterval(() => {
          if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) { return; }
          try {
            const scale = Math.min(1, 480 / Math.max(video.videoWidth, video.videoHeight));
            const width = Math.max(1, Math.round(video.videoWidth * scale));
            const height = Math.max(1, Math.round(video.videoHeight * scale));
            if (context.canvas.width !== width || context.canvas.height !== height) {
              context.canvas.width = width;
              context.canvas.height = height;
            }
            context.drawImage(video, 0, 0, width, height);
            const result = decode(context.getImageData(0, 0, width, height).data, width, height, {
              inversionAttempts: 'dontInvert'
            });
            if (!result) { return; }
            this.release();
            this.zone.run(() => this.detected.emit(result.data));
          } catch (error) {
            this.showError(error);
          }
        }, 140);
      });
    } catch (error) {
      this.showError(error);
    }
  }

  private showError(error: unknown): void {
    this.release();
    if (this.destroyed) { return; }
    this.zone.run(() => {
      this.ready = false;
      this.error = error instanceof Error && error.name === 'NotAllowedError'
        ? 'A permissão da câmera foi negada. Autorize a câmera ou cole o código demonstrativo.'
        : 'A câmera está indisponível. Você pode colar o código demonstrativo.';
    });
  }

  private release(): void {
    clearInterval(this.timer);
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = undefined;
    if (this.preview) { this.preview.nativeElement.srcObject = null; }
  }
}
