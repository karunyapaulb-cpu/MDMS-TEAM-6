using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public record RetentionResult(
    bool Preview,
    DateTime ReadingCutoff,
    DateTime AuditCutoff,
    int Readings,
    int AuditLogs);

public class RetentionService(
    MdmsDbContext db,
    EnterprisePolicyService policies,
    ILogger<RetentionService> logger)
{
    public async Task<RetentionResult> RunAsync(
        bool preview,
        string actor = "System",
        CancellationToken cancellationToken = default)
    {
        var policy = await policies.GetAsync(
            cancellationToken);

        var now = DateTime.UtcNow;

        var readingCutoff = now.AddDays(
            -policy.RetentionDays);

        var auditCutoff = now.AddDays(
            -policy.AuditRetentionDays);

        var oldReadings = db.Readings
            .Where(r => r.Date < readingCutoff);

        var oldAuditLogs = db.AuditLogs
            .Where(a => a.Timestamp < auditCutoff);

        // Preserve readings belonging to unpaid or
        // not-yet-generated meter billing periods.

        var eligibleReadings = oldReadings
            .Where(r =>
                db.Bills.Any(b =>
                    b.MeterId == r.MeterId &&
                    b.Status == "Paid" &&
                    b.Month.Year == r.Date.Year &&
                    b.Month.Month == r.Date.Month));

        if (preview)
        {
            int readingCount =
                await eligibleReadings.CountAsync(
                    cancellationToken);

            int auditCount =
                await oldAuditLogs.CountAsync(
                    cancellationToken);

            return new RetentionResult(
                true,
                readingCutoff,
                auditCutoff,
                readingCount,
                auditCount);
        }

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                cancellationToken);

        int deletedReadings =
            await eligibleReadings.ExecuteDeleteAsync(
                cancellationToken);

        int deletedAuditLogs =
            await oldAuditLogs.ExecuteDeleteAsync(
                cancellationToken);

        db.AuditLogs.Add(new AuditLog
        {
            User = actor,

            Action = AuditActions.RetentionCleanup,

            Resource =
                $"Readings: {deletedReadings}, " +
                $"Audit logs: {deletedAuditLogs}",

            Status = "Success",

            Timestamp = now
        });

        await db.SaveChangesAsync(
            cancellationToken);

        await transaction.CommitAsync(
            cancellationToken);

        logger.LogInformation(
            "Retention cleanup completed. " +
            "Readings: {Readings}, Audit logs: {AuditLogs}",
            deletedReadings,
            deletedAuditLogs);

        return new RetentionResult(
            false,
            readingCutoff,
            auditCutoff,
            deletedReadings,
            deletedAuditLogs);
    }
}
