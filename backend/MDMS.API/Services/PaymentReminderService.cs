using System.Data;
using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public class PaymentReminderService(
    MdmsDbContext db,
    ILogger<PaymentReminderService> logger)
{
    public async Task GenerateAsync(
        CancellationToken cancellationToken = default)
    {
        var today = DateTime.UtcNow
            .AddHours(5.5)
            .Date;

        var reminderLimit = today.AddDays(3);

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        var bills = await db.Bills
            .AsNoTracking()
            .Where(b =>
                (b.Status == "Pending" ||
                 b.Status == "Overdue") &&
                b.DueDate < reminderLimit.AddDays(1))
            .ToListAsync(cancellationToken);

        var activeCustomers = await db.Users
            .AsNoTracking()
            .Where(u =>
                u.Role == "Consumer" &&
                u.Status == "Active")
            .Select(u => u.Id)
            .ToListAsync(cancellationToken);

        var activeCustomerIds =
            activeCustomers.ToHashSet();

        int generated = 0;

        foreach (var bill in bills)
        {
            if (!activeCustomerIds.Contains(bill.UserId))
                continue;

            bool overdue =
                bill.DueDate.Date < today;

            string reminderType = overdue
                ? "Overdue"
                : "DueSoon";

            string key =
                $"Bill:{bill.Id}:{reminderType}";

            bool exists = await db.Notifications
                .AnyAsync(
                    n => n.DeduplicationKey == key,
                    cancellationToken);

            if (exists)
                continue;

            string message = overdue
                ? $"Your electricity bill #{bill.Id} " +
                  $"was due on {bill.DueDate:dd MMM yyyy}. " +
                  "Please complete your payment."
                : $"Your electricity bill #{bill.Id} " +
                  $"is due on {bill.DueDate:dd MMM yyyy}. " +
                  "Please pay before the due date.";

            db.Notifications.Add(new Notification
            {
                UserId = bill.UserId,

                Type = overdue
                    ? "Payment overdue"
                    : "Payment due soon",

                Message = message,

                IsRead = false,

                Timestamp = DateTime.UtcNow,

                DeduplicationKey = key
            });

            generated++;
        }

        await db.SaveChangesAsync(
            cancellationToken);

        await transaction.CommitAsync(
            cancellationToken);

        logger.LogInformation(
            "Generated {Count} payment reminders.",
            generated);
    }
}