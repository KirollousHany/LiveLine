import { DOCUMENT, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslationService } from '../../core/i18n/translation.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { PublicQueueFacade } from './public-queue.facade';

@Component({
  selector: 'll-public-queue',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, StatusBadgeComponent, DatePipe],
  templateUrl: './public-queue.component.html'
})
export class PublicQueueComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  protected readonly i18n = inject(TranslationService);
  protected readonly facade = inject(PublicQueueFacade);

  protected readonly queueId = signal<number>(0);
  protected readonly myTurnControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^[1-9]\d*$/)]
  });

  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private readonly onVisibilityChange = (): void => {
    if (this.document.visibilityState === 'visible' && this.queueId() > 0) {
      this.facade.loadQueue(this.queueId());
      this.facade.startLiveSync(this.queueId());
    }
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.queueId.set(id);
    if (this.facade.queue()?.id !== id) {
      this.facade.loadQueue(id);
    }
    this.facade.startLiveSync(id);

    const saved = this.facade.myTurn();
    if (saved !== null) {
      this.myTurnControl.setValue(String(saved));
    }

    this.tickInterval = setInterval(() => this.facade.tickNow(), 1000);
    this.document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  ngOnDestroy(): void {
    if (this.tickInterval) clearInterval(this.tickInterval);
    this.document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.facade.stopLiveSync(this.queueId());
  }

  protected onSaveMyTurn(): void {
    if (this.myTurnControl.invalid) return;
    this.facade.setMyTurn(this.queueId(), Number(this.myTurnControl.value));
  }

  protected onClearMyTurn(): void {
    this.facade.clearMyTurn(this.queueId());
    this.myTurnControl.setValue('');
  }

  protected onRefresh(): void {
    this.facade.loadQueue(this.queueId());
    this.facade.startLiveSync(this.queueId());
  }
}
