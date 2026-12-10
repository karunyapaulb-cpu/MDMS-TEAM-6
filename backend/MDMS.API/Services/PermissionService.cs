using MDMS.API.Data;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public class PermissionService(
    MdmsDbContext db)
{
    public async Task<bool> HasPermissionAsync(
        string role,
        string permission,
        CancellationToken cancellationToken = default)
    {
        if (!PermissionCatalog.IsSupported(
                role,
                permission))
        {
            return false;
        }

        var configured = await db.RolePermissions
            .AsNoTracking()
            .FirstOrDefaultAsync(
                p =>
                    p.Role == role &&
                    p.Permission == permission,
                cancellationToken);

        return configured?.Allowed ?? true;
    }
}
