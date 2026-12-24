import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslationService } from '../../../core/i18n/translation.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { StartOverdueToastComponent } from '../../../shared/components/start-overdue-toast/start-overdue-toast.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TurnExpiredToastComponent } from '../../../shared/components/turn-expired-toast/turn-expired-toast.component';
import { OrgQueueFacade } from '../org-queue.facade';
import { AddQueueEntryRequest, OrgQueue, QueueStatus, isQueueStartOverdue } from '../org-queue.models';
import { QueueEntriesModalComponent, UpdateEntryPayload } from '../queue-entries-modal/queue-entries-modal.component';

@Component({
  selector: 'll-org-queue-control',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    TurnExpiredToastComponent,
    StartOverdueToastComponent,
    ConfirmModalComponent,
    QueueEntriesModalComponent
  ],
  templateUrl: './org-queue-control.component.html',
  styles: `
    .ll-toast-layer {
      z-index: 1080;
      margin-top: 3.5rem;
      inset-inline-end: 0;
    }
  `
})
export class OrgQueueControlComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(TranslationService);
  protected readonly facade = inject(OrgQueueFacade);

  protected readonly delayPresets = [15, 30, 45, 60] as const;
  protected readonly queueId = signal<number>(0);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly showDelayBox = signal(false);
  protected readonly showEntriesModal = signal(false);
  protected readonly pendingConfirmAction = signal<'finish' | 'cancel' | null>(null);
  protected readonly nowMs = signal<number>(Date.now());
  protected readonly expiredDismissed = signal(false);
  protected readonly overdueDismissed = signal(false);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private countdownInterval: ReturnType<typeof setInterval> | null = null;

  protected readonly isNotStartedOrDelayed = computed(() => {
    const s = this.facade.selectedQueue()?.status;
    return s === 'NotStarted' || s === 'Delayed';
  });

  protected readonly isInProgress = computed(
    () => this.facade.selectedQueue()?.status === 'InProgress'
  );

  protected readonly isTerminal = computed(() => {
    const s = this.facade.selectedQueue()?.status;
    return s === 'Finished' || s === 'Cancelled';
  });

  protected readonly remainingSeconds = computed<number | null>(() => {
    const q = this.facade.selectedQueue();
    if (!q || q.status !== 'InProgress' || q.currentTurn <= 0 || !q.turnEndsAtUtc) {
      return null;
    }
    const endMs = new Date(q.turnEndsAtUtc).getTime();
    return Math.max(0, Math.ceil((endMs - this.nowMs()) / 1000));
  });

  protected readonly remainingFormatted = computed<string>(() => {
    const sec = this.remainingSeconds();
    if (sec === null) return '';
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  });

  protected readonly showExpiredAlert = computed(() => {
    const sec = this.remainingSeconds();
    return sec === 0 && !this.expiredDismissed();
  });

  protected readonly showOverdueAlert = computed(() => {
    const q = this.facade.selectedQueue();
    return q ? isQueueStartOverdue(q, this.nowMs()) && !this.overdueDismissed() : false;
  });

  protected readonly delayMinutesControl = new FormControl<number | null>(30, {
    validators: [Validators.required, Validators.min(1), Validators.max(720)]
  });

  protected readonly noteForm = new FormGroup({
    note: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(280)]
    })
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.queueId.set(id);
    this.facade.loadQueueById(id, (queue) => this.syncForm(queue));

    this.countdownInterval = setInterval(() => {
      this.nowMs.set(Date.now());
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) clearInterval(this.countdownInterval);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  protected onStep(step: 1 | -1): void {
    const q = this.facade.selectedQueue();
    if (step === 1 && q) {
      const activeTurns = q.entries.filter((e) => !e.isCancelled).map((e) => e.turnNumber);
      if (activeTurns.length > 0 && q.currentTurn >= Math.max(...activeTurns)) {
        this.pendingConfirmAction.set('finish');
        return;
      }
    }

    this.expiredDismissed.set(false);
    this.showDelayBox.set(false);
    this.facade.advanceTurn(this.queueId(), step, (updated) => {
      this.syncForm(updated);
      this.showToast(this.i18n.t('changesSaved'));
    });
  }

  protected onExtendMinutes(minutes: number): void {
    this.expiredDismissed.set(false);
    this.facade.extendTurn(this.queueId(), minutes, (updated) => {
      this.syncForm(updated);
      this.showToast(this.i18n.t('changesSaved'));
    });
  }

  protected dismissExpiredAlert(): void {
    this.expiredDismissed.set(true);
  }

  protected toggleDelayBox(): void {
    this.showDelayBox.update((v) => !v);
  }

  protected setDelayPreset(minutes: number): void {
    this.delayMinutesControl.setValue(minutes);
  }

  protected onConfirmDelay(): void {
    const currentQueue = this.facade.selectedQueue();
    if (!currentQueue || this.delayMinutesControl.invalid || !this.isNotStartedOrDelayed()) return;

    this.updateQueueState(
      currentQueue,
      'Delayed',
      Number(this.delayMinutesControl.value),
      () => this.showDelayBox.set(false)
    );
  }

  protected onFinishQueue(): void {
    if (!this.isInProgress()) return;
    this.pendingConfirmAction.set('finish');
  }

  protected onCancelQueue(): void {
    if (this.isTerminal()) return;
    this.pendingConfirmAction.set('cancel');
  }

  protected dismissActionConfirm(): void {
    this.pendingConfirmAction.set(null);
  }

  protected confirmPendingAction(): void {
    const action = this.pendingConfirmAction();
    const currentQueue = this.facade.selectedQueue();
    if (!action || !currentQueue) return;

    this.pendingConfirmAction.set(null);
    if (action === 'finish') {
      this.updateQueueState(currentQueue, 'Finished', null);
    } else {
      this.updateQueueState(currentQueue, 'Cancelled', null);
    }
  }

  protected applyNotePreset(text: string | null): void {
    if (this.isTerminal()) return;
    this.noteForm.controls.note.setValue(text ?? '');
  }

  protected onSaveNote(): void {
    const currentQueue = this.facade.selectedQueue();
    if (!currentQueue || this.noteForm.invalid || this.isTerminal()) return;

    this.updateQueueState(currentQueue, currentQueue.status, currentQueue.delayMinutes);
  }

  protected onAddEntry(request: AddQueueEntryRequest): void {
    if (this.isTerminal()) return;

    this.facade.addEntry(this.queueId(), request, () => {
      this.showEntriesModal.set(false);
      this.showToast(this.i18n.t('personAddedToast'));
    });
  }

  protected onUpdateEntry(payload: UpdateEntryPayload): void {
    if (this.isTerminal()) return;

    this.facade.updateEntry(this.queueId(), payload.entryId, payload.request, () => {
      this.showToast(this.i18n.t('personUpdatedToast'));
    });
  }

  protected onDeleteEntry(entryId: number): void {
    if (this.isTerminal()) return;

    this.facade.deleteEntry(this.queueId(), entryId, () => {
      this.showToast(this.i18n.t('personRemovedToast'));
    });
  }

  protected copyPublicLink(): void {
    const url = `${window.location.origin}/q/${this.queueId()}`;
    void navigator.clipboard?.writeText(url);
    this.showToast(this.i18n.t('linkCopied'));
  }

  protected onOverdueDelay(minutes: number): void {
    const currentQueue = this.facade.selectedQueue();
    if (!currentQueue) return;
    this.updateQueueState(currentQueue, 'Delayed', minutes);
  }

  protected dismissOverdueAlert(): void {
    this.overdueDismissed.set(true);
  }

  protected dismissToast(): void {
    this.toastMessage.set(null);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  private updateQueueState(
    currentQueue: OrgQueue,
    status: QueueStatus,
    delayMinutes: number | null,
    afterSave?: () => void
  ): void {
    this.facade.updateState(
      this.queueId(),
      {
        currentTurn: currentQueue.currentTurn,
        status,
        note: this.noteForm.controls.note.value.trim() || null,
        delayMinutes
      },
      (updated) => {
        this.syncForm(updated);
        afterSave?.();
        this.showToast(this.i18n.t('changesSaved'));
      }
    );
  }

  private showToast(message: string): void {
    this.dismissToast();
    this.toastMessage.set(message);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 3000);
  }

  private syncForm(queue: OrgQueue): void {
    this.noteForm.setValue({ note: queue.note ?? '' });
    if (queue.delayMinutes) {
      this.delayMinutesControl.setValue(queue.delayMinutes);
    }
  }
}
