using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Domain.Entities;
using LiveLine.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace LiveLine.Infrastructure.Repositories;

/// <summary>
/// Specific Repository Pattern: all SQL Server queries for Organizations live here.
/// </summary>
public sealed class OrganizationRepository(LiveLineDbContext db) : IOrganizationRepository
{
    public async Task<Organization?> GetByIdAsync(int id, CancellationToken ct = default) =>
        await db.Organizations.FirstOrDefaultAsync(o => o.Id == id, ct);

    public async Task<Organization?> GetByEmailAsync(string normalizedEmail, CancellationToken ct = default) =>
        await db.Organizations
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Email == normalizedEmail, ct);

    public async Task<bool> ExistsByEmailAsync(string normalizedEmail, CancellationToken ct = default) =>
        await db.Organizations
            .AnyAsync(o => o.Email == normalizedEmail, ct);

    public async Task<bool> ExistsByEmailExcludingIdAsync(string normalizedEmail, int excludeId, CancellationToken ct = default) =>
        await db.Organizations
            .AnyAsync(o => o.Email == normalizedEmail && o.Id != excludeId, ct);

    public async Task<IReadOnlyList<Organization>> GetAllAsync(CancellationToken ct = default) =>
        await db.Organizations
            .AsNoTracking()
            .OrderByDescending(o => o.CreatedAtUtc)
            .ToListAsync(ct);

    public async Task AddAsync(Organization organization, CancellationToken ct = default) =>
        await db.Organizations.AddAsync(organization, ct);

    public void Delete(Organization organization) =>
        db.Organizations.Remove(organization);

    public async Task SaveChangesAsync(CancellationToken ct = default) =>
        await db.SaveChangesAsync(ct);
}
