namespace LiveLine.Application.Interfaces.Infrastructure;

public sealed record JwtResult(string Token, DateTime ExpiresAtUtc);

/// <summary>
/// Dependency Inversion (SOLID - D): Application depends on this interface, not JWT library details.
/// </summary>
public interface IJwtTokenGenerator
{
    JwtResult GenerateToken(int? organizationId, string email, string displayName, string role);
}
