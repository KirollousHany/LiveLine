using LiveLine.Application.Interfaces.Infrastructure;
using LiveLine.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace LiveLine.Infrastructure.Security;

public sealed class PasswordHasherService : IPasswordHasher
{
    private readonly PasswordHasher<Organization> _hasher = new();

    public string HashPassword(Organization organization, string rawPassword) =>
        _hasher.HashPassword(organization, rawPassword);

    public bool VerifyPassword(Organization organization, string hashedPassword, string providedPassword) =>
        _hasher.VerifyHashedPassword(organization, hashedPassword, providedPassword) != PasswordVerificationResult.Failed;
}
