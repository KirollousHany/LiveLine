using LiveLine.Domain.Entities;

namespace LiveLine.Application.Interfaces.Repositories;

/// <summary>
/// Specific Repository Pattern: abstracts all Organization database queries away from Application services.
/// </summary>
public interface IOrganizationRepository
{
    Task<Organization?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Organization?> GetByEmailAsync(string normalizedEmail, CancellationToken ct = default);
    Task<bool> ExistsByEmailAsync(string normalizedEmail, CancellationToken ct = default);
    Task<bool> ExistsByEmailExcludingIdAsync(string normalizedEmail, int excludeId, CancellationToken ct = default);
    Task<IReadOnlyList<Organization>> GetAllAsync(CancellationToken ct = default);
    Task AddAsync(Organization organization, CancellationToken ct = default);
    void Delete(Organization organization);
    Task SaveChangesAsync(CancellationToken ct = default);
}
