using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Infrastructure;
using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Application.Interfaces.Services;
using LiveLine.Application.Mappers;
using LiveLine.Domain.Entities;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Application.Services;

/// <summary>
/// Single Responsibility (SOLID - S): handles organization queue workflows, ownership checks, and live notifications.
/// </summary>
public sealed class OrgQueueService(
    IQueueRepository queueRepository,
    IQueueNotifier queueNotifier) : IOrgQueueService
{
    public async Task<IReadOnlyList<OrgQueueDto>> GetActiveQueuesAsync(int organizationId, CancellationToken ct = default)
    {
        var queues = await queueRepository.GetActiveByOrganizationIdAsync(organizationId, ct);
        return queues.Select(q => q.ToOrgDto()).ToList();
    }

    public async Task<OrgQueueDto> GetQueueByIdAsync(int organizationId, int queueId, CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdReadOnlyAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        return queue.ToOrgDto();
    }

    public async Task<OrgQueueDto> CreateQueueAsync(
        int organizationId,
        CreateQueueRequest request,
        CancellationToken ct = default)
    {
        var queue = new Queue(
            organizationId,
            request.Title,
            request.Category,
            request.ScheduledStartUtc,
            request.Note,
            request.EstimatedMinutesPerTurn,
            request.ScheduledEndUtc);

        await queueRepository.AddAsync(queue, ct);
        await queueRepository.SaveChangesAsync(ct);

        return queue.ToOrgDto();
    }

    public async Task<OrgQueueDto> AdvanceTurnAsync(
        int organizationId,
        int queueId,
        AdvanceTurnRequest request,
        CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        queue.AdvanceTurn(request.Step);
        await queueRepository.SaveChangesAsync(ct);
        await queueNotifier.NotifyQueueUpdatedAsync(queue.ToPublicDto(), ct);

        return queue.ToOrgDto();
    }

    public async Task<OrgQueueDto> ExtendTurnAsync(
        int organizationId,
        int queueId,
        ExtendTurnRequest request,
        CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        queue.ExtendCurrentTurn(request.ExtraMinutes);
        await queueRepository.SaveChangesAsync(ct);
        await queueNotifier.NotifyQueueUpdatedAsync(queue.ToPublicDto(), ct);

        return queue.ToOrgDto();
    }

    public async Task<OrgQueueDto> UpdateStateAsync(
        int organizationId,
        int queueId,
        UpdateQueueStateRequest request,
        CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        queue.UpdateState(request.CurrentTurn, request.Status, request.Note, request.DelayMinutes);
        await queueRepository.SaveChangesAsync(ct);
        await queueNotifier.NotifyQueueUpdatedAsync(queue.ToPublicDto(), ct);

        return queue.ToOrgDto();
    }

    public async Task<OrgQueueDto> AddEntryAsync(
        int organizationId,
        int queueId,
        AddQueueEntryRequest request,
        CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        if (queue.IsTerminal)
            throw new DomainRuleException($"Cannot add people to a {queue.Status} queue.");

        var maxEntryTurn = queue.Entries.Count > 0 ? queue.Entries.Max(e => e.TurnNumber) : 0;
        var nextTurn = Math.Max(maxEntryTurn, queue.CurrentTurn) + 1;

        var entry = new QueueEntry(queue.Id, nextTurn, request.CustomerName, request.PhoneNumber);
        await queueRepository.AddEntryAsync(entry, ct);
        await queueRepository.SaveChangesAsync(ct);

        var updated = await queueRepository.GetByIdReadOnlyAsync(queueId, ct) ?? queue;
        return updated.ToOrgDto();
    }

    public async Task<OrgQueueDto> UpdateEntryAsync(
        int organizationId,
        int queueId,
        int entryId,
        AddQueueEntryRequest request,
        CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        if (queue.IsTerminal)
            throw new DomainRuleException($"Cannot edit people in a {queue.Status} queue.");

        var entry = queue.Entries.FirstOrDefault(e => e.Id == entryId)
            ?? throw new NotFoundException($"Person #{entryId} was not found in this queue.");

        entry.UpdateDetails(request.CustomerName, request.PhoneNumber);
        await queueRepository.SaveChangesAsync(ct);

        var updated = await queueRepository.GetByIdReadOnlyAsync(queueId, ct) ?? queue;
        return updated.ToOrgDto();
    }

    public async Task<OrgQueueDto> DeleteEntryAsync(
        int organizationId,
        int queueId,
        int entryId,
        CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        EnsureOwnership(queue, organizationId);
        if (queue.IsTerminal)
            throw new DomainRuleException($"Cannot remove people from a {queue.Status} queue.");

        var entry = queue.Entries.FirstOrDefault(e => e.Id == entryId)
            ?? throw new NotFoundException($"Person #{entryId} was not found in this queue.");

        if (entry.TurnNumber <= queue.CurrentTurn)
            throw new DomainRuleException("Cannot cancel a person whose turn has already started or passed.");

        // Soft-cancel instead of shifting turns so other visitors' ticket numbers stay valid
        entry.Cancel();
        await queueRepository.SaveChangesAsync(ct);
        await queueNotifier.NotifyQueueUpdatedAsync(queue.ToPublicDto(), ct);

        var updated = await queueRepository.GetByIdReadOnlyAsync(queueId, ct) ?? queue;
        return updated.ToOrgDto();
    }

    private static void EnsureOwnership(Queue queue, int organizationId)
    {
        if (queue.OrganizationId != organizationId)
            throw new ForbiddenQueueAccessException();
    }
}
