namespace LiveLine.Domain.Exceptions;

/// <summary>
/// Thrown when an organization tries to access or modify a queue it does not own (maps to HTTP 403 Forbidden).
/// </summary>
public sealed class ForbiddenQueueAccessException(string message = "You do not have permission to manage this queue.")
    : Exception(message);
