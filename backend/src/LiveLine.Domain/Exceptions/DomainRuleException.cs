namespace LiveLine.Domain.Exceptions;

/// <summary>
/// Thrown when a domain business rule is violated (maps to HTTP 400 Bad Request).
/// </summary>
public sealed class DomainRuleException(string message) : Exception(message);
