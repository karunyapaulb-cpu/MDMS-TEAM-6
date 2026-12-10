using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace MDMS.API.Services;

[AttributeUsage(
    AttributeTargets.Method |
    AttributeTargets.Class)]
public class RequirePermissionAttribute(
    string permission,
    string? restrictedRole = null)
    : Attribute, IAsyncAuthorizationFilter
{
    public async Task OnAuthorizationAsync(
        AuthorizationFilterContext context)
    {
        var user = context.HttpContext.User;

        if (user.Identity?.IsAuthenticated != true)
        {
            context.Result =
                new UnauthorizedResult();

            return;
        }

        var role = user.FindFirst(
            ClaimTypes.Role)?.Value;

        if (string.IsNullOrWhiteSpace(role))
        {
            context.Result =
                new ForbidResult();

            return;
        }

        if (restrictedRole != null && role != restrictedRole)
            return;

        var service = context.HttpContext
            .RequestServices
            .GetRequiredService<PermissionService>();

        bool allowed =
            await service.HasPermissionAsync(
                role,
                permission,
                context.HttpContext.RequestAborted);

        if (!allowed)
        {
            context.Result =
                new ForbidResult();
        }
    }
}
