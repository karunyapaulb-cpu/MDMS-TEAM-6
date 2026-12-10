using MDMS.API.Data;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public record EnterprisePolicy(
    int RetentionDays,
    int AuditRetentionDays,
    int AutoLogoutMinutes,
    string TimeZone,
    string Language,
    string Currency);

public class EnterprisePolicyService(
    MdmsDbContext db)
{
    public async Task<EnterprisePolicy> GetAsync(
        CancellationToken cancellationToken = default)
    {
        var settings = await db.Settings
            .AsNoTracking()
            .FirstOrDefaultAsync(
                s => s.ZoneId == null,
                cancellationToken);

        return new EnterprisePolicy(
            Math.Clamp(
                settings?.RetentionDays ?? 365,
                1,
                3650),

            Math.Clamp(
                settings?.AuditRetentionDays ?? 180,
                1,
                3650),

            Math.Clamp(
                settings?.AutoLogoutMinutes ?? 30,
                1,
                1440),

            GetTimeZone(settings?.TimeZone),

            settings?.Language ?? "English",

            "INR"
        );
    }

    private static string GetTimeZone(string? id)
    {
        if (id != null && TimeZoneInfo.TryFindSystemTimeZoneById(id, out var zone))
        {
            if (zone.HasIanaId || id == "UTC") return id;
            if (TimeZoneInfo.TryConvertWindowsIdToIanaId(id, out var ianaId)) return ianaId;
        }

        return "Asia/Kolkata";
    }

    public async Task<DateTime> GetReadingCutoffAsync(
        CancellationToken cancellationToken = default)
    {
        var policy = await GetAsync(
            cancellationToken);

        return DateTime.UtcNow.AddDays(
            -policy.RetentionDays);
    }

    public async Task<DateTime> GetAuditCutoffAsync(
        CancellationToken cancellationToken = default)
    {
        var policy = await GetAsync(
            cancellationToken);

        return DateTime.UtcNow.AddDays(
            -policy.AuditRetentionDays);
    }
}
