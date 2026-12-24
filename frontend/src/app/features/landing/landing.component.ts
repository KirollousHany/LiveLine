import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'll-landing',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  protected readonly i18n = inject(TranslationService);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly queueIdControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.required]
  });

  protected readonly submitted = signal(false);
  protected readonly invalidIdError = signal(false);
  protected readonly infoNotice = signal<string | null>(null);

  protected onTrackSubmit(): void {
    this.submitted.set(true);
    this.invalidIdError.set(false);
    this.infoNotice.set(null);

    const cleaned = this.queueIdControl.value.trim().replace(/^#/, '');
    if (!/^[1-9]\d*$/.test(cleaned)) {
      this.invalidIdError.set(true);
      return;
    }

    void this.router.navigate(['/q', cleaned]);
  }

  protected onOrgLoginClick(): void {
    if (this.auth.isLoggedIn()) {
      const target = this.auth.role() === 'Admin' ? '/admin' : '/org/dashboard';
      void this.router.navigateByUrl(target);
      return;
    }

    void this.router.navigateByUrl('/org/login');
  }
}
