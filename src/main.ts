import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { capturePasswordRecovery } from './app/password-recovery/recovery-link';

capturePasswordRecovery(window.location, window.history);
platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.log(err));
