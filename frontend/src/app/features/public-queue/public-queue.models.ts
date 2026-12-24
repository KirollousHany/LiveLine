import { QueueStatus } from '../org/org-queue.models';

export interface PublicQueue {
  id: number;
  title: string;
  status: QueueStatus;
  hasStarted: boolean;
  currentTurn: number;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
  delayMinutes: number | null;
  estimatedMinutesPerTurn: number;
  turnEndsAtUtc: string | null;
  note: string | null;
  cancelledTurns: number[];
  updatedAtUtc: string;
}
