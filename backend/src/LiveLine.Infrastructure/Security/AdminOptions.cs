using System.ComponentModel.DataAnnotations;

namespace LiveLine.Infrastructure.Security;

/// <summary>
/// Options Pattern: stores Super Admin credentials from config/env vars.
/// </summary>
public sealed class AdminOptions
{
    public const string SectionName = "Admin";

    [Required, EmailAddress]
    public string Email { get; init; } = string.Empty;

    [Required, MinLength(6)]
    public string Password { get; init; } = string.Empty;
}
