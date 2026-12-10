using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.DTOs;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/settings")]
public class SettingsController(
    MdmsDbContext db,
    CurrentUserService current,
    AuditService audit)
    : ControllerBase
{
    // GET ZONE SETTINGS

    [Authorize(Roles = "ZoneAdmin")]
    [HttpGet("zone")]
    public async Task<IActionResult> GetZoneSettings()
    {
        if (current.ZoneId == null)
            return Forbid();

        var settings = await db.Settings
            .FirstOrDefaultAsync(
                s => s.ZoneId == current.ZoneId);

        if (settings == null)
            return NotFound(new
            {
                message = "Zone settings not found."
            });

        return Ok(settings);
    }

    // UPDATE ZONE SETTINGS

    [Authorize(Roles = "ZoneAdmin")]
    [HttpPut("zone")]
    public async Task<IActionResult> UpdateZoneSettings(
        ZoneSettingsRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        if (request.HighConsumption <=
            request.LowConsumption)
        {
            return BadRequest(new
            {
                message =
                    "High consumption threshold must exceed low consumption threshold."
            });
        }

        var settings = await db.Settings
            .FirstOrDefaultAsync(
                s => s.ZoneId == current.ZoneId);

        if (settings == null)
            return NotFound();

        settings.HighConsumption =
            (double)request.HighConsumption;

        settings.LowConsumption =
            (double)request.LowConsumption;

        settings.AbnormalFrequency =
            request.AbnormalFrequency;

        settings.InactiveDuration =
            request.InactiveDuration;

        settings.EmailEnabled =
            request.EmailEnabled;

        settings.SmsEnabled =
            request.SmsEnabled;

        settings.RetentionDays =
            request.RetentionDays;

        audit.Add(
            "Update",
            $"Zone Settings: {current.ZoneId}");

        await db.SaveChangesAsync();

        return Ok(new
        {
            message = "Zone settings saved successfully.",
            settings
        });
    }

    // GET ENTERPRISE SETTINGS

    [Authorize(Roles = "Enterprise")]
    [HttpGet("enterprise")]
    public async Task<IActionResult> GetEnterpriseSettings()
    {
        var settings = await db.Settings
            .FirstOrDefaultAsync(
                s => s.ZoneId == null);

        if (settings == null)
            return NotFound(new
            {
                message = "Enterprise settings not found."
            });

        return Ok(settings);
    }

    // UPDATE ENTERPRISE SETTINGS

    [Authorize(Roles = "Enterprise")]
    [HttpPut("enterprise")]
    public async Task<IActionResult> UpdateEnterpriseSettings(
        EnterpriseSettingsRequest request)
    {
        var timeZone = request.TimeZone.Trim();
        if (!TimeZoneInfo.TryFindSystemTimeZoneById(timeZone, out var zone) ||
            (!zone.HasIanaId && timeZone != "UTC"))
        {
            return BadRequest(new { message = "Invalid time zone. Use an IANA time zone." });
        }

        var language = request.Language.Trim();
        if (language is not ("English" or "Kannada" or "Hindi"))
            return BadRequest(new { message = "Unsupported language." });

        if (request.Currency.Trim() != "INR")
            return BadRequest(new { message = "The current billing system supports INR." });

        var settings = await db.Settings
            .FirstOrDefaultAsync(
                s => s.ZoneId == null);

        if (settings == null)
            return NotFound();

        settings.RetentionDays =
            request.RetentionDays;

        settings.AutoLogoutMinutes =
            request.AutoLogoutMinutes;

        settings.AuditRetentionDays =
            request.AuditRetentionDays;

        settings.TimeZone =
            timeZone;

        settings.Language =
            language;

        settings.Currency =
            request.Currency.Trim();

        audit.Add(
            AuditActions.UpdateSettings,
            "Enterprise Settings");

        await db.SaveChangesAsync();

        return Ok(new
        {
            message =
                "Enterprise settings saved successfully.",
            settings
        });
    }
}
