using LiveLine.Domain.Exceptions;

namespace LiveLine.Domain.Entities;

/// <summary>
/// Represents a service organization (clinic, bank, salon, etc.) that owns and manages queues.
/// </summary>
public sealed class Organization
{
    private readonly List<Queue> _queues = [];

    private Organization() { } // Required by EF Core

    public Organization(string name, string email, string passwordHash)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainRuleException("Organization name is required.");

        if (string.IsNullOrWhiteSpace(email))
            throw new DomainRuleException("Organization email is required.");

        if (string.IsNullOrWhiteSpace(passwordHash))
            throw new DomainRuleException("Password hash is required.");

        Name = name.Trim();
        Email = email.Trim().ToLowerInvariant();
        PasswordHash = passwordHash;
        IsActive = true;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public int Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public bool IsActive { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    public IReadOnlyCollection<Queue> Queues => _queues.AsReadOnly();

    public void UpdateDetails(string name, string email, string? newPasswordHash = null)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainRuleException("Organization name is required.");

        if (string.IsNullOrWhiteSpace(email))
            throw new DomainRuleException("Organization email is required.");

        Name = name.Trim();
        Email = email.Trim().ToLowerInvariant();

        if (!string.IsNullOrWhiteSpace(newPasswordHash))
            PasswordHash = newPasswordHash;
    }

    public void ToggleActive() => IsActive = !IsActive;
}
