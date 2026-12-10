using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.Models;
using MDMS.API.DTOs;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize(Roles = "ZoneAdmin")]
[ApiController]
[Route("api/meters/import")]
public class MeterImportController(
    MdmsDbContext db,
    CurrentUserService current,
    AuditService audit)
    : ControllerBase
{
    private async Task<List<MeterImportResult>>
        ValidateRows(List<MeterImportRow> rows)
    {
        var customers = await db.Users
            .Where(u =>
                u.ZoneId == current.ZoneId &&
                u.Role == "Consumer" &&
                u.Status == "Active")
            .ToListAsync();

        var existingNumbers = await db.Meters
            .Select(m => m.MeterNumber)
            .ToListAsync();

        var numbers = existingNumbers
            .ToHashSet(
                StringComparer.OrdinalIgnoreCase);

        var results =
            new List<MeterImportResult>();

        for (int i = 0; i < rows.Count; i++)
        {
            var row = rows[i];

            var errors = new List<string>();

            var number =
                row.MeterNumber?.Trim() ?? "";

            var email =
                row.OwnerEmail?.Trim() ?? "";

            if (string.IsNullOrWhiteSpace(number))
                errors.Add("Meter number is required.");

            if (number.Length > 100)
                errors.Add("Meter number is too long.");

            if (!string.IsNullOrWhiteSpace(number) &&
                !numbers.Add(number))
            {
                errors.Add("Duplicate meter number.");
            }

            if (!customers.Any(u =>
                string.Equals(
                    u.Email,
                    email,
                    StringComparison.OrdinalIgnoreCase)))
            {
                errors.Add(
                    "Active customer not found in your zone.");
            }

            if (string.IsNullOrWhiteSpace(row.Address))
                errors.Add("Address is required.");

            if (row.Address?.Length > 300)
                errors.Add("Address is too long.");

            if (string.IsNullOrWhiteSpace(
                row.TariffCategory))
            {
                errors.Add("Tariff category is required.");
            }

            if (row.TariffCategory?.Length > 100)
                errors.Add("Tariff category is too long.");

            results.Add(
                new MeterImportResult(
                    i + 2,
                    row,
                    errors));
        }

        return results;
    }

    [RequirePermission(PermissionCatalog.ImportMeters)]
    [HttpPost("preview")]
    public async Task<IActionResult> Preview(
        MeterImportRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        if (request.Rows == null ||
            request.Rows.Count == 0 ||
            request.Rows.Count > 1000)
        {
            return BadRequest(new
            {
                message =
                    "CSV must contain between 1 and 1000 rows."
            });
        }

        var results =
            await ValidateRows(request.Rows);

        return Ok(results);
    }

    [RequirePermission(PermissionCatalog.ImportMeters)]
    [HttpPost("confirm")]
    public async Task<IActionResult> Import(
        MeterImportRequest request)
    {
        if (current.ZoneId == null)
            return Forbid();

        if (request.Rows == null ||
            request.Rows.Count == 0 ||
            request.Rows.Count > 1000)
        {
            return BadRequest(new
            {
                message = "Invalid number of rows."
            });
        }

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable);

        var zone = await db.Zones
            .FindAsync(current.ZoneId.Value);

        if (zone?.Status != "Active")
        {
            return BadRequest(new
            {
                message = "Zone must be active."
            });
        }

        var results =
            await ValidateRows(request.Rows);

        if (results.Any(r => r.Errors.Count > 0))
        {
            return BadRequest(new
            {
                message =
                    "Resolve all CSV errors before importing.",
                results
            });
        }

        var customers = await db.Users
            .Where(u =>
                u.ZoneId == current.ZoneId &&
                u.Role == "Consumer" &&
                u.Status == "Active")
            .ToListAsync();

        foreach (var row in request.Rows)
        {
            var owner = customers.Single(u =>
                string.Equals(
                    u.Email,
                    row.OwnerEmail.Trim(),
                    StringComparison.OrdinalIgnoreCase));

            db.Meters.Add(new Meter
            {
                MeterNumber = row.MeterNumber.Trim(),
                UserId = owner.Id,
                ZoneId = current.ZoneId.Value,
                Address = row.Address.Trim(),
                TariffCategory =
                    row.TariffCategory.Trim(),
                InstalledDate = DateTime.UtcNow,
                LastReading = 0,
                Status = "Active"
            });
        }

        audit.Add(
            "Import",
            $"{request.Rows.Count} meters");

        await db.SaveChangesAsync();

        await transaction.CommitAsync();

        return Ok(new
        {
            message =
                $"{request.Rows.Count} meters imported successfully."
        });
    }
}
