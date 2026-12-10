using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using Microsoft.AspNetCore.Authorization;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/analytics")]
public class AnalyticsController(
    MdmsDbContext db,
    CurrentUserService currentUser,
    EnterprisePolicyService policies)
    : ControllerBase
{
    private static DateTime Today =>
    DateTime.UtcNow.Date;

    // ==========================================
    // CONSUMPTION - ALL AUTHENTICATED ROLES
    // ==========================================

    [HttpGet("consumption")]
    public async Task<IActionResult> GetConsumption(
        string range = "Week",
        int? userId = null,
        int? zoneId = null,
        int? meterId = null,
        DateTime? endDate = null)
    {
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        // Role-based ownership restrictions

        if (currentUser.IsZoneAdmin)
        {
            zoneId = currentUser.ZoneId;

            if (zoneId == null)
                return Forbid();
        }
        else if (currentUser.IsConsumer)
        {
            userId = currentUser.UserId;
        }
        else if (!currentUser.IsEnterprise)
        {
            return Forbid();
        }

        var end = (endDate ?? Today).Date
    .AddDays(1);

        var query =
            from reading in db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            join meter in db.Meters
                on reading.MeterId equals meter.Id
            select new
            {
                reading.Date,
                reading.Units,
                meter.UserId,
                meter.ZoneId,
                MeterId = meter.Id
            };

        if (userId.HasValue)
            query = query.Where(x => x.UserId == userId);

        if (zoneId.HasValue)
            query = query.Where(x => x.ZoneId == zoneId);

        if (meterId.HasValue)
            query = query.Where(x => x.MeterId == meterId);

        var buckets = new List<
            (string Label, DateTime Start, DateTime End,
             DateTime PreviousStart, DateTime PreviousEnd)>();

        switch (range)
        {
            case "Day":
                for (int i = 0; i < 24; i++)
                {
                    var start = end.AddDays(-1).AddHours(i);

                    buckets.Add((
                        $"{i:D2}:00",
                        start,
                        start.AddHours(1),
                        start.AddDays(-1),
                        start.AddDays(-1).AddHours(1)
                    ));
                }
                break;

            case "Week":
                for (int i = 0; i < 7; i++)
                {
                    var start = end.AddDays(-7 + i);

                    buckets.Add((
                        start.ToString("ddd"),
                        start,
                        start.AddDays(1),
                        start.AddDays(-7),
                        start.AddDays(-6)
                    ));
                }
                break;

            case "Month":
                var monthStart = new DateTime(
                    end.AddDays(-1).Year,
                    end.AddDays(-1).Month, 1);

                var previousMonth = monthStart.AddMonths(-1);

                for (int i = 0; i < 5; i++)
                {
                    var start = monthStart.AddDays(i * 7);
                    var stop = start.AddDays(7);

                    if (start >= monthStart.AddMonths(1))
                        break;

                    if (stop > monthStart.AddMonths(1))
                        stop = monthStart.AddMonths(1);

                    var prevStart = previousMonth.AddDays(i * 7);
                    var prevEnd = prevStart.AddDays(7);

                    if (prevEnd > monthStart)
                        prevEnd = monthStart;

                    buckets.Add((
                        $"Week {i + 1}",
                        start, stop,
                        prevStart, prevEnd
                    ));
                }
                break;

            case "Year":
                var yearStart = new DateTime(
                    end.AddDays(-1).Year, 1, 1);

                for (int i = 0; i < 12; i++)
                {
                    var start = yearStart.AddMonths(i);

                    buckets.Add((
                        start.ToString("MMM"),
                        start,
                        start.AddMonths(1),
                        start.AddYears(-1),
                        start.AddYears(-1).AddMonths(1)
                    ));
                }
                break;

            default:
                return BadRequest("Invalid time range.");
        }

        var result = new List<object>();

        foreach (var bucket in buckets)
        {
            var current = await query
                .Where(x => x.Date >= bucket.Start
                         && x.Date < bucket.End
                         && x.Date < end)
                .SumAsync(x => x.Units);

            var previous = await query
                .Where(x => x.Date >= bucket.PreviousStart
                         && x.Date < bucket.PreviousEnd)
                .SumAsync(x => x.Units);

            result.Add(new
            {
                label = bucket.Label,
                current = Math.Round(current, 2),
                previous = Math.Round(previous, 2)
            });
        }

        return Ok(result);
    }

    // ==========================================
    // USER DASHBOARD - CONSUMER ONLY
    // ==========================================

    [Authorize(Roles = "Consumer")]
    [HttpGet("user-dashboard")]
    public async Task<IActionResult> UserDashboard(int userId)
    {
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        // Use authenticated user's ID

        userId = currentUser.UserId;

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound();
        var outstandingBalance = await db.Bills.AsNoTracking()
            .Where(b =>
                b.UserId == userId
                && (
                    b.Status == "Pending"
                    || b.Status == "Overdue"
                ))
            .SumAsync(b => (decimal?)b.Amount)
            ?? 0m;
        var latestPayment = await db.Payments
            .Where(p =>
                p.UserId == userId
                && p.Status == "Success")
            .OrderByDescending(p => p.Timestamp)
            .FirstOrDefaultAsync();
        var currentMonth = new DateTime(
            DateTime.UtcNow.Year,
            DateTime.UtcNow.Month,
            1);

        var nextMonth = currentMonth.AddMonths(1);

        var monthlyBill = await db.Bills.AsNoTracking()
            .Where(b =>
                b.UserId == userId
                && b.Month >= currentMonth
                && b.Month < nextMonth)
            .SumAsync(b => (decimal?)b.Amount)
            ?? 0m;

        var zone = await db.Zones.AsNoTracking().FirstOrDefaultAsync(z => z.Id == user.ZoneId);

        var bills = await db.Bills.AsNoTracking()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.Month)
            .ToListAsync();

        var latestBill = bills.FirstOrDefault();

        var lastPayment = bills
            .Where(x => x.Status == "Paid")
            .OrderByDescending(x => x.PaidOn)
            .FirstOrDefault();

        var meters = await db.Meters.AsNoTracking()
            .Where(x => x.UserId == userId)
            .ToListAsync();

        var meterIds = meters
            .Select(x => x.Id)
            .ToList();

        var now = DateTime.UtcNow;

        var start = new DateTime(
            now.Year, now.Month, 1);

        var usage = await db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            .Where(x => meterIds.Contains(x.MeterId)
                    && x.Date >= start
                    && x.Date <= now)
            .SumAsync(x => x.Units);

        var lastSynced = await db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            .Where(x => meterIds.Contains(x.MeterId))
            .MaxAsync(x => (DateTime?)x.Date);
        var today = DateTime.UtcNow.Date;

        var tomorrow = today.AddDays(1);

        var currentConsumption = await db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            .Where(r =>
                r.Date >= today
                && r.Date < tomorrow
                && db.Meters.Any(m =>
                    m.Id == r.MeterId
                    && m.UserId == userId))
            .SumAsync(r => (decimal?)r.Units)
            ?? 0m;
        return Ok(new
        {
            name = user.Name,
            zone = zone?.Name,
            meterNumber = meters.FirstOrDefault()?.MeterNumber,
            lastSynced,
            currentConsumption = currentConsumption,
            monthlyBill = monthlyBill,
            dueDate = latestBill?.DueDate,
            outstandingBalance = outstandingBalance,

lastPayment = latestPayment?.Amount ?? 0m,

paidOn = latestPayment?.Timestamp,
        });
    }

    // ==========================================
    // ZONE DASHBOARD - ZONE ADMIN ONLY
    // ==========================================

    [Authorize(Roles = "ZoneAdmin")]
    [HttpGet("zone-dashboard")]
    public async Task<IActionResult> GetZoneDashboard(
        int zoneId)
    {
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        // Use authenticated admin's assigned zone

        if (currentUser.ZoneId == null)
            return Forbid();

        zoneId = currentUser.ZoneId.Value;

        var zone = await db.Zones.AsNoTracking().FirstOrDefaultAsync(z => z.Id == zoneId);

        if (zone == null)
            return NotFound();

        var meters = db.Meters
            .Where(x => x.ZoneId == zoneId);

        var activeMeters = await meters
            .CountAsync(x => x.Status == "Active");

        var pendingAlerts = await db.Alerts.CountAsync(
    x => x.ZoneId == zoneId &&
         x.Status != "Resolved");

        var meterIds = await meters
            .Select(x => x.Id)
            .ToListAsync();

        var readings = db.Readings.AsNoTracking().Where(r => r.Date >= cutoff).Where(
            x => meterIds.Contains(x.MeterId));

        var now = DateTime.UtcNow;

        var monthStart = new DateTime(
            now.Year, now.Month, 1);

        var previousMonthStart =
            monthStart.AddMonths(-1);

        var previousEnd = now.AddMonths(-1);

        var current = await readings
            .Where(x => x.Date >= monthStart
                    && x.Date <= now)
            .SumAsync(x => x.Units);

        var previous = await readings
            .Where(x => x.Date >= previousMonthStart
                    && x.Date <= previousEnd)
            .SumAsync(x => x.Units);

        return Ok(new
        {
            zone = zone.Name,
            activeMeters,
            averageUsage = Math.Round(
                current / Math.Max(1, meterIds.Count), 2),
            usageChange = previous == 0 ? 0 :
                Math.Round(
                    (current - previous) / previous * 100, 2),
            pendingAlerts
        });
    }

    // ==========================================
    // ENTERPRISE DASHBOARD - ENTERPRISE ONLY
    // ==========================================

    [Authorize(Roles = "Enterprise")]
    [HttpGet("enterprise-dashboard")]
    public async Task<IActionResult> EnterpriseDashboard()
    {
        return Ok(new
        {
            totalZones = await db.Zones.CountAsync(),

            totalMeters = await db.Meters.AsNoTracking().CountAsync(),

            criticalAlerts = await db.Alerts.CountAsync(
    x => x.Severity == "Critical"
      && x.Status != "Resolved"),

            recentAlerts = await db.Alerts.AsNoTracking()
    .Where(x =>
        x.Severity == "Critical"
        && x.Status != "Resolved")
    .OrderByDescending(x => x.Timestamp)
    .Take(5)
    .ToListAsync()
        });
    }

    // ==========================================
    // ZONE COMPARISON - ENTERPRISE ONLY
    // ==========================================

    [Authorize(Roles = "Enterprise")]
    [HttpGet("zone-comparison")]
    public async Task<IActionResult> ZoneComparison(
        string period = "Month")
    {
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        var now = DateTime.UtcNow;

        var start = period switch
        {
            "Week" => now.Date.AddDays(-6),

            "Year" => new DateTime(
                now.Year, 1, 1),

            _ => new DateTime(
                now.Year, now.Month, 1)
        };

        var zones = await db.Zones.AsNoTracking().ToListAsync();

        var result = new List<object>();

        foreach (var zone in zones)
        {
            var meterIds = await db.Meters.AsNoTracking()
                .Where(x => x.ZoneId == zone.Id)
                .Select(x => x.Id)
                .ToListAsync();

            var total = await db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
                .Where(x => meterIds.Contains(x.MeterId)
                         && x.Date >= start
                         && x.Date <= now)
                .SumAsync(x => x.Units);

            result.Add(new
            {
                label = zone.Name,
                current = Math.Round(total, 2),
                previous = Math.Round(
                    total / Math.Max(1, meterIds.Count), 2)
            });
        }

        return Ok(result);
    }
    [HttpGet("calculated-consumption")]
    public async Task<IActionResult>
        GetCalculatedConsumption(
            string range = "Month",
            DateTime? endDate = null,
            int? userId = null,
            int? zoneId = null,
            int? meterId = null)
    {
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        if (!new[] {
            "Day", "Week", "Month", "Year"
        }.Contains(range))
        {
            return BadRequest(new
            {
                message = "Invalid chart range."
            });
        }

        if (currentUser.IsConsumer)
        {
            userId = currentUser.UserId;
        }

        if (currentUser.IsZoneAdmin)
        {
            zoneId = currentUser.ZoneId;

            if (zoneId == null)
                return Forbid();
        }

        var query =
            from reading in db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            join meter in db.Meters
                on reading.MeterId equals meter.Id
            select new
            {
                reading.Date,
                reading.Units,
                meter.UserId,
                meter.ZoneId,
                MeterId = meter.Id
            };

        if (userId.HasValue)
            query = query.Where(r => r.UserId == userId);

        if (zoneId.HasValue)
            query = query.Where(r => r.ZoneId == zoneId);

        if (meterId.HasValue)
            query = query.Where(r => r.MeterId == meterId);

        var date = endDate?.Date ?? Today;

        var start = range switch
        {
            "Day" => date.Date,

            "Week" => date.AddDays(-6),

            "Month" => new DateTime(
                date.Year, date.Month, 1),

            _ => new DateTime(
                date.Year, 1, 1)
        };

        var end = range switch
        {
            "Month" => start.AddMonths(1),
            "Year" => start.AddYears(1),
            _ => date.AddDays(1)
        };

        var readings = await query
            .Where(r =>
                r.Date >= start &&
                r.Date < end &&
                r.Date < date.AddDays(1))
            .Select(r => new ConsumptionSample(
                r.Date,
                (decimal)r.Units))
            .ToListAsync();

        return Ok(
            ConsumptionAggregator.Group(
                readings,
                range,
                date));
    }
    [Authorize(Roles = "Enterprise")]
    [HttpGet("zone-map")]
    public async Task<IActionResult> GetZoneMap()
    {
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        var now = DateTime.UtcNow;

        var start = new DateTime(
            now.Year,
            now.Month,
            1);

        var end = start.AddMonths(1);

        var zones = await db.Zones
            .Select(z => new
            {
                z.Id,
                z.Name,
                z.Latitude,
                z.Longitude,

                TotalUsers = db.Users.Count(
                    u => u.ZoneId == z.Id),

               CriticalAlerts = db.Alerts.Count(
    a => a.ZoneId == z.Id &&
        a.Severity == "Critical" &&
        a.Status != "Resolved"),

                Consumption =
                    (from r in db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
                    join m in db.Meters
                        on r.MeterId equals m.Id
                    where m.ZoneId == z.Id &&
                        r.Date >= start &&
                        r.Date < end
                    select (decimal?)r.Units)
                    .Sum() ?? 0
            })
            .ToListAsync();

        return Ok(zones);
    }
    [Authorize(Roles = "Enterprise")]
    [HttpGet("customers-by-zone")]
    public async Task<IActionResult> GetCustomersByZone()
    {
        var zones = await db.Zones.AsNoTracking()
            .OrderBy(z => z.Name)
            .Select(z => new
            {
                z.Id,
                z.Name,
                Customers = db.Users.Count(u => u.ZoneId == z.Id && u.Role == "Consumer"),
            })
            .ToListAsync(HttpContext.RequestAborted);

        return Ok(zones);
    }

    [Authorize(Roles = "Enterprise")]
    [HttpGet("user-status")]
    public async Task<IActionResult> GetUserStatus(
        int year)
    {
        if (year < 2000 || year > 2100)
        {
            return BadRequest(new
            {
                message = "Invalid year."
            });
        }

        var yearEnd = new DateTime(
            year + 1,
            1,
            1);

        var users = db.Users
            .Where(u =>
                u.CreatedAt < yearEnd);

        var active = await users.CountAsync(u =>
            u.DeactivatedAt == null ||
            u.DeactivatedAt >= yearEnd);

        var deactivated =
            await users.CountAsync(u =>
                u.DeactivatedAt != null &&
                u.DeactivatedAt < yearEnd);

        return Ok(new
        {
            year,
            active,
            deactivated
        });
    }
    [Authorize(Roles = "ZoneAdmin")]
[HttpGet("zone-billing-summary")]
public async Task<IActionResult> GetZoneBillingSummary()
{
    var zoneId = currentUser.ZoneId;

    if (zoneId == null)
        return Forbid();

    var bills =
        from bill in db.Bills
        join user in db.Users
            on bill.UserId equals user.Id
        where user.ZoneId == zoneId
        select bill;

    var totalBilled = await bills
        .SumAsync(b => (decimal?)b.Amount)
        ?? 0m;

    var outstanding = await bills
        .Where(b =>
            b.Status == "Pending"
            || b.Status == "Overdue")
        .SumAsync(b => (decimal?)b.Amount)
        ?? 0m;

    var payments =
        from payment in db.Payments
        join user in db.Users
            on payment.UserId equals user.Id
        where user.ZoneId == zoneId
            && payment.Status == "Success"
        select payment;

    var collected = await payments
        .SumAsync(p => (decimal?)p.Amount)
        ?? 0m;

    var overdueCount = await bills
        .CountAsync(b =>
            b.Status == "Overdue");

    return Ok(new
    {
        totalBilled,
        outstanding,
        collected,
        overdueCount
    });
}
}
