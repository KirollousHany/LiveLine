using System.ComponentModel.DataAnnotations;

namespace LiveLine.Infrastructure.Security;

/// <summary>
/// Options Pattern: binds Jwt settings and validates on startup so missing keys fail fast.
/// </summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required, MinLength(32)]
    public string Key { get; init; } = string.Empty;

    [Required]
    public string Issuer { get; init; } = string.Empty;

    [Required]
    public string Audience { get; init; } = string.Empty;

    [Range(5, 1440)]
    public int ExpirationMinutes { get; init; } = 480;
}
