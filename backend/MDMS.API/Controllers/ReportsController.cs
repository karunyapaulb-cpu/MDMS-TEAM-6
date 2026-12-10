using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize(Roles = "Enterprise,ZoneAdmin,Consumer")]
[ApiController]
[Route("api/reports")]
public class ReportsController(
    MdmsDbContext db,
    CurrentUserService current,
    EnterprisePolicyService policies,
    AuditService audit)
    : ControllerBase
{
    [Authorize(Roles = "Enterprise,ZoneAdmin")]
    [HttpGet("readings")]
    public Task<IActionResult> GetReport(DateTime from, DateTime to, int? meterId, int? zoneId)
        => GetReportAsync(from, to, meterId, zoneId, exporting: false);

    [RequirePermission(PermissionCatalog.ExportReports)]
    [HttpGet("readings/export")]
    public Task<IActionResult> ExportReport(DateTime from, DateTime to, int? meterId, int? zoneId)
        => GetReportAsync(from, to, meterId, zoneId, exporting: true);

    private async Task<IActionResult> GetReportAsync(
        DateTime from, DateTime to, int? meterId, int? zoneId, bool exporting)
    {
        if (from.Date > to.Date)
        {
            return BadRequest(new
            {
                message = "Invalid date range."
            });
        }

        if ((to.Date - from.Date).TotalDays > 366)
        {
            return BadRequest(new
            {
                message =
                    "Report range cannot exceed 366 days."
            });
        }

        if (current.IsZoneAdmin)
        {
            zoneId = current.ZoneId;

            if (zoneId == null)
                return Forbid();
        }

        var start = from.Date;
        var end = to.Date.AddDays(1);

        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        var query =
            from reading in db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            join meter in db.Meters
                on reading.MeterId equals meter.Id
            where reading.Date >= start &&
                  reading.Date < end
            select new
            {
                reading.Id,
                reading.MeterId,
                meter.MeterNumber,
                meter.ZoneId,
                meter.UserId,
                reading.Date,
                reading.Units,
                reading.Value,
                reading.Notes
            };

        if (current.IsConsumer)
        {
            var userId = current.UserId;
            query = query.Where(r => r.UserId == userId);
        }

        if (zoneId.HasValue)
        {
            query = query.Where(
                r => r.ZoneId == zoneId);
        }

        if (meterId.HasValue)
        {
            query = query.Where(
                r => r.MeterId == meterId);
        }

        var rows = await query
            .OrderBy(r => r.Date)
            .ThenBy(r => r.Id)
            .Take(50001)
            .ToListAsync();

        if (rows.Count > 50000)
        {
            return BadRequest(new
            {
                message =
                    "Report is too large. Select a shorter range."
            });
        }

        if (exporting)
        {
            audit.Add(AuditActions.Export, "Meter reading report");
            await db.SaveChangesAsync(HttpContext.RequestAborted);
        }
        return Ok(rows.Select(r => new
        {
            r.Id, r.MeterId, r.MeterNumber, r.ZoneId, r.Date, r.Units, r.Value, r.Notes
        }));
    }
}
