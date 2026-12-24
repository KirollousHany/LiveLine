using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LiveLine.Api.Controllers;

/// <summary>
/// Thin controller: endpoints only, zero business logic.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public sealed class AuthController(IAuthService authService) : ControllerBase
{
    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<LoginResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken ct) =>
        Ok(await authService.LoginAsync(request, ct));
}
