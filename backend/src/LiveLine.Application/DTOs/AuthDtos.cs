using System.ComponentModel.DataAnnotations;

namespace LiveLine.Application.DTOs;

public sealed record LoginRequest(
    [Required, EmailAddress, MaxLength(160)] string Email,
    [Required, MinLength(6), MaxLength(100)] string Password);

public sealed record LoginResponse(
    string AccessToken,
    string Role,
    string DisplayName,
    DateTime ExpiresAtUtc);
