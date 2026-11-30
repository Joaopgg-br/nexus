import { Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';

import { SupabaseService } from '../services/supabase.service';

export function splashDestination(next: string | null, authenticated: boolean): string {
  const fallback = authenticated ? '/dashboard' : '/home';
  if (!next) { return fallback; }
  const path = next.split(/[?#]/, 1)[0];
  const knownPage = /^\/(home|dashboard|courses|curso-completo|quiz|profile|activities)$/.test(path)
    || /^\/(lesson|courses\/em-breve)\/\d+$/.test(path);
  if (!knownPage || (!authenticated && path !== '/home')) { return fallback; }
  return authenticated && path === '/home' ? '/dashboard' : next;
}

@Component({
  selector: 'app-splash',
  templateUrl: './splash.page.html',
  styleUrls: ['./splash.page.scss'],
  standalone: false
})
export class SplashPage implements OnDestroy {
  readonly displayDuration = 3200;
  active = false;
  leaving = false;
  private destination = '/home';
  private timer?: ReturnType<typeof setTimeout>;
  private cycle = 0;

  constructor(
    private readonly router: Router,
    private readonly supabase: SupabaseService
  ) {}

  ionViewWillEnter(): void {
    this.cancelCycle();
    const cycle = this.cycle;
    this.active = true;
    this.leaving = false;
    const next = new URLSearchParams(window.location.search).get('next');
    this.destination = splashDestination(next, false);
    void this.supabase.sessaoAtual().then(({ data, error }) => {
      if (cycle === this.cycle && !this.leaving && !error && data.session) {
        this.destination = splashDestination(next, true);
      }
    }).catch(() => {
      // Keep login available if the saved session cannot be restored.
    });
  }

  ionViewDidEnter(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.leaving = true;
      this.timer = setTimeout(() => {
        void this.router.navigateByUrl(this.destination, { replaceUrl: true });
      }, 320);
    }, this.displayDuration);
  }

  ionViewWillLeave(): void {
    this.cancelCycle();
  }

  ionViewDidLeave(): void {
    this.active = false;
    this.cancelCycle();
  }

  ngOnDestroy(): void {
    this.cancelCycle();
  }

  private cancelCycle(): void {
    ++this.cycle;
    clearTimeout(this.timer);
  }
}
