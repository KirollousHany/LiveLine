using LiveLine.Domain.Entities;

namespace LiveLine.Application.Interfaces.Infrastructure;

/// <summary>
/// Abstracts password hashing away from Application services.
/// </summary>
public interface IPasswordHasher
{
    string HashPassword(Organization organization, string rawPassword);
    bool VerifyPassword(Organization organization, string hashedPassword, string providedPassword);
}
