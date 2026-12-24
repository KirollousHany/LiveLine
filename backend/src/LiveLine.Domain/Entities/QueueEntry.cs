using System.Text.RegularExpressions;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Domain.Entities;

/// <summary>
/// Represents a person registered in an organization's queue with a fixed sequential turn number.
/// </summary>
public sealed partial class QueueEntry
{
    [GeneratedRegex(@"^01[0125]\d{8}$")]
    private static partial Regex EgyptianPhoneRegex();

    private QueueEntry() { } // Required by EF Core

    public QueueEntry(int queueId, int turnNumber, string customerName, string phoneNumber)
    {
        if (queueId <= 0)
            throw new DomainRuleException("Valid queue ID is required.");

        if (turnNumber <= 0)
            throw new DomainRuleException("Turn number must be greater than zero.");

        QueueId = queueId;
        TurnNumber = turnNumber;
        UpdateDetails(customerName, phoneNumber);
        IsCancelled = false;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public int Id { get; private set; }
    public int QueueId { get; private set; }
    public int TurnNumber { get; private set; }
    public string CustomerName { get; private set; } = string.Empty;
    public string PhoneNumber { get; private set; } = string.Empty;
    public bool IsCancelled { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    public Queue? Queue { get; private set; }

    public void UpdateDetails(string customerName, string phoneNumber)
    {
        if (string.IsNullOrWhiteSpace(customerName))
            throw new DomainRuleException("Customer name is required.");

        if (string.IsNullOrWhiteSpace(phoneNumber))
            throw new DomainRuleException("Phone number is required.");

        var name = customerName.Trim();
        var phone = phoneNumber.Trim();

        if (name.Length > 120)
            throw new DomainRuleException("Customer name cannot exceed 120 characters.");

        if (!EgyptianPhoneRegex().IsMatch(phone))
            throw new DomainRuleException("Please enter a valid Egyptian mobile number (11 digits starting with 010, 011, 012, or 015).");

        CustomerName = name;
        PhoneNumber = phone;
    }

    public void Cancel() => IsCancelled = true;
}
