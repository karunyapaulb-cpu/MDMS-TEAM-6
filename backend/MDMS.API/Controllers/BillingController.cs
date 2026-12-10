using System.Globalization;
using MDMS.API.Configuration;
using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MDMS.API.Data;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Controllers;

[ApiController]
[Authorize(Roles = "Enterprise")]
[Route("api/billing")]
public class BillingController(
    BillGenerationService billing,
    OverdueBillService overdueService,
    CurrentUserService current,
    MdmsDbContext db)
    : ControllerBase
{
    // GET OFFICIAL TARIFF

    [HttpGet("tariff")]
    public IActionResult GetTariff()
    {
        return Ok(Tariff.Official);
    }

    // CALCULATE SAMPLE BILL

    [HttpGet("calculate")]
    public IActionResult Calculate(
        decimal units,
        bool overdue = false)
    {
        if (units < 0)
        {
            return BadRequest(new
            {
                message =
                    "Consumption cannot be negative."
            });
        }

        return Ok(
            BillingCalculator.Calculate(
                units,
                Tariff.Official,
                overdue));
    }

    // GENERATE MONTHLY BILLS

    [RequirePermission(PermissionCatalog.GenerateBills)]
    [HttpPost("generate")]
    public async Task<IActionResult> Generate(
        [FromBody] GenerateBillsRequest request,
        CancellationToken cancellationToken)
    {
        if (!DateTime.TryParseExact(
            request.Month + "-01",
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var month))
        {
            return BadRequest(new
            {
                message =
                    "Month must use YYYY-MM format."
            });
        }

        var today = DateTime.UtcNow;

        var currentMonth = new DateTime(
            today.Year,
            today.Month,
            1);

        if (month >= currentMonth)
        {
            return BadRequest(new
            {
                message =
                    "Select a completed billing month."
            });
        }

        var result = await billing.GenerateAsync(
            month,
            current.Name,
            cancellationToken);

        return Ok(new
        {
            message =
                "Bill generation completed.",

            result.Month,
            result.Generated,
            result.Skipped,
            result.TotalAmount
        });
    }

    // MANUALLY PROCESS OVERDUE BILLS

    [RequirePermission(PermissionCatalog.GenerateBills)]
    [HttpPost("process-overdue")]
    public async Task<IActionResult> ProcessOverdue(
        CancellationToken cancellationToken)
    {
        var count =
            await overdueService.ProcessAsync(
                cancellationToken);

        return Ok(new
        {
            message =
                "Overdue bill processing completed.",

            updated = count
        });
    }
    [HttpGet("summary")]
public async Task<IActionResult> GetSummary()
{
    var bills = db.Bills.AsNoTracking();

    var totalBilled = await bills
        .SumAsync(b => (decimal?)b.Amount)
        ?? 0m;

    var outstanding = await bills
        .Where(b =>
            b.Status == "Pending"
            || b.Status == "Overdue")
        .SumAsync(b => (decimal?)b.Amount)
        ?? 0m;

    var collected = await db.Payments
        .Where(p => p.Status == "Success")
        .SumAsync(p => (decimal?)p.Amount)
        ?? 0m;

    var overdueCount = await bills
        .CountAsync(b =>
            b.Status == "Overdue");

    return Ok(new
    {
        totalBilled,
        outstanding,
        collected,
        overdueCount
    });
}
}

public sealed record GenerateBillsRequest(
    string Month);
