using LiveLine.Domain.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace LiveLine.Api.Middleware;

/// <summary>
/// Middleware / Chain-of-Responsibility pattern: catches domain and unhandled exceptions
/// in one place and converts them to RFC 7807 ProblemDetails so controllers stay clean.
/// </summary>
public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (statusCode, title, detail) = exception switch
        {
            DomainRuleException ex => (StatusCodes.Status400BadRequest, "Business rule violation", ex.Message),
            UnauthorizedLoginException ex => (StatusCodes.Status401Unauthorized, "Unauthorized", ex.Message),
            ForbiddenQueueAccessException ex => (StatusCodes.Status403Forbidden, "Forbidden", ex.Message),
            NotFoundException ex => (StatusCodes.Status404NotFound, "Not found", ex.Message),
            _ => (StatusCodes.Status500InternalServerError, "Server error", "An unexpected error occurred.")
        };

        if (statusCode == StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception on {Path}", httpContext.Request.Path);
        }

        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = httpContext.Request.Path
        };

        httpContext.Response.StatusCode = statusCode;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }
}
