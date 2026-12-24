using Microsoft.AspNetCore.Mvc;

namespace LiveLine.Api.Controllers;

/// <summary>
/// Thin controller: exposes health-check endpoint only with zero business logic.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() =>
        Ok(new { status = "Healthy", service = "LiveLine.Api", utcNow = DateTime.UtcNow });
}
