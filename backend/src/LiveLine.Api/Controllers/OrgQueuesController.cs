using LiveLine.Api.Extensions;
using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LiveLine.Api.Controllers;

/// <summary>
/// Thin controller: endpoints only, zero business logic or database queries.
/// </summary>
[ApiController]
[Route("api/org/queues")]
[Authorize(Roles = "Organization")]
public sealed class OrgQueuesController(IOrgQueueService orgQueueService) : ControllerBase
{
    [HttpGet("active")]
    public async Task<ActionResult<IReadOnlyList<OrgQueueDto>>> GetActive(CancellationToken ct) =>
        Ok(await orgQueueService.GetActiveQueuesAsync(User.GetOrganizationId(), ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrgQueueDto>> GetById(int id, CancellationToken ct) =>
        Ok(await orgQueueService.GetQueueByIdAsync(User.GetOrganizationId(), id, ct));

    [HttpPost]
    public async Task<ActionResult<OrgQueueDto>> Create(
        [FromBody] CreateQueueRequest request,
        CancellationToken ct)
    {
        var created = await orgQueueService.CreateQueueAsync(User.GetOrganizationId(), request, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPost("{id:int}/advance")]
    public async Task<ActionResult<OrgQueueDto>> Advance(
        int id,
        [FromBody] AdvanceTurnRequest request,
        CancellationToken ct) =>
        Ok(await orgQueueService.AdvanceTurnAsync(User.GetOrganizationId(), id, request, ct));

    [HttpPost("{id:int}/extend-turn")]
    public async Task<ActionResult<OrgQueueDto>> ExtendTurn(
        int id,
        [FromBody] ExtendTurnRequest? request,
        CancellationToken ct) =>
        Ok(await orgQueueService.ExtendTurnAsync(User.GetOrganizationId(), id, request ?? new ExtendTurnRequest(), ct));

    [HttpPatch("{id:int}/state")]
    public async Task<ActionResult<OrgQueueDto>> UpdateState(
        int id,
        [FromBody] UpdateQueueStateRequest request,
        CancellationToken ct) =>
        Ok(await orgQueueService.UpdateStateAsync(User.GetOrganizationId(), id, request, ct));

    [HttpPost("{id:int}/entries")]
    public async Task<ActionResult<OrgQueueDto>> AddEntry(
        int id,
        [FromBody] AddQueueEntryRequest request,
        CancellationToken ct) =>
        Ok(await orgQueueService.AddEntryAsync(User.GetOrganizationId(), id, request, ct));

    [HttpPut("{id:int}/entries/{entryId:int}")]
    public async Task<ActionResult<OrgQueueDto>> UpdateEntry(
        int id,
        int entryId,
        [FromBody] AddQueueEntryRequest request,
        CancellationToken ct) =>
        Ok(await orgQueueService.UpdateEntryAsync(User.GetOrganizationId(), id, entryId, request, ct));

    [HttpDelete("{id:int}/entries/{entryId:int}")]
    public async Task<ActionResult<OrgQueueDto>> DeleteEntry(
        int id,
        int entryId,
        CancellationToken ct) =>
        Ok(await orgQueueService.DeleteEntryAsync(User.GetOrganizationId(), id, entryId, ct));
}
