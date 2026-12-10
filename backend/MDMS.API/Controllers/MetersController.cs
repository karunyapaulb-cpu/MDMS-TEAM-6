using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using Microsoft.AspNetCore.Authorization;
using MDMS.API.Services;
using MDMS.API.DTOs;
using MDMS.API.Models;

namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/meters")]
public class MetersController(
    MdmsDbContext db,
    CurrentUserService current,
    EnterprisePolicyService policies,
    AuditService audit)
    : ControllerBase
{
    // ==========================================
    // GET ALL METERS
    // ==========================================

    [HttpGet]
    public async Task<IActionResult> GetMeters(
        int? zoneId,
        int? userId,
        string? status,
        string? search,
        int page = 1,
        int pageSize = 10,
        string sortBy = "id",
        string sortDirection = "asc")
    {
        // Role-based access restrictions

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

        // Pagination validation

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        // Join meters, users and zones

        var query =
            from meter in db.Meters
            join user in db.Users
                on meter.UserId equals user.Id
            join zone in db.Zones
                on meter.ZoneId equals zone.Id
            select new
            {
                meter.Id,
                meter.MeterNumber,
                meter.UserId,
                meter.ZoneId,
                Owner = user.Name,
                Zone = zone.Name,
                meter.Status,
                meter.LastReading,
                meter.Address,
                meter.InstalledDate,
                meter.TariffCategory
            };

        // Filtering

        if (zoneId.HasValue)
            query = query.Where(x => x.ZoneId == zoneId);

        if (userId.HasValue)
            query = query.Where(x => x.UserId == userId);

        if (!string.IsNullOrEmpty(status))
            query = query.Where(x => x.Status == status);

        if (!string.IsNullOrEmpty(search))
            query = query.Where(
                x => x.MeterNumber.ToLower().Contains(search.ToLowerInvariant())
                  || x.Owner.ToLower().Contains(search.ToLowerInvariant()));

        // Total matching records

        int total = await query.CountAsync();

        // Sorting

        bool desc = string.Equals(
            sortDirection,
            "desc",
            StringComparison.OrdinalIgnoreCase);

        var sortedQuery = sortBy switch
        {
            "meterNumber" => desc
                ? query.OrderByDescending(x => x.MeterNumber)
                : query.OrderBy(x => x.MeterNumber),

            "owner" => desc
                ? query.OrderByDescending(x => x.Owner)
                : query.OrderBy(x => x.Owner),

            "lastReading" => desc
                ? query.OrderByDescending(x => x.LastReading)
                : query.OrderBy(x => x.LastReading),

            _ => desc
                ? query.OrderByDescending(x => x.Id)
                : query.OrderBy(x => x.Id)
        };

        // Pagination

        return Ok(await sortedQuery
            .ThenBy(x => x.Id)
            .ToPagedResultAsync(page, pageSize, HttpContext.RequestAborted));
    }

    // ==========================================
    // GET INDIVIDUAL METER
    // ==========================================

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetMeter(int id)
    {
        var meter = await db.Meters.FindAsync(id);

        if (meter == null)
            return NotFound();

        // Ownership verification

        if (!current.CanAccessMeter(
            meter.ZoneId,
            meter.UserId))
        {
            return Forbid();
        }

        return Ok(meter);
    }

    // ==========================================
    // GET INDIVIDUAL METER READINGS
    // ==========================================

    [HttpGet("{id:int}/readings")]
    public async Task<IActionResult> GetReadings(int id)
    {
        var meter = await db.Meters.FindAsync(id);

        if (meter == null)
            return NotFound();

        // Ownership verification

        if (!current.CanAccessMeter(
            meter.ZoneId,
            meter.UserId))
        {
            return Forbid();
        }

        var cutoff = await policies.GetReadingCutoffAsync(HttpContext.RequestAborted);
        var readings = await db.Readings.Where(r => r.Date >= cutoff)
            .Where(x => x.MeterId == id)
            .OrderBy(x => x.Date)
            .ToListAsync();

        return Ok(readings);
    }

    // ==========================================
    // STEP 43 - CREATE METER
    // ==========================================

    [Authorize(Roles = "ZoneAdmin")]
    [RequirePermission(PermissionCatalog.ManageMeters)]
    [HttpPost]
    public async Task<IActionResult> CreateMeter(
        MeterRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        // Verify customer

        var owner = await db.Users.FindAsync(
            request.UserId);

        if (owner == null ||
            owner.Role != "Consumer" ||
            owner.Status != "Active")
        {
            return BadRequest(new
            {
                message = "Select an active customer."
            });
        }

        // Verify customer belongs to the same zone

        if (owner.ZoneId != current.ZoneId)
            return Forbid();

        // Verify zone is active

        var zone = await db.Zones.FindAsync(
            current.ZoneId.Value);

        if (zone?.Status != "Active")
        {
            return BadRequest(new
            {
                message = "The zone must be active."
            });
        }

        // Check duplicate meter number

        var meterNumber = request.MeterNumber.Trim();

        if (await db.Meters.AnyAsync(
            m => m.MeterNumber == meterNumber))
        {
            return Conflict(new
            {
                message = "Meter number already exists."
            });
        }

        // Create meter

        var meter = new Meter
        {
            MeterNumber = meterNumber,
            UserId = owner.Id,
            ZoneId = current.ZoneId.Value,
            Address = request.Address.Trim(),
            TariffCategory = request.TariffCategory.Trim(),
            Status = "Active",
            InstalledDate = DateTime.UtcNow,
            LastReading = 0
        };

        db.Meters.Add(meter);
        audit.Add(AuditActions.Create, $"Meter {meter.MeterNumber}");

        await db.SaveChangesAsync();

        return Ok(meter);
    }

    // ==========================================
    // STEP 44 - UPDATE METER
    // ==========================================

    [Authorize(Roles = "Enterprise,ZoneAdmin")]
    [RequirePermission(PermissionCatalog.ManageMeters)]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateMeter(
        int id,
        MeterRequest request)
    {
        var meter = await db.Meters.FindAsync(id);

        if (meter == null)
            return NotFound();

        // Verify zone access

        if (!current.CanAccessZone(meter.ZoneId))
            return Forbid();

        // Verify customer

        var owner = await db.Users.FindAsync(
            request.UserId);

        if (owner == null ||
            owner.Role != "Consumer" ||
            owner.ZoneId != meter.ZoneId ||
            owner.Status != "Active")
        {
            return BadRequest(new
            {
                message =
                    "Select an active customer from the same zone."
            });
        }

        // Check duplicate meter number

        var meterNumber = request.MeterNumber.Trim();

        if (await db.Meters.AnyAsync(m =>
            m.Id != id &&
            m.MeterNumber == meterNumber))
        {
            return Conflict(new
            {
                message = "Meter number already exists."
            });
        }

        // Update meter details

        meter.MeterNumber = meterNumber;
        meter.UserId = owner.Id;
        meter.Address = request.Address.Trim();
        meter.TariffCategory = request.TariffCategory.Trim();
        audit.Add(AuditActions.Update, $"Meter {meter.MeterNumber}");

        await db.SaveChangesAsync();

        return Ok(meter);
    }

    // ==========================================
    // STEP 45 - ACTIVATE / DEACTIVATE METER
    // ==========================================

    [Authorize(Roles = "Enterprise,ZoneAdmin")]
    [RequirePermission(PermissionCatalog.ManageMeters)]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        StatusRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var meter = await db.Meters.FindAsync(id);

        if (meter == null)
            return NotFound();

        // Verify zone access

        if (!current.CanAccessZone(meter.ZoneId))
            return Forbid();

        // Validate status

        if (request.Status != "Active" &&
            request.Status != "Deactivated")
        {
            return BadRequest(new
            {
                message = "Invalid meter status."
            });
        }

        // Check customer and zone before activation

        if (request.Status == "Active")
        {
            var owner = await db.Users.FindAsync(
                meter.UserId);

            var zone = await db.Zones.FindAsync(
                meter.ZoneId);

            if (owner == null || owner.Role != "Consumer" || owner.ZoneId != meter.ZoneId
                || (owner.Status != "Active" && owner.DeactivatedBy != AccountStatus.Meter)
                || zone?.Status != "Active")
            {
                return BadRequest(new
                {
                    message =
                        "The zone must be active and the customer must be active or suspended because their meters were deactivated."
                });
            }
        }

        // Update status

        meter.Status = request.Status;
        meter.DeactivatedBy = null;
        audit.Add(meter.Status == "Active" ? AuditActions.Activate : AuditActions.Deactivate,
            $"Meter {meter.MeterNumber}");

        await SyncMeterOwnersAsync([meter.UserId]);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(meter);
    }

    // ==========================================
    // STEP 46 - BULK DEACTIVATE METERS
    // ==========================================

    [Authorize(Roles = "ZoneAdmin")]
    [RequirePermission(PermissionCatalog.ManageMeters)]
    [HttpPost("bulk-deactivate")]
    public async Task<IActionResult> BulkDeactivate(
        BulkDeactivateRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);

        // Remove duplicate IDs

        var ids = request.Ids
            .Distinct()
            .ToArray();

        if (ids.Length == 0)
        {
            return BadRequest(new
            {
                message = "Select at least one meter."
            });
        }

        // Retrieve selected meters

        var meters = await db.Meters
            .Where(m => ids.Contains(m.Id))
            .ToListAsync();

        // Verify all selected meters exist

        if (meters.Count != ids.Length)
            return NotFound();

        // Verify all meters belong to the admin's zone

        if (meters.Any(
            m => m.ZoneId != current.ZoneId))
        {
            return Forbid();
        }

        // Deactivate selected meters

        foreach (var meter in meters)
        {
            meter.Status = "Deactivated";
            meter.DeactivatedBy = null;
        }

        audit.Add(AuditActions.Deactivate, $"Bulk meters: {string.Join(", ", ids)}");
        await SyncMeterOwnersAsync(meters.Select(m => m.UserId).Distinct().ToArray());
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new
        {
            message = "Selected meters deactivated.",
            count = meters.Count
        });
    }

    private async Task SyncMeterOwnersAsync(int[] ownerIds)
    {
        var owners = await db.Users
            .Where(u => ownerIds.Contains(u.Id) && u.Role == "Consumer")
            .ToListAsync();
        var meters = (await db.Meters.Where(m => ownerIds.Contains(m.UserId)).ToListAsync())
            .ToLookup(m => m.UserId);

        foreach (var owner in owners)
        {
            var hasActiveMeter = meters[owner.Id].Any(m => m.ZoneId == owner.ZoneId && m.Status == "Active");
            if (!hasActiveMeter && owner.Status == "Active")
                AccountStatus.Set(owner, "Deactivated", AccountStatus.Meter, audit);
            else if (hasActiveMeter && owner.Status == "Deactivated" && owner.DeactivatedBy == AccountStatus.Meter)
                AccountStatus.Set(owner, "Active", null, audit);
        }
    }
}
