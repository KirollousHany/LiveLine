using LiveLine.Domain.Entities;

namespace LiveLine.Application.Interfaces.Repositories;

/// <summary>
/// Specific Repository Pattern: abstracts all Queue database queries away from Application services.
/// </summary>
public interface IQueueRepository
{
    Task<Queue?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Queue?> GetByIdReadOnlyAsync(int id, CancellationToken ct = default);
    Task<IReadOnlyList<Queue>> GetActiveByOrganizationIdAsync(int organizationId, CancellationToken ct = default);
    Task AddAsync(Queue queue, CancellationToken ct = default);
    Task AddEntryAsync(QueueEntry entry, CancellationToken ct = default);
    void RemoveEntry(QueueEntry entry);
    Task SaveChangesAsync(CancellationToken ct = default);
}
