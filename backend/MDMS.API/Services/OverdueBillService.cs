using System.Data;
using MDMS.API.Configuration;
using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public class OverdueBillService(
    MdmsDbContext db)
{
    public async Task<int> ProcessAsync(
        CancellationToken cancellationToken = default)
    {
        var today = DateTime.UtcNow.Date;

        var tariff = Tariff.Official;

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        var bills = await db.Bills
            .Where(b =>
                b.Status == "Pending" &&
                b.DueDate < today &&
                b.GeneratedAt != null)
            .ToListAsync(cancellationToken);

        foreach (var bill in bills)
        {
            bill.Status = "Overdue";

            bill.Amount =
                bill.Amount
                - bill.LateFee
                + tariff.LateFee;

            var additionalFee =
                tariff.LateFee - bill.LateFee;

            bill.LateFee = tariff.LateFee;

            // Keep daily costs equal to bill amount.

            var lastDay = await db.BillDays
                .Where(d => d.BillId == bill.Id)
                .OrderByDescending(d => d.Date)
                .FirstOrDefaultAsync(
                    cancellationToken);

            if (lastDay != null)
            {
                lastDay.Cost += additionalFee;
            }

            db.Notifications.Add(
                new Notification
                {
                    UserId = bill.UserId,

                    Type = "Overdue",

                    Message =
                        $"Your bill for " +
                        $"{bill.Month:MMMM yyyy} " +
                        $"is overdue. " +
                        $"A late fee of INR " +
                        $"{tariff.LateFee:F2} " +
                        $"has been applied.",

                    IsRead = false,

                    Timestamp = DateTime.UtcNow
                });

            db.AuditLogs.Add(new AuditLog
            {
                User = "System",

                Action = "Bill Overdue",

                Resource = $"Bill #{bill.Id}",

                Status = "Success",

                Timestamp = DateTime.UtcNow
            });
        }

        await db.SaveChangesAsync(
            cancellationToken);

        await transaction.CommitAsync(
            cancellationToken);

        return bills.Count;
    }
}