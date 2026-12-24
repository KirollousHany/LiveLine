import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslationService } from '../../../core/i18n/translation.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { AddQueueEntryRequest, OrgQueue, QueueEntry } from '../org-queue.models';

export interface UpdateEntryPayload {
  entryId: number;
  request: AddQueueEntryRequest;
}

/**
 * Presentational / Modal Component: manages adding, editing, and deleting people in a queue.
 * Reused on both OrgDashboardComponent and OrgQueueControlComponent.
 */
@Component({
  selector: 'll-queue-entries-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModalComponent],
  template: `
    <div class="ll-modal-backdrop d-flex align-items-center justify-content-center p-3" (click)="close.emit()">
      <div
        class="card border-0 shadow-lg rounded-4 bg-white ll-entries-modal"
        role="dialog"
        aria-modal="true"
        (click)="$event.stopPropagation()"
      >
        <div class="card-header bg-white border-bottom px-4 py-3 d-flex align-items-center justify-content-between rounded-top-4">
          <div class="d-flex align-items-center gap-2">
            <span class="badge text-bg-dark tabular-nums">#{{ queue().id }}</span>
            <span class="fw-bold">{{ i18n.t('queuePeopleTitle') }}</span>
            @if (queue().maxCapacity !== null) {
              <span class="badge rounded-pill text-bg-light border text-secondary tabular-nums">
                {{ activeCount() }} / {{ queue().maxCapacity }}
              </span>
            }
          </div>
          <button type="button" class="btn-close" (click)="close.emit()" aria-label="Close"></button>
        </div>

        <div class="card-body p-4">
          @if (isAtCapacity() && editingEntryId() === null) {
            <div class="alert alert-warning small fw-semibold mb-3" role="status">
              {{ i18n.t('queueCapacityFull', { max: queue().maxCapacity! }) }}
            </div>
          }

          @if (queue().status !== 'Finished' && queue().status !== 'Cancelled') {
            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="row g-2 mb-3" novalidate>
              <div class="col-12 col-sm-4">
                <input
                  type="text"
                  class="form-control"
                  formControlName="customerName"
                  [placeholder]="i18n.t('customerNamePlaceholder')"
                />
              </div>
              <div class="col-12 col-sm-4">
                <input
                  type="tel"
                  maxlength="11"
                  class="form-control tabular-nums"
                  [class.is-invalid]="form.controls.phoneNumber.touched && form.controls.phoneNumber.invalid"
                  formControlName="phoneNumber"
                  [placeholder]="i18n.t('phonePlaceholder')"
                />
              </div>
              <div class="col-12 col-sm-4 d-flex gap-1">
                <button
                  type="submit"
                  class="btn btn-primary w-100 fw-semibold text-nowrap"
                  style="font-size: 0.85rem;"
                  [disabled]="isSaving() || form.invalid"
                >
                  {{ editingEntryId() !== null ? i18n.t('saveOrgBtn') : i18n.t('addPersonBtn') }}
                </button>
                @if (editingEntryId() !== null) {
                  <button
                    type="button"
                    class="btn btn-light border fw-semibold"
                    style="font-size: 0.85rem;"
                    (click)="cancelEdit()"
                  >
                    {{ i18n.t('cancel') }}
                  </button>
                }
              </div>

              @if (form.controls.phoneNumber.touched && form.controls.phoneNumber.invalid) {
                <div class="col-12">
                  <div class="text-danger small fw-semibold">{{ i18n.t('invalidEgyptPhone') }}</div>
                </div>
              }
            </form>
          }

          @if (queue().entries.length === 0) {
            <p class="small text-secondary mb-0 text-center py-3">{{ i18n.t('noPeopleYet') }}</p>
          } @else {
            <div class="list-group list-group-flush ll-entries-list">
              @for (entry of queue().entries; track entry.id) {
                <div class="list-group-item px-0 d-flex align-items-center justify-content-between gap-2">
                  <div class="d-flex align-items-center gap-2">
                    <span class="badge text-bg-dark tabular-nums">#{{ entry.turnNumber }}</span>
                    <div>
                      <div class="fw-semibold">{{ entry.customerName }}</div>
                      <div class="small text-secondary tabular-nums">{{ entry.phoneNumber }}</div>
                    </div>
                  </div>

                  <div class="d-flex align-items-center gap-1">
                    @if (entry.isCancelled) {
                      <span class="badge rounded-pill text-bg-danger">{{ i18n.t('statusCancelled') }}</span>
                    } @else if (entry.turnNumber === queue().currentTurn) {
                      <span class="badge rounded-pill text-bg-success">{{ i18n.t('entryInNow') }}</span>
                    } @else if (entry.turnNumber < queue().currentTurn) {
                      <span class="badge rounded-pill text-bg-light border text-secondary">{{ i18n.t('entryServed') }}</span>
                    } @else {
                      <span class="badge rounded-pill text-bg-light border text-dark">{{ i18n.t('entryWaiting') }}</span>

                      @if (queue().status !== 'Finished' && queue().status !== 'Cancelled') {
                        <button
                          type="button"
                          class="btn btn-sm border-0 bg-transparent text-secondary p-1 ll-entry-action"
                          [disabled]="isSaving()"
                          (click)="startEdit(entry)"
                          [title]="i18n.t('editBtn')"
                          [attr.aria-label]="i18n.t('editBtn')"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                          </svg>
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm border-0 bg-transparent text-danger p-1 ll-entry-action ll-entry-action-danger"
                          [disabled]="isSaving()"
                          (click)="pendingDeleteEntry.set(entry)"
                          [title]="i18n.t('deleteBtn')"
                          [attr.aria-label]="i18n.t('deleteBtn')"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 6h18"/>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                          </svg>
                        </button>
                      }
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>

    @if (pendingDeleteEntry(); as del) {
      <ll-confirm-modal
        [title]="i18n.t('confirmDeleteEntryTitle', { name: del.customerName })"
        [description]="i18n.t('confirmDeleteEntryDesc')"
        [confirmText]="i18n.t('deleteBtn')"
        [cancelText]="i18n.t('confirmNo')"
        variant="danger"
        [isBusy]="isSaving()"
        (confirm)="confirmDeleteEntry()"
        (cancel)="pendingDeleteEntry.set(null)"
      />
    }
  `,
  styles: `
    .ll-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1090;
      background-color: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
    }

    .ll-entries-modal {
      width: 100%;
      max-width: 600px;
    }

    .ll-entries-list {
      max-height: 320px;
      overflow-y: auto;
    }

    .ll-entry-action {
      border-radius: 6px;
      transition: background-color 0.15s ease;
    }

    .ll-entry-action:hover {
      background-color: var(--bg-subtle) !important;
    }

    .ll-entry-action-danger:hover {
      background-color: var(--status-cancel-bg) !important;
    }
  `
})
export class QueueEntriesModalComponent {
  protected readonly i18n = inject(TranslationService);

