import { Injectable } from '@angular/core';
import { CanMatch, Route, Router, UrlTree } from '@angular/router';

import { passwordRecoveryPath } from '../password-recovery/recovery-link';

/** Show the opening once per document load, retaining the requested app page. */
@Injectable({ providedIn: 'root' })
export class StartupGuard implements CanMatch {
  private started = false;

  constructor(private readonly router: Router) {}

  canMatch(route: Route): boolean | UrlTree {
    if (this.started) { return true; }
    this.started = true;
    if (route.path === 'splash' || route.path === passwordRecoveryPath) { return true; }

    const requested = this.router.getCurrentNavigation()?.initialUrl;
    return this.router.createUrlTree(['/splash'], {
      queryParams: requested ? { next: this.router.serializeUrl(requested) } : {}
    });
  }
}
