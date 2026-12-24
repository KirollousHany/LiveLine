using System.Security.Claims;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static int GetOrganizationId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue("organizationId");
        if (int.TryParse(raw, out var orgId) && orgId > 0)
        {
            return orgId;
        }

        throw new UnauthorizedLoginException("Organization identity claim is missing.");
    }
}
