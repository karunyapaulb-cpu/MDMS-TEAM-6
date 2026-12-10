using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;

using MDMS.API.Data;
using MDMS.API.Models;
using MDMS.API.DTOs;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize(Roles = "Enterprise,ZoneAdmin")]
[ApiController]
[Route("api/zones")]
public class ZonesController(
    MdmsDbContext db,
    CurrentUserService current,
    IPasswordHasher<User> passwordHasher,
    EmailService emailService,
    AuditService audit,
    ILogger<ZonesController> logger)
    : ControllerBase
{
    // GET ALL ZONES

    [HttpGet]
    public async Task<IActionResult> GetZones()
    {
        var query = db.Zones.AsQueryable();

        if (current.IsZoneAdmin)
        {
            if (current.ZoneId == null)
                return Forbid();

            query = query.Where(
                z => z.Id == current.ZoneId);
        }

        var zones = await query.Select(z => new
        {
            z.Id,
            z.Name,
            z.Location,
            z.Pincode,
            z.Description,
            z.Admin,
            z.Status,
            z.Latitude,
            z.Longitude,

            TotalMeters = db.Meters.Count(
                m => m.ZoneId == z.Id),

            ActiveMeters = db.Meters.Count(
                m => m.ZoneId == z.Id &&
                     m.Status == "Active"),

            TotalUsers = db.Users.Count(
                u => u.ZoneId == z.Id &&
                     u.Role == "Consumer")
        }).ToListAsync();

        return Ok(zones);
    }

    // GET SINGLE ZONE

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetZone(int id)
    {
        if (!current.CanAccessZone(id))
            return Forbid();

        var zone = await db.Zones.FindAsync(id);

        if (zone == null)
            return NotFound();

        return Ok(zone);
    }

    // CREATE ZONE AND ZONE ADMIN

    [Authorize(Roles = "Enterprise")]
    [HttpPost]
    public async Task<IActionResult> CreateZone(
        CreateZoneRequest request)
    {
        var name = request.Name.Trim();

        var email = request.AdminEmail
            .Trim()
            .ToLowerInvariant();

        if (await db.Zones.AnyAsync(
            z => z.Name.ToLower() == name.ToLower()))
        {
            return Conflict(new
            {
                message = "Zone name already exists."
            });
        }

        if (await db.Users.AnyAsync(
            u => u.Email == email))
        {
            return Conflict(new
            {
                message = "Admin email already exists."
            });
        }

        await using var transaction =
            await db.Database.BeginTransactionAsync();

        var zone = new Zone
        {
            Name = name,
            Location = request.Location.Trim(),
            Pincode = request.Pincode.Trim(),
            Description = request.Description?.Trim() ?? "",
            Admin = request.AdminName.Trim(),
            Status = "Active",
            Latitude = request.Latitude,
            Longitude = request.Longitude
        };

        db.Zones.Add(zone);

        await db.SaveChangesAsync();

        var admin = new User
        {
            Name = request.AdminName.Trim(),
            Email = email,
            Phone = request.AdminPhone.Trim(),
            Role = "ZoneAdmin",
            ZoneId = zone.Id,
            Status = "Active",
            CreatedAt = DateTime.UtcNow,
            SecurityStamp = Guid.NewGuid().ToString(),
            EmailEnabled = true,
            SmsEnabled = true
        };

        admin.PasswordHash =
            passwordHasher.HashPassword(
                admin,
                PasswordGenerator.Generate());

        var setupToken = PasswordResetLink.Issue(
            admin, TimeSpan.FromHours(PasswordResetLink.SetupHours));

        db.Users.Add(admin);

        var settings = new Setting
        {
            ZoneId = zone.Id,
            HighConsumption = 100,
            LowConsumption = 5,
            AbnormalFrequency = 10,
            InactiveDuration = 24,
            EmailEnabled = true,
            SmsEnabled = true,
            RetentionDays = 365
        };

        db.Settings.Add(settings);

        audit.Add(
            "Create",
            $"Zone: {zone.Name}");

        audit.Add(
            "Create",
            $"Zone Admin: {admin.Email}");

        await db.SaveChangesAsync();

        await transaction.CommitAsync();

        bool emailSent = true;

        try
        {
            await emailService.SendPasswordSetupAsync(
                admin.Email,
                admin.Name,
                setupToken);
        }
        catch (Exception ex)
        {
            emailSent = false;

            logger.LogError(
                ex,
                "Password setup email failed for admin {UserId}",
                admin.Id);
        }

        return Ok(new
        {
            zone,
            adminId = admin.Id,
            adminEmail = admin.Email,
            emailSent,

            message = emailSent
                ? "Zone created and the administrator's password setup link sent."
                : "Zone created, but the setup email failed. The administrator can use Forgot password to request a link."
        });
    }

    // UPDATE ZONE

    [Authorize(Roles = "Enterprise")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateZone(
        int id,
        UpdateZoneRequest request)
    {
        var zone = await db.Zones.FindAsync(id);

        if (zone == null)
            return NotFound();

        var name = request.Name.Trim();

        if (await db.Zones.AnyAsync(z =>
            z.Id != id &&
            z.Name.ToLower() == name.ToLower()))
        {
            return Conflict(new
            {
                message = "Zone name already exists."
            });
        }

        zone.Name = name;
        zone.Location = request.Location.Trim();
        zone.Pincode = request.Pincode.Trim();
        zone.Description =
            request.Description?.Trim() ?? "";

        zone.Latitude = request.Latitude;
        zone.Longitude = request.Longitude;

        audit.Add(
            "Update",
            $"Zone: {zone.Name}");

        await db.SaveChangesAsync();

        return Ok(zone);
    }

    // GET DEACTIVATION IMPACT

    [Authorize(Roles = "Enterprise")]
    [HttpGet("{id:int}/impact")]
    public async Task<IActionResult> GetZoneImpact(
        int id)
    {
        var zone = await db.Zones.FindAsync(id);

        if (zone == null)
            return NotFound();

        var affectedMeters =
            await db.Meters.CountAsync(m =>
                m.ZoneId == id &&
                m.Status == "Active");

        var affectedUsers =
            await db.Users.CountAsync(u =>
                u.ZoneId == id &&
                u.Status == "Active");

        return Ok(new
        {
            zoneId = id,
            zoneName = zone.Name,
            affectedMeters,
            affectedUsers
        });
    }

    // ACTIVATE OR DEACTIVATE ZONE

    [Authorize(Roles = "Enterprise")]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateZoneStatus(
        int id,
        StatusRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var zone = await db.Zones.FindAsync(id);

        if (zone == null)
            return NotFound();

        if (request.Status != "Active" &&
            request.Status != "Deactivated")
        {
            return BadRequest(new
            {
                message = "Invalid status."
            });
        }

        if (zone.Status == request.Status)
        {
            return Ok(new
            {
                message = "Zone status is unchanged."
            });
        }

        zone.Status = request.Status;

        int affectedMeters = 0;
        int affectedUsers = 0;

        if (request.Status == "Deactivated")
        {
            var meters = await db.Meters
                .Where(m =>
                    m.ZoneId == id &&
                    m.Status == "Active")
                .ToListAsync();

            foreach (var meter in meters)
            {
                meter.Status = "Deactivated";
                meter.DeactivatedBy = AccountStatus.Zone;
            }

            affectedMeters = meters.Count;

            var users = await db.Users
                .Where(u =>
                    u.ZoneId == id &&
                    u.Role != "Enterprise" &&
                    u.Status == "Active")
                .ToListAsync();

            foreach (var user in users)
                AccountStatus.Set(user, "Deactivated", AccountStatus.Zone, audit);

            affectedUsers = users.Count;
        }
        else
        {
            var users = await db.Users.Where(u => u.ZoneId == id).ToListAsync();
            foreach (var user in users.Where(u => u.Status == "Deactivated" && u.DeactivatedBy == AccountStatus.Zone))
            {
                AccountStatus.Set(user, "Active", null, audit);
                affectedUsers++;
            }

            var activeOwnerIds = users.Where(u => u.Status == "Active").Select(u => u.Id).ToArray();
            var meters = await db.Meters.Where(m => m.ZoneId == id
                && m.Status == "Deactivated" && m.DeactivatedBy == AccountStatus.Zone
                && activeOwnerIds.Contains(m.UserId)).ToListAsync();

            foreach (var meter in meters)
            {
                meter.Status = "Active";
                meter.DeactivatedBy = null;
            }
            affectedMeters = meters.Count;
        }

        audit.Add(
            request.Status == "Active"
                ? "Activate"
                : "Deactivate",
            $"Zone: {zone.Name}");

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new
        {
            message = request.Status == "Active"
                ? $"Zone activated. Restored {affectedUsers} user account(s) and {affectedMeters} meter(s)."
                : "Zone and its active users and meters deactivated.",
            affectedMeters,
            affectedUsers
        });
    }
    [HttpGet("paged")]
    public async Task<IActionResult> GetPagedZones(
        string? search,
        string? status,
        int page = 1,
        int pageSize = 10,
        string sortBy = "id",
        string sortDirection = "asc")
    {
        var query = db.Zones
            .AsNoTracking()
            .AsQueryable();

        if (current.IsZoneAdmin)
        {
            if (current.ZoneId == null)
                return Forbid();

            query = query.Where(
                z => z.Id == current.ZoneId);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();

            query = query.Where(z =>
                z.Name.ToLower().Contains(search.ToLowerInvariant()) ||
                z.Location.ToLower().Contains(search.ToLowerInvariant()) ||
                z.Pincode.ToLower().Contains(search.ToLowerInvariant()) ||
                z.Admin.ToLower().Contains(search.ToLowerInvariant()));
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                z => z.Status == status);
        }

        var result = query.Select(z => new
        {
            z.Id,
            z.Name,
            z.Location,
            z.Pincode,
            z.Description,
            z.Admin,
            z.Status,
            z.Latitude,
            z.Longitude,

            TotalMeters = db.Meters.Count(
                m => m.ZoneId == z.Id),

            ActiveMeters = db.Meters.Count(
                m => m.ZoneId == z.Id &&
                    m.Status == "Active"),

            TotalUsers = db.Users.Count(
                u => u.ZoneId == z.Id &&
                    u.Role == "Consumer")
        });

        var descending =
            sortDirection == "desc";

        var sorted = sortBy switch
        {
            "name" => descending
                ? result.OrderByDescending(z => z.Name)
                : result.OrderBy(z => z.Name),

            "location" => descending
                ? result.OrderByDescending(z => z.Location)
                : result.OrderBy(z => z.Location),

            "pincode" => descending
                ? result.OrderByDescending(z => z.Pincode)
                : result.OrderBy(z => z.Pincode),

            "admin" => descending
                ? result.OrderByDescending(z => z.Admin)
                : result.OrderBy(z => z.Admin),

            "totalMeters" => descending
                ? result.OrderByDescending(z => z.TotalMeters)
                : result.OrderBy(z => z.TotalMeters),

            "status" => descending
                ? result.OrderByDescending(z => z.Status)
                : result.OrderBy(z => z.Status),

            _ => descending
                ? result.OrderByDescending(z => z.Id)
                : result.OrderBy(z => z.Id)
        };

        return Ok(
            await sorted
                .ThenBy(z => z.Id)
                .ToPagedResultAsync(
                    page,
                    pageSize));
    }
}
