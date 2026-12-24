namespace LiveLine.Domain.Exceptions;

/// <summary>
/// Thrown when login credentials are invalid (maps to HTTP 401 Unauthorized).
/// </summary>
public sealed class UnauthorizedLoginException(string message = "Invalid email or password.")
    : Exception(message);
