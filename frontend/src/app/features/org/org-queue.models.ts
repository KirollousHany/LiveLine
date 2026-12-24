import { TranslationKey } from '../../core/i18n/translations';

export type QueueStatus = 'NotStarted' | 'InProgress' | 'Delayed' | 'Cancelled' | 'Finished';

export type QueueCategory =
  | 'Clinic'
  | 'Bank'
  | 'Salon'
  | 'Pharmacy'
  | 'Government'
  | 'Workshop'
  | 'University'
  | 'Other';

export const QUEUE_CATEGORIES: ReadonlyArray<{ value: QueueCategory; labelKey: TranslationKey }> = [
  { value: 'Clinic', labelKey: 'catClinic' },
  { value: 'Bank', labelKey: 'catBank' },
  { value: 'Salon', labelKey: 'catSalon' },
  { value: 'Pharmacy', labelKey: 'catPharmacy' },
  { value: 'Government', labelKey: 'catGovernment' },
  { value: 'Workshop', labelKey: 'catWorkshop' },
  { value: 'University', labelKey: 'catUniversity' },
  { value: 'Other', labelKey: 'catOther' }
];

export const QUEUE_STATUSES: ReadonlyArray<{ value: QueueStatus; labelKey: TranslationKey }> = [
  { value: 'NotStarted', labelKey: 'statusNotStarted' },
  { value: 'InProgress', labelKey: 'statusInProgress' },
  { value: 'Delayed', labelKey: 'statusDelayed' },
  { value: 'Finished', labelKey: 'statusFinished' },
  { value: 'Cancelled', labelKey: 'statusCancelled' }
];

export interface QueueEntry {
  id: number;
  turnNumber: number;
  customerName: string;
  phoneNumber: string;
  isCancelled: boolean;
  createdAtUtc: string;
}

export interface AddQueueEntryRequest {
  customerName: string;
  phoneNumber: string;
}

export interface OrgQueue {
  id: number;
  title: string;
  category: QueueCategory;
  status: QueueStatus;
  currentTurn: number;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
  delayMinutes: number | null;
  estimatedMinutesPerTurn: number;
  turnEndsAtUtc: string | null;
  note: string | null;
  upcomingCustomerName: string | null;
  maxCapacity: number | null;
  entries: QueueEntry[];
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface CreateQueueRequest {
  title: string;
  category: QueueCategory;
  scheduledStartUtc: string;
  scheduledEndUtc: string | null;
  estimatedMinutesPerTurn: number;
  note: string | null;
}

export interface AdvanceTurnRequest {
  step: 1 | -1;
}

export interface UpdateQueueStateRequest {
  currentTurn: number;
  status: QueueStatus;
  note: string | null;
  delayMinutes: number | null;
}

/**
 * Returns true when a NotStarted or Delayed queue is past its effective start time by at least graceMinutes.
 */
export function isQueueStartOverdue(queue: OrgQueue, nowMs: number, graceMinutes = 5): boolean {
  if ((queue.status !== 'NotStarted' && queue.status !== 'Delayed') || !queue.scheduledStartUtc) {
    return false;
  }

  const baseStartMs = new Date(queue.scheduledStartUtc).getTime();
  if (Number.isNaN(baseStartMs)) {
    return false;
  }

  const delayMs =
    queue.status === 'Delayed' && queue.delayMinutes && queue.delayMinutes > 0
      ? queue.delayMinutes * 60_000
      : 0;

  return baseStartMs + delayMs + graceMinutes * 60_000 <= nowMs;
}
