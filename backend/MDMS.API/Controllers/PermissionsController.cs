using MDMS.API.Data;
using System.Text.Json.Serialization;
using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Controllers;

public record UpdatePermissionRequest(
    string Role,
    string Permission,
    [property: JsonRequired] bool Allowed);

[Authorize(Roles = "Enterprise")]
[ApiController]
[Route("api/permissions")]
public class PermissionsController(
    MdmsDbContext db,
    AuditService audit)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetPermissions(CancellationToken cancellationToken)
    {
        var overrides = await db.RolePermissions
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var result = PermissionCatalog.Defaults
            .SelectMany(role =>
                role.Value.Select(permission =>
                    new
                    {
                        Role = role.Key,

                        Permission = permission,

                        Allowed = overrides
                            .FirstOrDefault(p =>
                                p.Role == role.Key &&
                                p.Permission == permission)
                            ?.Allowed ?? true
                    }))
            .ToList();

        return Ok(result);
    }

    [HttpPut]
    public async Task<IActionResult> UpdatePermission(
        UpdatePermissionRequest request,
        CancellationToken cancellationToken)
    {
        if (!PermissionCatalog.IsSupported(
                request.Role,
                request.Permission))
        {
            return BadRequest(new
            {
                message =
                    "Unsupported role permission."
            });
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE [RolePermissions] WITH (UPDLOCK, SERIALIZABLE)
            SET [Allowed] = {request.Allowed}
            WHERE [Role] = {request.Role} AND [Permission] = {request.Permission};

            IF @@ROWCOUNT = 0
                INSERT INTO [RolePermissions] ([Role], [Permission], [Allowed])
                VALUES ({request.Role}, {request.Permission}, {request.Allowed});
            """, cancellationToken);

        audit.Add(
            "Update Permission",

            $"{request.Role}: " +
            $"{request.Permission} = " +
            $"{request.Allowed}");

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(new
        {
            message = "Permission updated."
        });
    }
}
