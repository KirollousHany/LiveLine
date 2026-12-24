using LiveLine.Application.DTOs;

namespace LiveLine.Application.Interfaces.Services;

public interface IAdminOrganizationService
{
    Task<IReadOnlyList<OrganizationSummaryDto>> GetAllAsync(CancellationToken ct = default);
    Task<OrganizationSummaryDto> CreateAsync(CreateOrganizationRequest request, CancellationToken ct = default);
    Task<OrganizationSummaryDto> UpdateAsync(int id, UpdateOrganizationRequest request, CancellationToken ct = default);
    Task<OrganizationSummaryDto> ToggleActiveAsync(int id, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}
