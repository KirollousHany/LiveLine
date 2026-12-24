using LiveLine.Application.DTOs;
using LiveLine.Domain.Entities;
using LiveLine.Domain.Enums;

namespace LiveLine.Application.Mappers;

/// <summary>
/// Explicit Static Mapper pattern: compile-time safe conversions from Domain entities to DTOs.
/// </summary>
public static class QueueMappings
{
    public static OrgQueueDto ToOrgDto(this Queue queue)
    {
        var entries = queue.Entries
            .OrderBy(e => e.TurnNumber)
            .Select(e => new QueueEntryDto(
                e.Id,
                e.TurnNumber,
                e.CustomerName,
                e.PhoneNumber,
                e.IsCancelled,
                AsUtc(e.CreatedAtUtc)))
            .ToList();

        var upcomingName = queue.Status switch
        {
            QueueStatus.NotStarted or QueueStatus.Delayed =>
                entries.FirstOrDefault(e => !e.IsCancelled)?.CustomerName,
            QueueStatus.InProgress =>
                entries.FirstOrDefault(e => !e.IsCancelled && e.TurnNumber > queue.CurrentTurn)?.CustomerName,
            _ => null
        };

        return new OrgQueueDto(
            queue.Id,
            queue.Title,
            queue.Category,
            queue.Status,
            queue.CurrentTurn,
            AsUtc(queue.ScheduledStartUtc),
            AsUtc(queue.ScheduledEndUtc),
            queue.DelayMinutes,
            queue.EstimatedMinutesPerTurn,
            AsUtc(queue.TurnEndsAtUtc),
            queue.Note,
            upcomingName,
            queue.GetMaxCapacity(),
            entries,
            AsUtc(queue.CreatedAtUtc),
            AsUtc(queue.UpdatedAtUtc));
    }

    public static PublicQueueDto ToPublicDto(this Queue queue) =>
        new(
            queue.Id,
            queue.Title,
            queue.Status,
            queue.Status != QueueStatus.NotStarted && queue.CurrentTurn > 0,
            queue.CurrentTurn,
            AsUtc(queue.ScheduledStartUtc),
            AsUtc(queue.ScheduledEndUtc),
            queue.DelayMinutes,
            queue.EstimatedMinutesPerTurn,
            AsUtc(queue.TurnEndsAtUtc),
            queue.Note,
            queue.GetCancelledTurns(),
            AsUtc(queue.UpdatedAtUtc));

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private static DateTime? AsUtc(DateTime? value) =>
        value.HasValue ? AsUtc(value.Value) : null;
}
