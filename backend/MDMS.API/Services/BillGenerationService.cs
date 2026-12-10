using System.Data;
using MDMS.API.Configuration;
using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Services;

public sealed record BillGenerationResult(
    DateTime Month,
    int Generated,
    int Skipped,
    decimal TotalAmount
);

public class BillGenerationService(
    MdmsDbContext db)
{
    public async Task<BillGenerationResult> GenerateAsync(
        DateTime month,
        string actor,
        CancellationToken cancellationToken = default)
    {
        var start = new DateTime(
            month.Year,
            month.Month,
            1);

        var end = start.AddMonths(1);

        var today = DateTime.UtcNow.Date.AddHours(0);

        var currentMonth = new DateTime(
            today.Year,
            today.Month,
            1);

        if (start >= currentMonth)
        {
            throw new ArgumentException(
                "Only completed months can be billed.");
        }

        var tariff = Tariff.Official;

        var generated = 0;
        var skipped = 0;
        decimal totalAmount = 0;

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        var meters = await (
            from meter in db.Meters
            join user in db.Users
                on meter.UserId equals user.Id
            join zone in db.Zones
                on meter.ZoneId equals zone.Id
            where meter.Status == "Active"
                && user.Status == "Active"
                && zone.Status == "Active"
                && meter.InstalledDate < end
            select meter
        )
        .AsNoTracking()
        .OrderBy(m => m.Id)
        .ToListAsync(cancellationToken);

        var existingMeterIds = (
            await db.Bills
                .Where(b =>
                    b.Month == start &&
                    b.MeterId != null)
                .Select(b => b.MeterId!.Value)
                .ToListAsync(cancellationToken)
        ).ToHashSet();

        foreach (var meter in meters)
        {
            // Prevent duplicate bills

            if (existingMeterIds.Contains(meter.Id))
            {
                skipped++;
                continue;
            }

            var readings = await db.Readings
                .AsNoTracking()
                .Where(r =>
                    r.MeterId == meter.Id &&
                    r.Date >= start &&
                    r.Date < end)
                .OrderBy(r => r.Date)
                .ThenBy(r => r.Id)
                .ToListAsync(cancellationToken);

            var dailyReadings = readings
                .GroupBy(r => r.Date.Date)
                .ToDictionary(
                    g => g.Key,
                    g => new
                    {
                        Units = g.Sum(
                            r => (decimal)r.Units),

                        Reading = g.Last().Value
                    });

            var totalUnits = dailyReadings.Values
                .Sum(d => d.Units);

            var dueDate =
                BillingCalculator.GetDueDate(
                    start,
                    tariff);

            var overdue = today > dueDate.Date;

            var calculation =
                BillingCalculator.Calculate(
                    totalUnits,
                    tariff,
                    overdue);

            var bill = new Bill
            {
                UserId = meter.UserId,
                MeterId = meter.Id,
                Month = start,

                Units = calculation.Units,

                EnergyCharge =
                    calculation.EnergyCharge,

                FixedCharge =
                    calculation.FixedCharge,

                Tax = calculation.Tax,

                LateFee = calculation.LateFee,

                Amount = calculation.Total,

                DueDate = dueDate,

                Status = overdue
                    ? "Overdue"
                    : "Pending",

                GeneratedAt = DateTime.UtcNow,

                PaidOn = null
            };

            db.Bills.Add(bill);

            await db.SaveChangesAsync(
                cancellationToken);

            // Allocate the bill amount across
            // the days of the selected month.

            var numberOfDays =
                DateTime.DaysInMonth(
                    start.Year,
                    start.Month);

            decimal cumulativeUnits = 0;
            decimal allocatedAmount = 0;

            double lastReading =
                await db.Readings
                    .Where(r =>
                        r.MeterId == meter.Id &&
                        r.Date < start)
                    .OrderByDescending(r => r.Date)
                    .ThenByDescending(r => r.Id)
                    .Select(r => r.Value)
                    .FirstOrDefaultAsync(
                        cancellationToken);

            for (var day = 1;
                 day <= numberOfDays;
                 day++)
            {
                var date = start.AddDays(day - 1);

                decimal units = 0;

                if (dailyReadings.TryGetValue(
                    date,
                    out var daily))
                {
                    units = daily.Units;
                    lastReading = daily.Reading;
                }

                cumulativeUnits += units;

                // Calculate cumulative energy charge
                // using the same tariff calculator.

                var cumulativeCalculation =
                    BillingCalculator.Calculate(
                        cumulativeUnits,
                        tariff);

                var cumulativeEnergy =
                    cumulativeCalculation.EnergyCharge;

                var cumulativeFixed =
                    calculation.FixedCharge
                    * day / numberOfDays;

                var cumulativeTax =
                    calculation.Tax
                    * day / numberOfDays;

                var cumulativeCost =
                    BillingCalculator.RoundMoney(
                        cumulativeEnergy
                        + cumulativeFixed
                        + cumulativeTax);

                var cost =
                    cumulativeCost - allocatedAmount;

                // Include late fee and any rounding
                // difference in the final day's cost.

                if (day == numberOfDays)
                {
                    cost =
                        calculation.Total
                        - allocatedAmount;
                }

                allocatedAmount += cost;

                db.BillDays.Add(new BillDay
                {
                    BillId = bill.Id,
                    Date = date,
                    Reading = lastReading,
                    Consumption = (double)units,
                    Cost = cost
                });
            }

            db.Notifications.Add(
                new Notification
                {
                    UserId = meter.UserId,

                    Type = "Bill",

                    Message =
                        $"Bill generated for " +
                        $"{start:MMMM yyyy}. " +
                        $"Meter: {meter.MeterNumber}. " +
                        $"Amount: INR {bill.Amount:F2}. " +
                        $"Due date: {dueDate:dd MMM yyyy}.",

                    IsRead = false,

                    Timestamp = DateTime.UtcNow
                });

            generated++;
            totalAmount += bill.Amount;
        }

        db.AuditLogs.Add(new AuditLog
        {
            User = actor,

            Action = "Generate Bills",

            Resource =
                $"{start:yyyy-MM}: " +
                $"{generated} generated, " +
                $"{skipped} skipped",

            Status = "Success",

            Timestamp = DateTime.UtcNow
        });

        await db.SaveChangesAsync(
            cancellationToken);

        await transaction.CommitAsync(
            cancellationToken);

        return new BillGenerationResult(
            start,
            generated,
            skipped,
            totalAmount);
    }
}