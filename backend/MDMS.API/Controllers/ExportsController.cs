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
    CurrentUserService current,
    EnterprisePolicyService policies,
    AuditService audit)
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
    [RequirePermission(PermissionCatalog.ExportReports)]
    [HttpGet("meters")]
    public async Task<IActionResult> ExportMeters(
        string? search,
        string? status)
    {
        if (current.ZoneId == null)
            return Forbid();

        var query =
            from meter in db.Meters.AsNoTracking()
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
                m.MeterNumber.ToLower().Contains(search.ToLowerInvariant()) ||
                m.Owner.ToLower().Contains(search.ToLowerInvariant()) ||
                m.Address.ToLower().Contains(search.ToLowerInvariant()));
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

        var file = CsvFile(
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
        audit.Add(AuditActions.Export, "Meter CSV report");
        await db.SaveChangesAsync(HttpContext.RequestAborted);
        return file;
    }

    // Export filtered audit logs
    // Accessible only to Enterprise Admin

    [Authorize(Roles = "Enterprise")]
    [RequirePermission(PermissionCatalog.ExportReports)]
    [HttpGet("audit-logs")]
    public async Task<IActionResult> ExportAuditLogs(
        string? search,
        string? status,
        string? user,
        string? action,
        DateTime? date,
        bool pdfData = false,
        string sortBy = "timestamp",
        string sortDirection = "desc")
    {
        var cutoff = await policies.GetAuditCutoffAsync(HttpContext.RequestAborted);
        var query = db.AuditLogs.AsNoTracking().Where(a => a.Timestamp >= cutoff);

        // Search filter

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(a =>
                a.User.ToLower().Contains(search.ToLowerInvariant()) ||
                a.Action.ToLower().Contains(search.ToLowerInvariant()) ||
                a.Resource.ToLower().Contains(search.ToLowerInvariant()));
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

        var ascending = sortDirection == "asc";
        var sorted = sortBy switch
        {
            "user" => ascending ? query.OrderBy(a => a.User) : query.OrderByDescending(a => a.User),
            "action" => ascending ? query.OrderBy(a => a.Action) : query.OrderByDescending(a => a.Action),
            "resource" => ascending ? query.OrderBy(a => a.Resource) : query.OrderByDescending(a => a.Resource),
            "status" => ascending ? query.OrderBy(a => a.Status) : query.OrderByDescending(a => a.Status),
            _ => ascending ? query.OrderBy(a => a.Timestamp) : query.OrderByDescending(a => a.Timestamp)
        };
        var rows = await sorted.ThenBy(a => a.Id).ToListAsync(HttpContext.RequestAborted);

        if (pdfData)
        {
            audit.Add(AuditActions.Export, "Audit log PDF report data");
            await db.SaveChangesAsync(HttpContext.RequestAborted);
            return Ok(rows);
        }

        var file = CsvFile(
            rows.Select(a => new
            {
                User = SafeCell(a.User),

                Action = SafeCell(a.Action),

                Resource = SafeCell(a.Resource),

                Status = SafeCell(a.Status),

                a.Timestamp
            }),
            "audit-logs.csv");
        audit.Add(AuditActions.Export, "Audit log CSV report");
        await db.SaveChangesAsync(HttpContext.RequestAborted);
        return file;
    }
}
