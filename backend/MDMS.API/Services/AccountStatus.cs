using MDMS.API.Models;

namespace MDMS.API.Services;

internal static class AccountStatus
{
    public const string Zone = "Zone";
    public const string Meter = "Meter";

    public static void Set(User user, string status, string? source, AuditService audit)
    {
        var active = status == "Active";
        user.Status = status;
        user.DeactivatedBy = active ? null : source;
        user.DeactivatedAt = active ? null : DateTime.UtcNow;
        user.SecurityStamp = Guid.NewGuid().ToString();
        user.TokenVersion++;
        audit.Add(active ? AuditActions.Activate : AuditActions.Deactivate, $"User: {user.Email}");
    }
}
