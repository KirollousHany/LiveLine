using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LiveLine.Api.Controllers;

/// <summary>
/// Thin controller: Admin-only endpoints for managing organizations.
/// </summary>
[ApiController]
[Route("api/admin/organizations")]
[Authorize(Roles = "Admin")]
public sealed class AdminOrganizationsController(IAdminOrganizationService adminService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrganizationSummaryDto>>> GetAll(CancellationToken ct) =>
        Ok(await adminService.GetAllAsync(ct));

    [HttpPost]
    public async Task<ActionResult<OrganizationSummaryDto>> Create(
        [FromBody] CreateOrganizationRequest request,
        CancellationToken ct)
    {
        var created = await adminService.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<OrganizationSummaryDto>> Update(
        int id,
        [FromBody] UpdateOrganizationRequest request,
        CancellationToken ct) =>
        Ok(await adminService.UpdateAsync(id, request, ct));

    [HttpPatch("{id:int}/toggle-active")]
    public async Task<ActionResult<OrganizationSummaryDto>> ToggleActive(int id, CancellationToken ct) =>
        Ok(await adminService.ToggleActiveAsync(id, ct));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await adminService.DeleteAsync(id, ct);
        return NoContent();
    }
}
