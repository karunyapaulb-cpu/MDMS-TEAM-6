using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.DTOs;
using MDMS.API.Models;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[ApiController]
[Route("api/alerts")]
[Authorize(Roles = "ZoneAdmin")]
public class AlertsController(
    MdmsDbContext db,
    CurrentUserService current)
    : ControllerBase
{
    [RequirePermission(PermissionCatalog.ManageAlerts)]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        UpdateAlertStatusRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        var note = request.Note?.Trim();

        if (string.IsNullOrWhiteSpace(note))
        {
            return BadRequest(new
            {
                message = "A note is required."
            });
        }

        var status = request.Status;

        if (status != AlertConstants.Acknowledged
            && status != AlertConstants.Resolved)
        {
            return BadRequest(new
            {
                message = "Invalid alert status."
            });
        }

        var alert = await db.Alerts
            .AsNoTracking()
            .FirstOrDefaultAsync(a =>
                a.Id == id
                && a.ZoneId == current.ZoneId);

        if (alert == null)
            return NotFound();

        var validTransition =
            (alert.Status == AlertConstants.Open
                && status ==
                    AlertConstants.Acknowledged)
            ||
            (alert.Status ==
                AlertConstants.Acknowledged
                && status ==
                    AlertConstants.Resolved);

        if (!validTransition)
        {
            return BadRequest(new
            {
                message =
                    "Invalid alert status transition."
            });
        }

        var now = DateTime.UtcNow;

        await using var transaction =
            await db.Database.BeginTransactionAsync();

        var query = db.Alerts.Where(a =>
            a.Id == id
            && a.ZoneId == current.ZoneId
            && a.Status == alert.Status);

        int updated;

        if (status == AlertConstants.Acknowledged)
        {
            updated = await query.ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(a => a.Status, status)
                    .SetProperty(a => a.ResolutionNote, note)
                    .SetProperty(
                        a => a.ChangedByUserId,
                        current.UserId)
                    .SetProperty(a => a.ChangedAt, now));
        }
        else
        {
            updated = await query.ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(a => a.Status, status)
                    .SetProperty(a => a.ResolutionNote, note)
                    .SetProperty(
                        a => a.ChangedByUserId,
                        current.UserId)
                    .SetProperty(a => a.ChangedAt, now));
        }

        if (updated == 0)
        {
            return Conflict(new
            {
                message =
                    "The alert was already updated. " +
                    "Please refresh."
            });
        }

        var user = await db.Users.FindAsync(
            current.UserId);

        db.AuditLogs.Add(new AuditLog
        {
            User = user?.Name ?? "Zone Admin",

            Action = status == AlertConstants.Resolved
                ? "Resolve Alert"
                : "Acknowledge Alert",

            Resource = $"Alert {id}; Note: {note}",

            Status = "Success",

            Timestamp = now
        });

        await db.SaveChangesAsync();

        await transaction.CommitAsync();

        return Ok(new
        {
            message = $"Alert {status.ToLowerInvariant()}.",
            id,
            status
        });
    }
}
