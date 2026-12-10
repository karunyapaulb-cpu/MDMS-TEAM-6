using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using Microsoft.AspNetCore.Authorization;
using MDMS.API.Services;
using MDMS.API.DTOs;
using MDMS.API.Models;
using Microsoft.AspNetCore.Identity;
using System.Text.Json.Serialization;

namespace MDMS.API.Controllers;

[Authorize(Roles = "Enterprise,ZoneAdmin")]
[ApiController]
[Route("api/users")]
public class UsersController(
    MdmsDbContext db,
    CurrentUserService current,
    IPasswordHasher<User> passwordHasher,
    EmailService emailService,
    AuditService audit,
    ILogger<UsersController> logger)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetUsers(
        int? zoneId, string? role, string? search)
    {
        if (current.IsZoneAdmin)
    {
        zoneId = current.ZoneId;
        role = "Consumer";

        if (zoneId == null)
            return Forbid();
    }
        var query = db.Users.AsQueryable();

        if (zoneId.HasValue)
            query = query.Where(
                x => x.ZoneId == zoneId);

        if (!string.IsNullOrEmpty(role))
            query = query.Where(x => x.Role == role);

        if (!string.IsNullOrEmpty(search))
            query = query.Where(
                x => x.Name.ToLower().Contains(search.ToLowerInvariant())
                  || x.Email.ToLower().Contains(search.ToLowerInvariant()));

        return Ok(await query.Select(u => new
        {
            u.Id,
            u.Name,
            u.Email,
            u.Phone,
            u.Role,
            u.ZoneId,
            u.Status,
            MeterCount = db.Meters.Count(
                m => m.UserId == u.Id)
        }).ToListAsync());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetUser(int id, bool includeAssignments = false)
    {
        var user = await db.Users.FindAsync(id);

        if (user == null)
            return NotFound();

        if (current.IsZoneAdmin &&
            (current.ZoneId == null ||
            user.ZoneId != current.ZoneId ||
            user.Role != "Consumer"))
        {
            return Forbid();
        }

        if (!includeAssignments)
            return Ok(user);

        var zone = await db.Zones.AsNoTracking()
            .Where(z => z.Id == user.ZoneId)
            .Select(z => new { z.Id, z.Name })
            .SingleOrDefaultAsync();

        var meters = await db.Meters.AsNoTracking()
            .Where(m => m.UserId == user.Id && m.ZoneId == user.ZoneId)
            .OrderBy(m => m.MeterNumber)
            .Select(m => new { m.Id, m.MeterNumber, m.Status })
            .ToListAsync();

        return Ok(new { user, zone, meters });
    }
    [Authorize(Roles = "ZoneAdmin")]
    [RequirePermission(PermissionCatalog.ManageCustomers)]
    [HttpPost]
    public async Task<IActionResult> CreateCustomer(
        CustomerRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        var zone = await db.Zones.FindAsync(
            current.ZoneId.Value);

        if (zone?.Status != "Active")
        {
            return BadRequest(new
            {
                message = "The zone must be active."
            });
        }

        var email = request.Email
            .Trim()
            .ToLowerInvariant();

        if (await db.Users.AnyAsync(
            x => x.Email == email))
        {
            return Conflict(new
            {
                message = "Email already exists."
            });
        }

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            Phone = request.Phone.Trim(),
            Role = "Consumer",
            ZoneId = current.ZoneId.Value,
            Status = "Active",
            CreatedAt = DateTime.UtcNow,
            SecurityStamp = Guid.NewGuid().ToString(),
            EmailEnabled = true,
            SmsEnabled = true
        };

        user.PasswordHash =
            passwordHasher.HashPassword(
                user,
                PasswordGenerator.Generate());

        var setupToken = PasswordResetLink.Issue(
            user, TimeSpan.FromHours(PasswordResetLink.SetupHours));

        db.Users.Add(user);

        audit.Add("Create", $"Customer: {user.Email}");

        await db.SaveChangesAsync();

        bool emailSent = true;

        try
        {
            await emailService.SendPasswordSetupAsync(
                user.Email,
                user.Name,
                setupToken);
        }
        catch (Exception ex)
        {
            emailSent = false;

            logger.LogError(
                ex,
                "Password setup email failed for user {UserId}",
                user.Id);
        }

        return Ok(new
        {
            user.Id,
            user.Name,
            user.Email,
            user.Phone,
            user.Role,
            user.ZoneId,
            user.Status,
            emailSent,

            message = emailSent
                ? "Customer created and password setup link sent."
                : "Customer created, but the setup email failed. Use Forgot password to request a link."
        });
    }
    [RequirePermission(PermissionCatalog.ManageCustomers, "ZoneAdmin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateUser(
        int id,
        CustomerRequest request)
    {
        var user = await db.Users.FindAsync(id);

        if (user == null)
            return NotFound();

        if (current.IsZoneAdmin &&
            (user.ZoneId != current.ZoneId ||
            user.Role != "Consumer"))
        {
            return Forbid();
        }

        if (user.Role == "Enterprise")
            return Forbid();

        var email = request.Email
            .Trim()
            .ToLowerInvariant();

        if (await db.Users.AnyAsync(x =>
            x.Id != id &&
            x.Email == email))
        {
            return Conflict(new
            {
                message = "Email already exists."
            });
        }

        user.Name = request.Name.Trim();
        user.Phone = request.Phone.Trim();

        if (user.Email != email)
        {
            user.Email = email;
            user.ResetTokenHash = null;
            user.ResetTokenExpiry = null;

            user.SecurityStamp =
                Guid.NewGuid().ToString();
        }

        audit.Add("Update", $"User: {user.Email}");

        await db.SaveChangesAsync();

        return Ok(user);
    }
    [RequirePermission(PermissionCatalog.ManageCustomers, "ZoneAdmin")]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateUserStatus(
        int id,
        StatusRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var user = await db.Users.FindAsync(id);

        if (user == null)
            return NotFound();

        if (user.Role == "Enterprise")
            return Forbid();

        if (current.IsZoneAdmin &&
            (user.ZoneId != current.ZoneId ||
            user.Role != "Consumer"))
        {
            return Forbid();
        }

        if (request.Status != "Active" &&
            request.Status != "Deactivated")
        {
            return BadRequest(new
            {
                message = "Invalid status."
            });
        }

        if (request.Status == "Active")
        {
            var zone = await db.Zones.FindAsync(
                user.ZoneId);

            if (zone?.Status != "Active")
            {
                return BadRequest(new
                {
                    message = "The zone must be active."
                });
            }
        }

        if (user.Status == request.Status)
            return Ok(user);

        AccountStatus.Set(user, request.Status, null, audit);

        if (request.Status == "Deactivated")
        {
            var meters = await db.Meters
                .Where(x => x.UserId == id && x.Status == "Active")
                .ToListAsync();

            foreach (var meter in meters)
            {
                meter.Status = "Deactivated";
            }
        }
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(user);
    }
    [HttpGet("paged")]
    public async Task<IActionResult> GetPagedUsers(
        int? zoneId,
        string? role,
        string? status,
        string? search,
        int page = 1,
        int pageSize = 10,
        string sortBy = "id",
        string sortDirection = "asc")
    {
        if (current.IsZoneAdmin)
        {
            zoneId = current.ZoneId;
            role = "Consumer";

            if (zoneId == null)
                return Forbid();
        }

        var query = db.Users
            .AsNoTracking()
            .AsQueryable();

        if (zoneId.HasValue)
        {
            query = query.Where(
                u => u.ZoneId == zoneId);
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            query = query.Where(
                u => u.Role == role);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                u => u.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();

            query = query.Where(u =>
                u.Name.ToLower().Contains(search.ToLowerInvariant()) ||
                u.Email.ToLower().Contains(search.ToLowerInvariant()) ||
                u.Phone.ToLower().Contains(search.ToLowerInvariant()));
        }

        var descending =
            sortDirection == "desc";

        var sorted = sortBy switch
        {
            "name" => descending
                ? query.OrderByDescending(u => u.Name)
                : query.OrderBy(u => u.Name),

            "email" => descending
                ? query.OrderByDescending(u => u.Email)
                : query.OrderBy(u => u.Email),

            "role" => descending
                ? query.OrderByDescending(u => u.Role)
                : query.OrderBy(u => u.Role),

            "status" => descending
                ? query.OrderByDescending(u => u.Status)
                : query.OrderBy(u => u.Status),

            "phone" => descending
                ? query.OrderByDescending(u => u.Phone)
                : query.OrderBy(u => u.Phone),

            _ => descending
                ? query.OrderByDescending(u => u.Id)
                : query.OrderBy(u => u.Id)
        };

        var result = sorted
            .ThenBy(u => u.Id)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Phone,
                u.Role,
                u.ZoneId,
                u.Status,
                u.CreatedAt,
                u.DeactivatedAt,

                MeterCount = db.Meters.Count(
                    m => m.UserId == u.Id)
            });

        return Ok(
            await result.ToPagedResultAsync(
                page,
                pageSize));
    }
}