  readonly queue = input.required<OrgQueue>();
  readonly isSaving = input<boolean>(false);

  readonly addEntry = output<AddQueueEntryRequest>();
  readonly updateEntry = output<UpdateEntryPayload>();
  readonly deleteEntry = output<number>();
  readonly close = output<void>();

  protected readonly editingEntryId = signal<number | null>(null);
  protected readonly pendingDeleteEntry = signal<QueueEntry | null>(null);

  protected readonly activeCount = computed(() =>
    this.queue().entries.filter((e) => !e.isCancelled).length
  );

  protected readonly isAtCapacity = computed(() => {
    const q = this.queue();
    return q.maxCapacity !== null && this.activeCount() >= q.maxCapacity;
  });

  protected readonly form = new FormGroup({
    customerName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)]
    }),
    phoneNumber: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^01[0125]\d{8}$/)]
    })
  });

  protected startEdit(entry: QueueEntry): void {
    this.editingEntryId.set(entry.id);
    this.form.setValue({
      customerName: entry.customerName,
      phoneNumber: entry.phoneNumber
    });
  }

  protected cancelEdit(): void {
    this.editingEntryId.set(null);
    this.form.reset({ customerName: '', phoneNumber: '' });
  }

  protected confirmDeleteEntry(): void {
    const target = this.pendingDeleteEntry();
    if (!target) return;

    this.pendingDeleteEntry.set(null);
    if (this.editingEntryId() === target.id) {
      this.cancelEdit();
    }
    this.deleteEntry.emit(target.id);
  }

  protected onSubmit(): void {
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    const request: AddQueueEntryRequest = {
      customerName: raw.customerName.trim(),
      phoneNumber: raw.phoneNumber.trim()
    };

    const editId = this.editingEntryId();
    if (editId !== null) {
      this.updateEntry.emit({ entryId: editId, request });
      this.cancelEdit();
    } else {
      this.addEntry.emit(request);
      this.form.reset({ customerName: '', phoneNumber: '' });
    }
  }
}
