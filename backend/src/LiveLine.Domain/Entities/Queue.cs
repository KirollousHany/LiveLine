using LiveLine.Domain.Enums;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Domain.Entities;

/// <summary>
/// Rich Domain Entity with State Transition Guard pattern:
/// encapsulates turn, status, note, and turn countdown timer rules.
/// </summary>
public sealed class Queue
{
    private readonly List<QueueEntry> _entries = [];

    private static readonly Dictionary<QueueStatus, QueueStatus[]> AllowedTransitions = new()
    {
        [QueueStatus.NotStarted] = [QueueStatus.NotStarted, QueueStatus.InProgress, QueueStatus.Delayed, QueueStatus.Cancelled],
        [QueueStatus.InProgress] = [QueueStatus.InProgress, QueueStatus.Finished, QueueStatus.Cancelled],
        [QueueStatus.Delayed]    = [QueueStatus.Delayed, QueueStatus.InProgress, QueueStatus.Finished, QueueStatus.Cancelled],
        [QueueStatus.Finished]   = [],
        [QueueStatus.Cancelled]  = []
    };

    private Queue() { } // Required by EF Core

    public Queue(
        int organizationId,
        string title,
        QueueCategory category,
        DateTime? scheduledStartUtc = null,
        string? note = null,
        int estimatedMinutesPerTurn = 10,
        DateTime? scheduledEndUtc = null)
    {
        if (organizationId <= 0)
            throw new DomainRuleException("Valid organization ID is required.");

        if (string.IsNullOrWhiteSpace(title))
            throw new DomainRuleException("Queue title is required.");

        if (estimatedMinutesPerTurn is < 1 or > 180)
            throw new DomainRuleException("Estimated duration per turn must be between 1 and 180 minutes.");

        if (scheduledEndUtc.HasValue && scheduledStartUtc.HasValue && scheduledEndUtc.Value <= scheduledStartUtc.Value)
            throw new DomainRuleException("End time must be after start time.");

        var normalizedTitle = title.Trim();
        if (normalizedTitle.Length > 120)
            throw new DomainRuleException("Queue title cannot exceed 120 characters.");

        var normalizedNote = NormalizeNote(note);

        OrganizationId = organizationId;
        Title = normalizedTitle;
        Category = category;
        Status = QueueStatus.NotStarted;
        CurrentTurn = 0;
        ScheduledStartUtc = scheduledStartUtc;
        ScheduledEndUtc = scheduledEndUtc;
        EstimatedMinutesPerTurn = estimatedMinutesPerTurn;
        Note = normalizedNote;
        CreatedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }

    public int Id { get; private set; }
    public int OrganizationId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public QueueCategory Category { get; private set; }
    public QueueStatus Status { get; private set; }
    public int CurrentTurn { get; private set; }
    public DateTime? ScheduledStartUtc { get; private set; }
    public DateTime? ScheduledEndUtc { get; private set; }
    public int? DelayMinutes { get; private set; }
    public int EstimatedMinutesPerTurn { get; private set; }
    public DateTime? TurnEndsAtUtc { get; private set; }
    public string? Note { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }
    public DateTime UpdatedAtUtc { get; private set; }

    public Organization? Organization { get; private set; }
    public IReadOnlyCollection<QueueEntry> Entries => _entries.AsReadOnly();

    public bool IsTerminal => Status is QueueStatus.Finished or QueueStatus.Cancelled;

    /// <summary>
    /// Returns the maximum number of people that fit between ScheduledStartUtc and ScheduledEndUtc, or null if unlimited.
    /// </summary>
    public int? GetMaxCapacity()
    {
        if (!ScheduledStartUtc.HasValue || !ScheduledEndUtc.HasValue)
            return null;

        var effectiveStart = Status == QueueStatus.Delayed && DelayMinutes.HasValue
            ? ScheduledStartUtc.Value.AddMinutes(DelayMinutes.Value)
            : ScheduledStartUtc.Value;

        var totalMinutes = (ScheduledEndUtc.Value - effectiveStart).TotalMinutes;
        if (totalMinutes <= 0)
            return 0;

        return (int)Math.Floor(totalMinutes / EstimatedMinutesPerTurn);
    }

