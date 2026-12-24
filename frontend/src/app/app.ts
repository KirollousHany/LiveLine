import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { TranslationService } from './core/i18n/translation.service';
import { ToastService } from './core/ui/toast.service';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(TranslationService);

  constructor() {
    if (this.auth.consumeExpiredSessionNotice()) {
      this.toast.show(this.i18n.t('sessionExpired'), 'warning');
    }
  }
}
