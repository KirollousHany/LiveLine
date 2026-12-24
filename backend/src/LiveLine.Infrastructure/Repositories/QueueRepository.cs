using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Domain.Entities;
using LiveLine.Domain.Enums;
using LiveLine.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace LiveLine.Infrastructure.Repositories;

/// <summary>
/// Specific Repository Pattern: all SQL Server queries for Queues and QueueEntries live here.
/// </summary>
public sealed class QueueRepository(LiveLineDbContext db) : IQueueRepository
{
    public async Task<Queue?> GetByIdAsync(int id, CancellationToken ct = default) =>
        await db.Queues
            .Include(q => q.Entries.OrderBy(e => e.TurnNumber))
            .FirstOrDefaultAsync(q => q.Id == id, ct);

    public async Task<Queue?> GetByIdReadOnlyAsync(int id, CancellationToken ct = default) =>
        await db.Queues
            .AsNoTracking()
            .Include(q => q.Entries.OrderBy(e => e.TurnNumber))
            .FirstOrDefaultAsync(q => q.Id == id, ct);

    public async Task<IReadOnlyList<Queue>> GetActiveByOrganizationIdAsync(int organizationId, CancellationToken ct = default) =>
        await db.Queues
            .AsNoTracking()
            .Include(q => q.Entries.OrderBy(e => e.TurnNumber))
            .Where(q => q.OrganizationId == organizationId
                     && q.Status != QueueStatus.Finished
                     && q.Status != QueueStatus.Cancelled)
            .OrderByDescending(q => q.CreatedAtUtc)
            .ToListAsync(ct);

    public async Task AddAsync(Queue queue, CancellationToken ct = default) =>
        await db.Queues.AddAsync(queue, ct);

    public async Task AddEntryAsync(QueueEntry entry, CancellationToken ct = default) =>
        await db.QueueEntries.AddAsync(entry, ct);

    public void RemoveEntry(QueueEntry entry) =>
        db.QueueEntries.Remove(entry);

    public async Task SaveChangesAsync(CancellationToken ct = default) =>
        await db.SaveChangesAsync(ct);
}
