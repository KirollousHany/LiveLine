using System.ComponentModel.DataAnnotations;
using LiveLine.Domain.Enums;

namespace LiveLine.Application.DTOs;

public sealed record QueueEntryDto(
    int Id,
    int TurnNumber,
    string CustomerName,
    string PhoneNumber,
    bool IsCancelled,
    DateTime CreatedAtUtc);

public sealed record AddQueueEntryRequest(
    [Required, MaxLength(120)] string CustomerName,
    [Required, RegularExpression(@"^01[0125]\d{8}$", ErrorMessage = "Invalid Egyptian mobile number.")] string PhoneNumber);

public sealed record OrgQueueDto(
    int Id,
    string Title,
    QueueCategory Category,
    QueueStatus Status,
    int CurrentTurn,
    DateTime? ScheduledStartUtc,
    DateTime? ScheduledEndUtc,
    int? DelayMinutes,
    int EstimatedMinutesPerTurn,
    DateTime? TurnEndsAtUtc,
    string? Note,
    string? UpcomingCustomerName,
    int? MaxCapacity,
    IReadOnlyList<QueueEntryDto> Entries,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

public sealed record CreateQueueRequest(
    [Required, MaxLength(120)] string Title,
    QueueCategory Category,
    [Required] DateTime ScheduledStartUtc,
    DateTime? ScheduledEndUtc,
    [Range(1, 180)] int EstimatedMinutesPerTurn,
    [MaxLength(280)] string? Note);

public sealed record AdvanceTurnRequest(
    [Range(-1, 1)] int Step);

public sealed record ExtendTurnRequest(
    [Range(1, 60)] int ExtraMinutes = 5);

public sealed record UpdateQueueStateRequest(
    [Range(0, int.MaxValue)] int CurrentTurn,
    QueueStatus Status,
    [MaxLength(280)] string? Note,
    [Range(1, 720)] int? DelayMinutes = null);
