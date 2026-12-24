using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Infrastructure;
using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Application.Interfaces.Services;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Application.Services;

/// <summary>
/// Single Responsibility (SOLID - S): handles login and role-based JWT issuance only.
/// </summary>
public sealed class AuthService(
    IOrganizationRepository organizationRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenGenerator jwtTokenGenerator,
    IAdminCredentialValidator adminCredentialValidator) : IAuthService
{
    public async Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        if (adminCredentialValidator.IsValidAdmin(normalizedEmail, request.Password))
        {
            var adminJwt = jwtTokenGenerator.GenerateToken(null, normalizedEmail, "LiveLine Admin", "Admin");
            return new LoginResponse(adminJwt.Token, "Admin", "LiveLine Admin", adminJwt.ExpiresAtUtc);
        }

        var org = await organizationRepository.GetByEmailAsync(normalizedEmail, ct)
            ?? throw new UnauthorizedLoginException();

        if (!org.IsActive)
            throw new ForbiddenQueueAccessException("This organization account is paused. Please contact administration.");

        if (!passwordHasher.VerifyPassword(org, org.PasswordHash, request.Password))
            throw new UnauthorizedLoginException();

        var orgJwt = jwtTokenGenerator.GenerateToken(org.Id, org.Email, org.Name, "Organization");
        return new LoginResponse(orgJwt.Token, "Organization", org.Name, orgJwt.ExpiresAtUtc);
    }
}
