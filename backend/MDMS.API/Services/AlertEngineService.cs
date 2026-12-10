using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace MDMS.API.Services;

public class AlertEngineService(
    MdmsDbContext db,
    ILogger<AlertEngineService> logger)
{
    public async Task<int> EvaluateAsync(
        CancellationToken cancellationToken = default)
    {
        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        var now = DateTime.UtcNow;

        var meters = await db.Meters
            .Where(m =>
                m.Status == "Active"
                && db.Users.Any(u =>
                    u.Id == m.UserId
                    && u.Status == "Active")
                && db.Zones.Any(z =>
                    z.Id == m.ZoneId
                    && z.Status == "Active"))
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var settings = await db.Settings
            .Where(s => s.ZoneId != null)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var generated = 0;

        foreach (var meter in meters)
        {
            cancellationToken
                .ThrowIfCancellationRequested();

            var setting = settings.FirstOrDefault(
                s => s.ZoneId == meter.ZoneId);

            if (setting == null)
                continue;

            var readings = await db.Readings
                .Where(r => r.MeterId == meter.Id)
                .OrderByDescending(r => r.Date)
                .ThenByDescending(r => r.Id)
                .Take(2)
                .AsNoTracking()
                .ToListAsync(cancellationToken);

            var latest = readings.FirstOrDefault();

            // =====================================
            // INACTIVE METER
            // =====================================

            var lastActivity =
                latest?.Date ?? meter.InstalledDate;

            var inactiveDays =
                (now - lastActivity).TotalDays;

            if (setting.InactiveDuration > 0
                && inactiveDays >=
                    setting.InactiveDuration)
            {
                generated += await CreateAlertAsync(
                    meter.Id,
                    meter.ZoneId,
                    meter.UserId,
                    AlertConstants.InactiveMeter,
                    AlertConstants.Critical,
                    $"Meter {meter.MeterNumber} has " +
                    $"not reported readings for " +
                    $"{inactiveDays:F1} days.",
                    cancellationToken);

                continue;
            }

            if (latest == null)
                continue;

            // Do not evaluate old readings as new
            // consumption or frequency events.

            if (latest.Date < now.AddMinutes(-2))
                continue;

            // =====================================
            // HIGH CONSUMPTION
            // =====================================

            if (setting.HighConsumption > 0
                && latest.Units >
                    Convert.ToDouble(
                        setting.HighConsumption))
            {
                generated += await CreateAlertAsync(
                    meter.Id,
                    meter.ZoneId,
                    meter.UserId,
                    AlertConstants.HighConsumption,
                    AlertConstants.Critical,
                    $"Meter {meter.MeterNumber} recorded " +
                    $"{latest.Units:F2} kWh, exceeding " +
                    $"the high consumption threshold " +
                    $"of {setting.HighConsumption} kWh.",
                    cancellationToken);
            }

            // =====================================
            // LOW CONSUMPTION
            // =====================================

            if (setting.LowConsumption > 0
                && latest.Units <
                    Convert.ToDouble(
                        setting.LowConsumption))
            {
                generated += await CreateAlertAsync(
                    meter.Id,
                    meter.ZoneId,
                    meter.UserId,
                    AlertConstants.LowConsumption,
                    AlertConstants.Warning,
                    $"Meter {meter.MeterNumber} recorded " +
                    $"{latest.Units:F2} kWh, below " +
                    $"the low consumption threshold " +
                    $"of {setting.LowConsumption} kWh.",
                    cancellationToken);
            }

            // =====================================
            // ABNORMAL READING FREQUENCY
            // =====================================

            if (readings.Count >= 2)
            {
                var previous = readings[1];

                var interval =
                    (latest.Date - previous.Date)
                    .TotalSeconds;

                if (setting.AbnormalFrequency > 0
                    && interval <
                        setting.AbnormalFrequency)
                {
                    generated += await CreateAlertAsync(
                        meter.Id,
                        meter.ZoneId,
                        meter.UserId,
                        AlertConstants.AbnormalFrequency,
                        AlertConstants.Warning,
                        $"Meter {meter.MeterNumber} " +
                        $"reported readings only " +
                        $"{interval:F1} seconds apart.",
                        cancellationToken);
                }
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(
            cancellationToken);

        if (generated > 0)
        {
            logger.LogInformation(
                "Alert engine generated {Count} alerts.",
                generated);
        }

        return generated;
    }

    private async Task<int> CreateAlertAsync(
        int meterId,
        int zoneId,
        int userId,
        string rule,
        string severity,
        string message,
        CancellationToken cancellationToken)
    {
        // Prevent duplicates already in the database.

        var exists = await db.Alerts.AnyAsync(
            a => a.MeterId == meterId
                && a.Rule == rule
                && a.Status != AlertConstants.Resolved,
            cancellationToken);

        if (exists)
            return 0;

        // Prevent duplicates added during this run
        // but not yet saved.

        var existsLocally = db.Alerts.Local.Any(
            a => a.MeterId == meterId
                && a.Rule == rule
                && a.Status != AlertConstants.Resolved);

        if (existsLocally)
            return 0;

        var now = DateTime.UtcNow;

        db.Alerts.Add(new Alert
        {
            MeterId = meterId,
            ZoneId = zoneId,
            Rule = rule,
            Severity = severity,
            Message = message,
            Status = AlertConstants.Open,
            Timestamp = now
        });

        // Notify the meter owner.

        db.Notifications.Add(new Notification
        {
            UserId = userId,
            Type = "Alert",
            Message = message,
            IsRead = false,
            Timestamp = now
        });

        // Notify zone administrators for critical alerts.

        if (severity == AlertConstants.Critical)
        {
            var admins = await db.Users
                .Where(u =>
                    u.ZoneId == zoneId
                    && u.Role == "ZoneAdmin"
                    && u.Status == "Active")
                .Select(u => u.Id)
                .ToListAsync(cancellationToken);

            foreach (var adminId in admins)
            {
                db.Notifications.Add(
                    new Notification
                    {
                        UserId = adminId,
                        Type = "Alert",
                        Message = message,
                        IsRead = false,
                        Timestamp = now
                    });
            }
        }

        // System-generated audit entry.

        db.AuditLogs.Add(new AuditLog
        {
            User = "System",
            Action = "Generate Alert",
            Resource = $"Meter {meterId}: {rule}",
            Status = "Success",
            Timestamp = now
        });

        return 1;
    }
}