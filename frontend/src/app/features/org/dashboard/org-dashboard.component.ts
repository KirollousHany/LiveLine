import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { TranslationKey } from '../../../core/i18n/translations';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { StartOverdueToastComponent } from '../../../shared/components/start-overdue-toast/start-overdue-toast.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TurnExpiredToastComponent } from '../../../shared/components/turn-expired-toast/turn-expired-toast.component';
import { OrgQueueFacade } from '../org-queue.facade';
import {
  AddQueueEntryRequest,
  OrgQueue,
  QUEUE_CATEGORIES,
  QueueCategory,
  isQueueStartOverdue
} from '../org-queue.models';
import { QueueEntriesModalComponent, UpdateEntryPayload } from '../queue-entries-modal/queue-entries-modal.component';

@Component({
  selector: 'll-org-dashboard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    StatusBadgeComponent,
    TurnExpiredToastComponent,
    StartOverdueToastComponent,
    QueueEntriesModalComponent,
    ConfirmModalComponent,
    DatePipe
  ],
  templateUrl: './org-dashboard.component.html',
  styles: `
    .ll-toast-layer {
      z-index: 1080;
      margin-top: 3.5rem;
      inset-inline-end: 0;
    }

    .ll-new-queue-btn {
      box-shadow: 0 4px 14px rgba(13, 148, 136, 0.25);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .ll-new-queue-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(13, 148, 136, 0.32);
    }
  `
})
export class OrgDashboardComponent implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(TranslationService);
  protected readonly facade = inject(OrgQueueFacade);
  private readonly router = inject(Router);

  protected readonly categories = QUEUE_CATEGORIES;
  protected readonly durationPresets = [10, 20, 30] as const;
  protected readonly showCreateModal = signal(false);
  protected readonly entriesModalQueueId = signal<number | null>(null);
  protected readonly pendingFinishQueue = signal<OrgQueue | null>(null);
  protected readonly submitted = signal(false);

  protected readonly entriesModalQueue = computed<OrgQueue | null>(() => {
    const id = this.entriesModalQueueId();
    return id !== null ? (this.facade.queues().find((q) => q.id === id) ?? null) : null;
  });
  protected readonly successNotice = signal<string | null>(null);
  protected readonly nowMs = signal<number>(Date.now());
  protected readonly dismissedExpiredIds = signal<number[]>([]);
  protected readonly dismissedOverdueIds = signal<number[]>([]);
  private countdownInterval: ReturnType<typeof setInterval> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly expiredQueue = computed<OrgQueue | null>(() => {
    const now = this.nowMs();
    const dismissed = this.dismissedExpiredIds();
    return (
      this.facade.queues().find(
        (q) =>
          q.status === 'InProgress' &&
          q.currentTurn > 0 &&
          q.turnEndsAtUtc !== null &&
          new Date(q.turnEndsAtUtc).getTime() <= now &&
          !dismissed.includes(q.id)
      ) ?? null
    );
  });

  protected readonly overdueQueue = computed<OrgQueue | null>(() => {
    const now = this.nowMs();
    const dismissed = this.dismissedOverdueIds();
    return (
      this.facade.queues().find((q) => !dismissed.includes(q.id) && isQueueStartOverdue(q, now)) ??
      null
    );
  });

  protected readonly form = new FormGroup({
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)]
    }),
    category: new FormControl<QueueCategory>('Clinic', { nonNullable: true }),
    startDate: new FormControl<string>(this.formatDate(0), {
      nonNullable: true,
      validators: [Validators.required]
    }),
    startTime: new FormControl<string>(this.defaultTime(), {
      nonNullable: true,
      validators: [Validators.required]
    }),
    endTime: new FormControl<string>('', { nonNullable: true }),
    estimatedMinutesPerTurn: new FormControl<number>(10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(180)]
    }),
    note: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(280)]
    })
  });

  ngOnInit(): void {
    this.facade.loadActiveQueues();
    this.countdownInterval = setInterval(() => this.nowMs.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) clearInterval(this.countdownInterval);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  protected dismissToast(): void {
    this.successNotice.set(null);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  protected categoryLabel(category: QueueCategory): string {
    const match = this.categories.find((c) => c.value === category);
    return this.i18n.t((match?.labelKey ?? 'catOther') as TranslationKey);
  }

  protected effectiveStartTime(scheduledStartUtc: string, delayMinutes: number | null, status: string): Date {
    const date = new Date(scheduledStartUtc);
    if (status === 'Delayed' && delayMinutes && delayMinutes > 0) {
      date.setMinutes(date.getMinutes() + delayMinutes);
    }
    return date;
  }

  protected remainingFormatted(turnEndsAtUtc: string | null, status: string, currentTurn: number): string | null {
    if (status !== 'InProgress' || currentTurn <= 0 || !turnEndsAtUtc) {
      return null;
    }
    const sec = Math.max(0, Math.ceil((new Date(turnEndsAtUtc).getTime() - this.nowMs()) / 1000));
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  protected openCreateModal(): void {
    this.submitted.set(false);
    this.form.reset({
      title: '',
      category: 'Clinic',
      startDate: this.formatDate(0),
      startTime: this.defaultTime(),
      endTime: '',
      estimatedMinutesPerTurn: 10,
      note: ''
    });
    this.showCreateModal.set(true);
  }

  protected closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  protected setQuickDay(offsetDays: number): void {
    this.form.controls.startDate.setValue(this.formatDate(offsetDays));
  }

  protected isQuickDaySelected(offsetDays: number): boolean {
    return this.form.controls.startDate.value === this.formatDate(offsetDays);
  }

  protected isEndTimeInvalid(): boolean {
    const { startDate, startTime, endTime } = this.form.getRawValue();
    if (!endTime || !startDate || !startTime) return false;
    return new Date(`${startDate}T${endTime}`) <= new Date(`${startDate}T${startTime}`);
  }

  protected setDurationPreset(minutes: number): void {
    this.form.controls.estimatedMinutesPerTurn.setValue(minutes);
  }

  protected onCreateSubmit(): void {
    this.submitted.set(true);
    this.successNotice.set(null);

    if (this.form.invalid) {
      return;
    }

    const raw = this.form.getRawValue();
    const startLocal = new Date(`${raw.startDate}T${raw.startTime}`);
    const scheduledStartUtc = startLocal.toISOString();

    let scheduledEndUtc: string | null = null;
    if (raw.endTime) {
      const endLocal = new Date(`${raw.startDate}T${raw.endTime}`);
      if (endLocal <= startLocal) {
        this.dismissToast();
        this.successNotice.set(null);
        return;
      }
      scheduledEndUtc = endLocal.toISOString();
    }

    this.facade.createQueue(
      {
        title: raw.title.trim(),
        category: raw.category,
        scheduledStartUtc,
        scheduledEndUtc,
        estimatedMinutesPerTurn: Number(raw.estimatedMinutesPerTurn),
        note: raw.note.trim() || null
      },
      (created) => {
        this.showCreateModal.set(false);
        this.dismissToast();
        this.successNotice.set(this.i18n.t('queueCreatedSuccess', { id: created.id }));
        this.toastTimer = setTimeout(() => this.successNotice.set(null), 3500);
      }
    );
  }

  protected onManageClick(queueId: number): void {
    void this.router.navigate(['/org/queues', queueId]);
  }

  protected openEntriesModal(queueId: number): void {
    this.entriesModalQueueId.set(queueId);
  }

  protected closeEntriesModal(): void {
    this.entriesModalQueueId.set(null);
  }

  protected onAddEntryFromDashboard(queueId: number, request: AddQueueEntryRequest): void {
    this.facade.addEntry(queueId, request, () => {
      this.closeEntriesModal();
      this.showDashboardToast(this.i18n.t('personAddedToast'));
    });
  }

  protected onUpdateEntryFromDashboard(queueId: number, payload: UpdateEntryPayload): void {
    this.facade.updateEntry(queueId, payload.entryId, payload.request, () => {
      this.showDashboardToast(this.i18n.t('personUpdatedToast'));
    });
  }

  protected onDeleteEntryFromDashboard(queueId: number, entryId: number): void {
    this.facade.deleteEntry(queueId, entryId, () => {
      this.showDashboardToast(this.i18n.t('personRemovedToast'));
    });
  }

  private showDashboardToast(message: string): void {
    this.dismissToast();
    this.successNotice.set(message);
    this.toastTimer = setTimeout(() => this.successNotice.set(null), 3000);
  }

  protected onExpiredAdvance(queueId: number): void {
    const q = this.facade.queues().find((item) => item.id === queueId);
    if (q) {
      const activeTurns = q.entries.filter((e) => !e.isCancelled).map((e) => e.turnNumber);
      if (activeTurns.length > 0 && q.currentTurn >= Math.max(...activeTurns)) {
        this.pendingFinishQueue.set(q);
        return;
      }
    }

    this.facade.advanceTurn(queueId, 1);
  }

  protected cancelPendingFinish(): void {
    this.pendingFinishQueue.set(null);
  }

  protected confirmPendingFinish(): void {
    const q = this.pendingFinishQueue();
    if (!q) return;

    this.pendingFinishQueue.set(null);
    this.facade.updateState(
      q.id,
      {
        currentTurn: q.currentTurn,
        status: 'Finished',
        note: q.note,
        delayMinutes: null
      },
      () => this.facade.loadActiveQueues()
    );
  }

  protected onExpiredExtend(queueId: number, minutes: number): void {
    this.facade.extendTurn(queueId, minutes);
  }

  protected onExpiredDismiss(queueId: number): void {
    this.dismissedExpiredIds.update((ids) => [...ids, queueId]);
  }

  protected onOverdueStart(queueId: number): void {
    this.facade.advanceTurn(queueId, 1);
  }

  protected onOverdueDelay(queue: OrgQueue, minutes: number): void {
    this.facade.updateState(queue.id, {
      currentTurn: queue.currentTurn,
      status: 'Delayed',
      note: queue.note,
      delayMinutes: minutes
    });
  }

  protected onOverdueDismiss(queueId: number): void {
    this.dismissedOverdueIds.update((ids) => [...ids, queueId]);
  }

  private formatDate(offsetDays: number): string {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private defaultTime(): string {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    const hh = String(d.getHours()).padStart(2, '0');
    return `${hh}:00`;
  }
}
