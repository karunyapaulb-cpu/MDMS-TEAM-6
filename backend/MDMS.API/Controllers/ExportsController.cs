using System.Globalization;
using System.Text;

using CsvHelper;
using CsvHelper.Configuration;

using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/exports")]
public class ExportsController(
    MdmsDbContext db,
    CurrentUserService current)
    : ControllerBase
{
    // Generate CSV file

    private FileContentResult CsvFile<T>(
        IEnumerable<T> rows,
        string filename)
    {
        using var writer = new StringWriter();

        var config = new CsvConfiguration(
            CultureInfo.InvariantCulture)
        {
            HasHeaderRecord = true,
            Delimiter = ","
        };

        using var csv = new CsvHelper.CsvWriter(
            writer,
            config);

        csv.WriteRecords(rows);

        csv.Flush();

        // UTF-8 encoding for Excel compatibility

        var encoding = new UTF8Encoding(true);

        var bytes = encoding
            .GetPreamble()
            .Concat(
                encoding.GetBytes(writer.ToString()))
            .ToArray();

        return File(
            bytes,
            "text/csv; charset=utf-8",
            filename);
    }

    // Prevent CSV formula injection

    private static string SafeCell(string? value)
    {
        if (string.IsNullOrEmpty(value))
            return string.Empty;

        var trimmed = value.TrimStart();

        return trimmed.StartsWith("=") ||
               trimmed.StartsWith("+") ||
               trimmed.StartsWith("-") ||
               trimmed.StartsWith("@") ||
               value.StartsWith("\t") ||
               value.StartsWith("\r") ||
               value.StartsWith("\n")
            ? "'" + value
            : value;
    }

    // Export filtered meters
    // Accessible only to Zone Admin

    [Authorize(Roles = "ZoneAdmin")]
    [HttpGet("meters")]
    public async Task<IActionResult> ExportMeters(
        string? search,
        string? status)
    {
        if (current.ZoneId == null)
            return Forbid();

        var query =
            from meter in db.Meters
            join user in db.Users
                on meter.UserId equals user.Id
            where meter.ZoneId == current.ZoneId
            select new
            {
                meter.MeterNumber,
                Owner = user.Name,
                user.Email,
                meter.Address,
                meter.TariffCategory,
                meter.Status,
                meter.LastReading
            };

        // Search filter

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(m =>
                m.MeterNumber.Contains(search) ||
                m.Owner.Contains(search) ||
                m.Address.Contains(search));
        }

        // Status filter

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                m => m.Status == status);
        }

        // Fetch all matching meters

        var rows = await query
            .OrderBy(m => m.MeterNumber)
            .ToListAsync();

        // Generate CSV

        return CsvFile(
            rows.Select(m => new
            {
                MeterNumber = SafeCell(m.MeterNumber),

                Owner = SafeCell(m.Owner),

                Email = SafeCell(m.Email),

                Address = SafeCell(m.Address),

                TariffCategory =
                    SafeCell(m.TariffCategory),

                Status = SafeCell(m.Status),

                m.LastReading
            }),
            "meters.csv");
    }

    // Export filtered audit logs
    // Accessible only to Enterprise Admin

    [Authorize(Roles = "Enterprise")]
    [HttpGet("audit-logs")]
    public async Task<IActionResult> ExportAuditLogs(
        string? search,
        string? status,
        string? user,
        string? action,
        DateTime? date)
    {
        var query = db.AuditLogs.AsQueryable();

        // Search filter

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(a =>
                a.User.Contains(search) ||
                a.Action.Contains(search) ||
                a.Resource.Contains(search));
        }

        // Status filter

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                a => a.Status == status);
        }

        // User filter

        if (!string.IsNullOrWhiteSpace(user))
        {
            query = query.Where(
                a => a.User.Contains(user));
        }

        // Action filter

        if (!string.IsNullOrWhiteSpace(action))
        {
            query = query.Where(
                a => a.Action == action);
        }

        // Date filter

        if (date.HasValue)
        {
            var start = date.Value.Date;
            var end = start.AddDays(1);

            query = query.Where(a =>
                a.Timestamp >= start &&
                a.Timestamp < end);
        }

        // Fetch all matching audit logs

        var rows = await query
            .OrderByDescending(a => a.Timestamp)
            .ToListAsync();

        // Generate CSV

        return CsvFile(
            rows.Select(a => new
            {
                User = SafeCell(a.User),

                Action = SafeCell(a.Action),

                Resource = SafeCell(a.Resource),

                Status = SafeCell(a.Status),

                a.Timestamp
            }),
            "audit-logs.csv");
    }
}