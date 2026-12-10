using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using Microsoft.AspNetCore.Authorization;
using MDMS.API.Services;
namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api")]
public class MonitoringController(
    MdmsDbContext db,
    CurrentUserService current,
    EnterprisePolicyService policies)
    : ControllerBase
{

    [Authorize(Roles = "Enterprise,ZoneAdmin")]
    [HttpGet("alerts")]
    public async Task<IActionResult> GetAlerts(
        int? zoneId, string? severity, string? status)
    {
        if (current.IsZoneAdmin)
    {
        zoneId = current.ZoneId;

        if (zoneId == null)
            return Forbid();
    }
        var query = db.Alerts.AsNoTracking();

        if (zoneId.HasValue)
            query = query.Where(x => x.ZoneId == zoneId);

        if (!string.IsNullOrEmpty(severity))
            query = query.Where(x => x.Severity == severity);

        if (!string.IsNullOrEmpty(status))
            query = query.Where(x => x.Status == status);

        return Ok(await query
            .OrderByDescending(x => x.Timestamp)
            .ToListAsync());
    }

    [HttpGet("notifications")]
    public async Task<IActionResult> GetNotifications(
        int userId, bool unreadOnly = false)
    {
        userId = current.UserId;

        var query = db.Notifications.AsNoTracking()
            .Where(x => x.UserId == userId);

        if (unreadOnly)
            query = query.Where(x => !x.IsRead);

        return Ok(await query
            .OrderByDescending(x => x.Timestamp)
            .ToListAsync());
    }

    [Authorize(Roles = "Enterprise")]
    [HttpGet("audit-logs")]
    public async Task<IActionResult> GetAuditLogs(
        string? user, string? status, DateTime? date)
    {
        var cutoff = await policies.GetAuditCutoffAsync(HttpContext.RequestAborted);
        var query = db.AuditLogs.AsNoTracking().Where(a => a.Timestamp >= cutoff);

        if (!string.IsNullOrEmpty(user))
            query = query.Where(x => x.User.Contains(user));

        if (!string.IsNullOrEmpty(status))
            query = query.Where(x => x.Status == status);

        if (date.HasValue)
            query = query.Where(
                x => x.Timestamp.Date == date.Value.Date);

        return Ok(await query
            .OrderByDescending(x => x.Timestamp)
            .ToListAsync());
    }

    [Authorize(Roles = "Enterprise,ZoneAdmin")]
    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings(int? zoneId)
    {
        if (current.IsZoneAdmin)
    {
        zoneId = current.ZoneId;

        if (zoneId == null)
            return Forbid();
    }
        var settings = await db.Settings.AsNoTracking()
            .FirstOrDefaultAsync(x => x.ZoneId == zoneId);

        return settings == null
            ? NotFound()
            : Ok(settings);
    }
    [Authorize(Roles = "Enterprise,ZoneAdmin")]
    [HttpGet("alerts/paged")]
    public async Task<IActionResult> GetPagedAlerts(
        int? zoneId,
        string? severity,
        string? status,
        string? search,
        int page = 1,
        int pageSize = 10,
        string sortBy = "timestamp",
        string sortDirection = "desc")
    {
        if (current.IsZoneAdmin)
        {
            zoneId = current.ZoneId;

            if (zoneId == null)
                return Forbid();
        }

        var query = db.Alerts
            .AsNoTracking()
            .AsQueryable();

        if (zoneId.HasValue)
        {
            query = query.Where(
                a => a.ZoneId == zoneId);
        }

        if (!string.IsNullOrWhiteSpace(severity))
        {
            query = query.Where(
                a => a.Severity == severity);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                a => a.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(
                a => a.Message.ToLower().Contains(search.ToLowerInvariant()));
        }

        var descending =
            sortDirection == "desc";

        var sorted = sortBy switch
        {
            "message" => descending
                ? query.OrderByDescending(a => a.Message)
                : query.OrderBy(a => a.Message),

            "severity" => descending
                ? query.OrderByDescending(a => a.Severity)
                : query.OrderBy(a => a.Severity),

            "status" => descending
                ? query.OrderByDescending(a => a.Status)
                : query.OrderBy(a => a.Status),

            _ => descending
                ? query.OrderByDescending(a => a.Timestamp)
                : query.OrderBy(a => a.Timestamp)
        };

        return Ok(
            await sorted
                .ThenBy(a => a.Id)
                .ToPagedResultAsync(
                    page,
                    pageSize));
    }
    [Authorize(Roles = "Enterprise")]
[HttpGet("audit-logs/paged")]
public async Task<IActionResult> GetPagedAuditLogs(
    string? search,
    string? status,
    string? user,
    string? action,
    DateTime? date,
    int page = 1,
    int pageSize = 10,
    string sortBy = "timestamp",
    string sortDirection = "desc")
{
    var cutoff = await policies.GetAuditCutoffAsync(HttpContext.RequestAborted);
    var query = db.AuditLogs
        .AsNoTracking()
        .Where(a => a.Timestamp >= cutoff)
        .AsQueryable();

    if (!string.IsNullOrWhiteSpace(search))
    {
        query = query.Where(a =>
            a.User.ToLower().Contains(search.ToLowerInvariant()) ||
            a.Action.ToLower().Contains(search.ToLowerInvariant()) ||
            a.Resource.ToLower().Contains(search.ToLowerInvariant()));
    }

    if (!string.IsNullOrWhiteSpace(status))
    {
        query = query.Where(
            a => a.Status == status);
    }

    if (!string.IsNullOrWhiteSpace(user))
    {
        query = query.Where(
            a => a.User.Contains(user));
    }

    if (!string.IsNullOrWhiteSpace(action))
    {
        query = query.Where(
            a => a.Action == action);
    }

    if (date.HasValue)
    {
        var start = date.Value.Date;
        var end = start.AddDays(1);

        query = query.Where(a =>
            a.Timestamp >= start &&
            a.Timestamp < end);
    }

    var descending =
        sortDirection == "desc";

    var sorted = sortBy switch
    {
        "user" => descending
            ? query.OrderByDescending(a => a.User)
            : query.OrderBy(a => a.User),

        "action" => descending
            ? query.OrderByDescending(a => a.Action)
            : query.OrderBy(a => a.Action),

        "resource" => descending
            ? query.OrderByDescending(a => a.Resource)
            : query.OrderBy(a => a.Resource),

        "status" => descending
            ? query.OrderByDescending(a => a.Status)
            : query.OrderBy(a => a.Status),

        _ => descending
            ? query.OrderByDescending(a => a.Timestamp)
            : query.OrderBy(a => a.Timestamp)
    };

    return Ok(
        await sorted
            .ThenBy(a => a.Id)
            .ToPagedResultAsync(
                page,
                pageSize));
}
}
