using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize(Roles = "Enterprise,ZoneAdmin")]
[ApiController]
[Route("api/reports")]
public class ReportsController(
    MdmsDbContext db,
    CurrentUserService current)
    : ControllerBase
{
    [HttpGet("readings")]
    public async Task<IActionResult> GetReport(
        DateTime from,
        DateTime to,
        int? meterId,
        int? zoneId)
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

        var query =
            from reading in db.Readings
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
                reading.Date,
                reading.Units,
                reading.Value,
                reading.Notes
            };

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

        return Ok(rows);
    }
}