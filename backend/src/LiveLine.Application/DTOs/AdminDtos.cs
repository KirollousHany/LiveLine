using System.ComponentModel.DataAnnotations;

namespace LiveLine.Application.DTOs;

public sealed record CreateOrganizationRequest(
    [Required, MaxLength(120)] string Name,
    [Required, EmailAddress, MaxLength(160)] string Email,
    [Required, MinLength(6), MaxLength(100)] string Password);

public sealed record UpdateOrganizationRequest(
    [Required, MaxLength(120)] string Name,
    [Required, EmailAddress, MaxLength(160)] string Email,
    [MinLength(6), MaxLength(100)] string? Password);

public sealed record OrganizationSummaryDto(
    int Id,
    string Name,
    string Email,
    bool IsActive,
    DateTime CreatedAtUtc);
