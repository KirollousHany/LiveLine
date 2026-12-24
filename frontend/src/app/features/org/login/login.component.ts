import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { TranslationService } from '../../../core/i18n/translation.service';

@Component({
  selector: 'll-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styles: `
    .ll-toast-layer {
      z-index: 1080;
      margin-top: 3.5rem;
      inset-inline-end: 0;
    }
  `
})
export class LoginComponent implements OnInit, OnDestroy {
  protected readonly i18n = inject(TranslationService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly pausedToast = signal<string | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly form = new FormGroup({
    email: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    password: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)]
    })
  });

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      void this.router.navigateByUrl(this.auth.role() === 'Admin' ? '/admin' : '/org/dashboard');
    }
  }

  ngOnDestroy(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  protected dismissToast(): void {
    this.pausedToast.set(null);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);
    this.dismissToast();

    if (this.form.invalid) {
      return;
    }

    this.isLoading.set(true);
    const { email, password } = this.form.getRawValue();

    this.auth.login({ email, password }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const target = res.role === 'Admin' ? '/admin' : '/org/dashboard';
        void this.router.navigateByUrl(target);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        if (err.status === 0) {
          this.errorMessage.set(this.i18n.t('serverUnreachable'));
        } else if (err.status === 403) {
          const msg = this.i18n.t('accountPaused');
          this.pausedToast.set(msg);
          this.toastTimer = setTimeout(() => this.pausedToast.set(null), 5000);
        } else if (err.status === 429) {
          this.errorMessage.set(this.i18n.t('rateLimited'));
        } else {
          this.errorMessage.set(this.i18n.t('loginFailed'));
        }
      }
    });
  }
}