    public IReadOnlyList<int> GetCancelledTurns() =>
        _entries.Where(e => e.IsCancelled).Select(e => e.TurnNumber).OrderBy(t => t).ToList();

    /// <summary>
    /// Steps the current turn by +1 or -1 and resets the countdown timer for the new turn.
    /// </summary>
    public void AdvanceTurn(int step)
    {
        if (step is not (1 or -1))
            throw new DomainRuleException("Turn step must be +1 or -1.");

        if (IsTerminal)
            throw new DomainRuleException($"Cannot change turns on a {Status} queue.");

        var nextTurn = CurrentTurn + step;
        if (nextTurn < 0)
            throw new DomainRuleException("Current turn cannot be negative.");

        // Skip cancelled ticket numbers automatically so fixed turn numbers stay intact
        if (step == 1)
        {
            while (_entries.Any(e => e.TurnNumber == nextTurn && e.IsCancelled))
            {
                nextTurn++;
            }
        }

        CurrentTurn = nextTurn;

        if (step == 1 && Status is QueueStatus.NotStarted or QueueStatus.Delayed)
        {
            Status = QueueStatus.InProgress;
            DelayMinutes = null;
        }

        TurnEndsAtUtc = Status == QueueStatus.InProgress && CurrentTurn > 0
            ? DateTime.UtcNow.AddMinutes(EstimatedMinutesPerTurn)
            : null;

        UpdatedAtUtc = DateTime.UtcNow;
    }

    /// <summary>
    /// Adds extra minutes (default 5) when the current person is still inside.
    /// </summary>
    public void ExtendCurrentTurn(int extraMinutes = 5)
    {
        if (extraMinutes is < 1 or > 60)
            throw new DomainRuleException("Extension must be between 1 and 60 minutes.");

        if (Status != QueueStatus.InProgress || CurrentTurn <= 0)
            throw new DomainRuleException("Turn timer can only be extended while a turn is active.");

        var baseTime = TurnEndsAtUtc.HasValue && TurnEndsAtUtc.Value > DateTime.UtcNow
            ? TurnEndsAtUtc.Value
            : DateTime.UtcNow;

        TurnEndsAtUtc = baseTime.AddMinutes(extraMinutes);
        UpdatedAtUtc = DateTime.UtcNow;
    }

    /// <summary>
    /// Updates turn, status, optional delay minutes, and optional note while enforcing state transition rules.
    /// </summary>
    public void UpdateState(int newTurn, QueueStatus newStatus, string? note, int? delayMinutes = null)
    {
        if (newTurn < 0)
            throw new DomainRuleException("Current turn cannot be negative.");

        if (!AllowedTransitions[Status].Contains(newStatus))
            throw new DomainRuleException($"Cannot change queue status from {Status} to {newStatus}.");

        if (delayMinutes is < 1 or > 720)
            throw new DomainRuleException("Delay minutes must be between 1 and 720.");

        CurrentTurn = newTurn;
        Status = newStatus;
        DelayMinutes = newStatus == QueueStatus.Delayed ? delayMinutes : null;
        Note = NormalizeNote(note);

        if (newStatus == QueueStatus.InProgress && newTurn > 0 && TurnEndsAtUtc is null)
        {
            TurnEndsAtUtc = DateTime.UtcNow.AddMinutes(EstimatedMinutesPerTurn);
        }
        else if (newStatus is QueueStatus.Finished or QueueStatus.Cancelled or QueueStatus.Delayed)
        {
            TurnEndsAtUtc = null;
        }

        UpdatedAtUtc = DateTime.UtcNow;
    }

    private static string? NormalizeNote(string? note)
    {
        if (string.IsNullOrWhiteSpace(note))
            return null;

        var trimmed = note.Trim();
        if (trimmed.Length > 280)
            throw new DomainRuleException("Note cannot exceed 280 characters.");

        return trimmed;
    }
}
