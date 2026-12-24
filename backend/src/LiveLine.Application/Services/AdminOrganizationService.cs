using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Infrastructure;
using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Application.Interfaces.Services;
using LiveLine.Domain.Entities;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Application.Services;

/// <summary>
/// Single Responsibility (SOLID - S): handles Admin CRUD and status toggling for Organizations.
/// </summary>
public sealed class AdminOrganizationService(
    IOrganizationRepository organizationRepository,
    IPasswordHasher passwordHasher) : IAdminOrganizationService
{
    public async Task<IReadOnlyList<OrganizationSummaryDto>> GetAllAsync(CancellationToken ct = default)
    {
        var orgs = await organizationRepository.GetAllAsync(ct);
        return orgs.Select(ToDto).ToList();
    }

    public async Task<OrganizationSummaryDto> CreateAsync(CreateOrganizationRequest request, CancellationToken ct = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await organizationRepository.ExistsByEmailAsync(normalizedEmail, ct))
            throw new DomainRuleException("An organization with this email already exists.");

        var tempOrg = new Organization(request.Name, normalizedEmail, "pending");
        var hash = passwordHasher.HashPassword(tempOrg, request.Password);
        var organization = new Organization(request.Name, normalizedEmail, hash);

        await organizationRepository.AddAsync(organization, ct);
        await organizationRepository.SaveChangesAsync(ct);

        return ToDto(organization);
    }

    public async Task<OrganizationSummaryDto> UpdateAsync(
        int id,
        UpdateOrganizationRequest request,
        CancellationToken ct = default)
    {
        var organization = await organizationRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Organization #{id} was not found.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await organizationRepository.ExistsByEmailExcludingIdAsync(normalizedEmail, id, ct))
            throw new DomainRuleException("Another organization already uses this email.");

        string? newHash = string.IsNullOrWhiteSpace(request.Password)
            ? null
            : passwordHasher.HashPassword(organization, request.Password);

        organization.UpdateDetails(request.Name, normalizedEmail, newHash);
        await organizationRepository.SaveChangesAsync(ct);

        return ToDto(organization);
    }

    public async Task<OrganizationSummaryDto> ToggleActiveAsync(int id, CancellationToken ct = default)
    {
        var organization = await organizationRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Organization #{id} was not found.");

        organization.ToggleActive();
        await organizationRepository.SaveChangesAsync(ct);

        return ToDto(organization);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var organization = await organizationRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Organization #{id} was not found.");

        organizationRepository.Delete(organization);
        await organizationRepository.SaveChangesAsync(ct);
    }

    private static OrganizationSummaryDto ToDto(Organization o) =>
        new(o.Id, o.Name, o.Email, o.IsActive, o.CreatedAtUtc);
}
