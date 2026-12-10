using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using Microsoft.AspNetCore.Authorization;
using MDMS.API.Services;
namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/readings")]
public class ReadingsController(
    MdmsDbContext db,
    CurrentUserService current,
    EnterprisePolicyService policies)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetReadings(
        int? userId,
        int? zoneId,
        int? meterId,
        DateTime? from,
        DateTime? to,
        int page = 1,
        int pageSize = 10)
    {
        if (current.IsZoneAdmin)
        {
            zoneId = current.ZoneId;

            if (zoneId == null)
                return Forbid();
        }
        else if (current.IsConsumer)
        {
            userId = current.UserId;
        }
        else if (!current.IsEnterprise)
        {
            return Forbid();
        }
        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        var query =
            from reading in db.Readings.AsNoTracking().Where(r => r.Date >= cutoff)
            join meter in db.Meters
                on reading.MeterId equals meter.Id
            select new
            {
                reading.Id,
                reading.Date,
                reading.Value,
                reading.Units,
                reading.Notes,
                meter.UserId,
                meter.ZoneId,
                meter.MeterNumber,
                MeterId = meter.Id
            };

        if (userId.HasValue)
            query = query.Where(x => x.UserId == userId);

        if (zoneId.HasValue)
            query = query.Where(x => x.ZoneId == zoneId);

        if (meterId.HasValue)
            query = query.Where(x => x.MeterId == meterId);

        if (from.HasValue)
            query = query.Where(x => x.Date >= from.Value.Date);

        if (to.HasValue)
            query = query.Where(
                x => x.Date < to.Value.Date.AddDays(1));

        return Ok(await query
            .OrderByDescending(x => x.Date)
            .ThenBy(x => x.Id)
            .ToPagedResultAsync(page, pageSize, HttpContext.RequestAborted));
    }
}
