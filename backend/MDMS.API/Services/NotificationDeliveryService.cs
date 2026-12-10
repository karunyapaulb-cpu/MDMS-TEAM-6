using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public class NotificationDeliveryService(
    MdmsDbContext db,
    EmailService emailService,
    SmsService smsService,
    IConfiguration configuration,
    ILogger<NotificationDeliveryService> logger)
{
    public async Task ProcessAsync(
        CancellationToken cancellationToken = default)
    {
        var lookbackHours = Math.Clamp(
            configuration.GetValue(
                "NotificationDelivery:LookbackHours",
                24),
            1,
            168);

        var cutoff = DateTime.UtcNow
            .AddHours(-lookbackHours);
        var notifications = await db.Notifications
            .AsNoTracking()
            .Where(n => n.Timestamp >= cutoff)
            .Where(n =>
                !db.NotificationDeliveries.Any(d =>
                    d.NotificationId == n.Id &&
                    d.Channel == "Email")
                ||
                !db.NotificationDeliveries.Any(d =>
                    d.NotificationId == n.Id &&
                    d.Channel == "SMS"))
            .OrderBy(n => n.Id)
            .Take(50)
            .ToListAsync(cancellationToken);

        foreach (var notification in notifications)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var user = await db.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    u => u.Id == notification.UserId,
                    cancellationToken);

            if (user == null)
                continue;

            var enterpriseSettings = await db.Settings
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    s => s.ZoneId == null,
                    cancellationToken);

            var zoneSettings = user.ZoneId.HasValue
                ? await db.Settings
                    .AsNoTracking()
                    .FirstOrDefaultAsync(
                        s => s.ZoneId == user.ZoneId,
                        cancellationToken)
                : null;

            bool active = user.Status == "Active";

            bool emailEnabled =
                active &&
                user.EmailEnabled &&
                (enterpriseSettings?.EmailEnabled ?? true) &&
                (zoneSettings?.EmailEnabled ?? true);

            bool smsEnabled =
                active &&
                user.SmsEnabled &&
                (enterpriseSettings?.SmsEnabled ?? true) &&
                (zoneSettings?.SmsEnabled ?? true);

            await DeliverAsync(
                notification,
                "Email",
                user.Email,
                emailEnabled,
                cancellationToken);

            await DeliverAsync(
                notification,
                "SMS",
                user.Phone,
                smsEnabled,
                cancellationToken);
        }
    }

    private async Task DeliverAsync(
        Notification notification,
        string channel,
        string? recipient,
        bool enabled,
        CancellationToken cancellationToken)
    {
        bool exists = await db.NotificationDeliveries
            .AnyAsync(
                d =>
                    d.NotificationId == notification.Id &&
                    d.Channel == channel,
                cancellationToken);

        if (exists)
            return;

        var delivery = new NotificationDelivery
        {
            NotificationId = notification.Id,
            Channel = channel,
            Recipient = recipient ?? "",
            Status = "Pending"
        };

        if (!enabled ||
            string.IsNullOrWhiteSpace(recipient))
        {
            delivery.Status = "Skipped";

            delivery.ErrorMessage = !enabled
                ? "Notification channel disabled."
                : "Recipient unavailable.";

            db.NotificationDeliveries.Add(delivery);

            await db.SaveChangesAsync(
                cancellationToken);

            return;
        }

        // Reserve the delivery before sending.
        // The unique index prevents duplicate reservations.

        delivery.Status = "Processing";

        db.NotificationDeliveries.Add(delivery);

        try
        {
            await db.SaveChangesAsync(
                cancellationToken);
        }
        catch (DbUpdateException)
        {
            db.Entry(delivery).State =
                EntityState.Detached;

            bool alreadyReserved =
                await db.NotificationDeliveries
                    .AnyAsync(
                        d =>
                            d.NotificationId ==
                                notification.Id &&
                            d.Channel == channel,
                        cancellationToken);

            if (alreadyReserved)
                return;

            throw;
        }

        try
        {
            if (channel == "Email")
            {
                await emailService.SendAsync(
                    recipient,
                    $"MDMS - {notification.Type}",
                    notification.Message);
            }
            else if (channel == "SMS")
            {
                await smsService.SendAsync(
                    recipient,
                    notification.Message);
            }

            delivery.Status = "Sent";

            delivery.SentAt = DateTime.UtcNow;

            delivery.ErrorMessage = null;

            logger.LogInformation(
                "Notification {NotificationId} delivered via {Channel}",
                notification.Id,
                channel);
        }
        catch (Exception ex)
        {
            delivery.Status = "Failed";

            delivery.ErrorMessage =
                "Notification delivery failed.";

            logger.LogWarning(
                ex,
                "Notification {NotificationId} failed via {Channel}",
                notification.Id,
                channel);
        }

        await db.SaveChangesAsync(
            cancellationToken);
    }
}