namespace LiveLine.Domain.Exceptions;

/// <summary>
/// Thrown when a requested entity does not exist (maps to HTTP 404 Not Found).
/// </summary>
public sealed class NotFoundException(string message) : Exception(message);
