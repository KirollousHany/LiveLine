using LiveLine.Domain.Enums;

namespace LiveLine.Application.DTOs;

/// <summary>
/// Minimal, privacy-safe DTO for public queue lookups (omits OrganizationId and internal fields).
/// </summary>
public sealed record PublicQueueDto(
    int Id,
    string Title,
    QueueStatus Status,
    bool HasStarted,
    int CurrentTurn,
    DateTime? ScheduledStartUtc,
    DateTime? ScheduledEndUtc,
    int? DelayMinutes,
    int EstimatedMinutesPerTurn,
    DateTime? TurnEndsAtUtc,
    string? Note,
    IReadOnlyList<int> CancelledTurns,
    DateTime UpdatedAtUtc);
