using System.Data;
using MDMS.API.Data;
using MDMS.API.DTOs;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public class PaymentService(
    MdmsDbContext db,
    MockPaymentGateway gateway)
{
    public async Task<PaymentResult> PayAsync(
        int userId,
        PaymentRequest request,
        CancellationToken cancellationToken = default)
    {
        var method = request.Method.Trim();

        string[] allowedMethods =
        {
            "UPI",
            "Card",
            "Net Banking"
        };

        if (!allowedMethods.Contains(method))
        {
            throw new ArgumentException(
                "Invalid payment method.");
        }

        // Verify bill ownership.
        var bill = await db.Bills
            .AsNoTracking()
            .FirstOrDefaultAsync(
                b => b.Id == request.BillId
                    && b.UserId == userId,
                cancellationToken);

        if (bill == null)
        {
            throw new KeyNotFoundException(
                "Bill not found.");
        }

        if (bill.Status == "Paid")
        {
            throw new InvalidOperationException(
                "This bill has already been paid.");
        }

        if (bill.Status != "Pending"
            && bill.Status != "Overdue")
        {
            throw new InvalidOperationException(
                "This bill cannot be paid.");
        }

        if (bill.Amount <= 0)
        {
            throw new InvalidOperationException(
                "Invalid bill amount.");
        }

        // Simulate gateway processing.
        var result = await gateway.ProcessAsync(
            bill.Amount,
            method,
            cancellationToken);

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.ReadCommitted,
                cancellationToken);

        var now = DateTime.UtcNow;

        if (result.Success)
        {
            // Atomic update prevents double payment.
            var updated = await db.Bills
                .Where(b =>
                    b.Id == bill.Id
                    && b.UserId == userId
                    && b.Amount == bill.Amount
                    && (
                        b.Status == "Pending"
                        || b.Status == "Overdue"
                    ))
                .ExecuteUpdateAsync(setters =>
                    setters
                        .SetProperty(
                            b => b.Status,
                            "Paid")
                        .SetProperty(
                            b => b.PaidOn,
                            now),
                    cancellationToken);

            if (updated == 0)
            {
                throw new InvalidOperationException(
                    "Bill has already been paid or changed. Refresh and try again.");
            }
        }

        var payment = new Payment
        {
            BillId = bill.Id,
            UserId = userId,
            Amount = bill.Amount,
            Method = method,
            Status = result.Success
                ? "Success"
                : "Failed",
            TransactionId = result.TransactionId,
            Timestamp = now
        };

        db.Payments.Add(payment);

        var user = await db.Users
            .AsNoTracking()
            .FirstAsync(
                u => u.Id == userId,
                cancellationToken);

        // Record payment attempt in audit logs.
        db.AuditLogs.Add(new AuditLog
        {
            User = user.Name,

            Action = result.Success
                ? "Bill Payment"
                : "Payment Failed",

            Resource =
                $"Bill #{bill.Id}, " +
                $"Transaction {result.TransactionId}",

            Status = result.Success
                ? "Success"
                : "Failed",

            Timestamp = now
        });

        if (result.Success)
        {
            // Notify the consumer.
            db.Notifications.Add(new Notification
            {
                UserId = userId,

                Type = "Payment",

                Message =
                    $"Payment of INR {bill.Amount:F2} " +
                    $"for bill #{bill.Id} was successful. " +
                    $"Transaction: {result.TransactionId}",

                IsRead = false,

                Timestamp = now
            });
        }

        await db.SaveChangesAsync(
            cancellationToken);

        await transaction.CommitAsync(
            cancellationToken);

        return new PaymentResult(
            result.Success,

            result.Success
                ? "Payment successful."
                : "Payment failed. Please try again.",

            payment.Id,

            payment.TransactionId,

            payment.Amount
        );
    }
}