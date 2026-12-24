import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrganizationSummary } from '../../core/auth/auth.models';
import { TranslationService } from '../../core/i18n/translation.service';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { AdminService } from './admin.service';

@Component({
  selector: 'll-admin',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModalComponent],
  templateUrl: './admin.component.html',
  styles: `
    .ll-action-btn {
      border-radius: 8px;
      transition: background-color 0.15s ease, transform 0.1s ease;
    }
    .ll-action-btn:hover {
      background-color: var(--bg-subtle) !important;
      transform: translateY(-1px);
    }
    .ll-action-btn-danger:hover {
      background-color: var(--status-cancel-bg) !important;
    }
    .ll-action-btn-warn:hover {
      background-color: var(--status-delay-bg) !important;
    }
  `
})
export class AdminComponent implements OnInit {
  protected readonly i18n = inject(TranslationService);
  private readonly adminService = inject(AdminService);

  protected readonly organizations = signal<OrganizationSummary[]>([]);
  protected readonly isLoadingList = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly editingOrgId = signal<number | null>(null);
  protected readonly pendingDeleteOrg = signal<OrganizationSummary | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)]
    }),
    email: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(160)]
    }),
    password: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(100)]
    })
  });

  ngOnInit(): void {
    this.loadOrganizations();
  }

  protected startEdit(org: OrganizationSummary): void {
    this.editingOrgId.set(org.id);
    this.submitted.set(false);
    this.successMessage.set(null);
    this.errorMessage.set(null);
    this.form.setValue({ name: org.name, email: org.email, password: '' });
  }

  protected cancelEdit(): void {
    this.editingOrgId.set(null);
    this.submitted.set(false);
    this.form.reset({ name: '', email: '', password: '' });
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    const editId = this.editingOrgId();
    const raw = this.form.getRawValue();

    if (this.form.controls.name.invalid || this.form.controls.email.invalid) {
      return;
    }

    if (editId === null && raw.password.trim().length < 6) {
      this.errorMessage.set(this.i18n.t('orgPasswordPlaceholder'));
      return;
    }

    if (editId !== null && raw.password.trim().length > 0 && raw.password.trim().length < 6) {
      this.errorMessage.set(this.i18n.t('orgPasswordPlaceholder'));
      return;
    }

    this.isSubmitting.set(true);

    if (editId === null) {
      this.adminService
        .createOrganization({ name: raw.name, email: raw.email, password: raw.password })
        .subscribe({
          next: (created) => {
            this.isSubmitting.set(false);
            this.submitted.set(false);
            this.organizations.update((list) => [created, ...list]);
            this.successMessage.set(this.i18n.t('orgCreatedSuccess', { name: created.name }));
            this.form.reset({ name: '', email: '', password: '' });
          },
          error: (err: HttpErrorResponse) => this.handleError(err)
        });
    } else {
      this.adminService
        .updateOrganization(editId, {
          name: raw.name,
          email: raw.email,
          password: raw.password.trim() || null
        })
        .subscribe({
          next: (updated) => {
            this.isSubmitting.set(false);
            this.editingOrgId.set(null);
            this.submitted.set(false);
            this.organizations.update((list) =>
              list.map((o) => (o.id === updated.id ? updated : o))
            );
            this.successMessage.set(this.i18n.t('orgUpdatedSuccess', { name: updated.name }));
            this.form.reset({ name: '', email: '', password: '' });
          },
          error: (err: HttpErrorResponse) => this.handleError(err)
        });
    }
  }

  protected onToggleActive(org: OrganizationSummary): void {
    this.errorMessage.set(null);
    this.adminService.toggleActive(org.id).subscribe({
      next: (updated) => {
        this.organizations.update((list) =>
          list.map((o) => (o.id === updated.id ? updated : o))
        );
      },
      error: (err: HttpErrorResponse) => this.handleError(err)
    });
  }

  protected requestDelete(org: OrganizationSummary): void {
    this.pendingDeleteOrg.set(org);
  }

  protected cancelDelete(): void {
    this.pendingDeleteOrg.set(null);
  }

  protected confirmDelete(): void {
    const target = this.pendingDeleteOrg();
    if (!target) return;

    this.adminService.deleteOrganization(target.id).subscribe({
      next: () => {
        this.pendingDeleteOrg.set(null);
        this.organizations.update((list) => list.filter((o) => o.id !== target.id));
        if (this.editingOrgId() === target.id) {
          this.cancelEdit();
        }
        this.successMessage.set(this.i18n.t('orgDeletedSuccess'));
      },
      error: (err: HttpErrorResponse) => {
        this.pendingDeleteOrg.set(null);
        this.handleError(err);
      }
    });
  }

  private loadOrganizations(): void {
    this.isLoadingList.set(true);
    this.adminService.getOrganizations().subscribe({
      next: (list) => {
        this.organizations.set(list);
        this.isLoadingList.set(false);
      },
      error: () => {
        this.isLoadingList.set(false);
      }
    });
  }

  private handleError(err: HttpErrorResponse): void {
    this.isSubmitting.set(false);
    const detail = (err.error as { detail?: string } | null)?.detail;
    this.errorMessage.set(detail ?? 'Request failed. Please try again.');
  }
}
