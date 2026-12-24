namespace LiveLine.Domain.Enums;

/// <summary>
/// Lifecycle states of a live queue.
/// </summary>
public enum QueueStatus
{
    NotStarted = 0,
    InProgress = 1,
    Delayed = 2,
    Cancelled = 3,
    Finished = 4
}
