using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LiveLine.Api.Controllers;

/// <summary>
/// Thin controller: public rate-limited queue lookup endpoint only.
/// </summary>
[ApiController]
[Route("api/public/queues")]
[AllowAnonymous]
public sealed class PublicQueuesController(IPublicQueueService publicQueueService) : ControllerBase
{
    [HttpGet("{id:int}")]
    [EnableRateLimiting("public-queue")]
    public async Task<ActionResult<PublicQueueDto>> GetById(int id, CancellationToken ct) =>
        Ok(await publicQueueService.GetPublicQueueAsync(id, ct));
}
