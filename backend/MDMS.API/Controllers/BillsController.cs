using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using MDMS.API.Configuration;
using Microsoft.AspNetCore.Authorization;
using MDMS.API.Services;
namespace MDMS.API.Controllers;


[Authorize(Roles = "Consumer")]
[ApiController]
[Route("api/bills")]
public class BillsController(
    MdmsDbContext db,
    CurrentUserService current)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetBills(
        int? userId,
        string? status,
        string? search,
        int page = 1,
        int pageSize = 10,
        string sortBy = "month",
        string sortDirection = "desc")
    {
        userId = current.UserId;

        var query = db.Bills
            .AsNoTracking()
            .Where(b => b.UserId == userId);

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                b => b.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(b =>
                b.Month.ToString().Contains(search) ||
                b.Status.ToLower().Contains(search.ToLowerInvariant()));
        }

        var descending =
            sortDirection == "desc";

        var sorted = sortBy switch
        {
            "amount" => descending
                ? query.OrderByDescending(b => b.Amount)
                : query.OrderBy(b => b.Amount),

            "dueDate" => descending
                ? query.OrderByDescending(b => b.DueDate)
                : query.OrderBy(b => b.DueDate),

            "status" => descending
                ? query.OrderByDescending(b => b.Status)
                : query.OrderBy(b => b.Status),

            _ => descending
                ? query.OrderByDescending(b => b.Month)
                : query.OrderBy(b => b.Month)
        };

        return Ok(
            await sorted
                .ThenBy(b => b.Id)
                .ToPagedResultAsync(
                    page,
                    pageSize));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetBill(int id)
    {
        var bill = await db.Bills.FindAsync(id);

        if (bill == null)
            return NotFound();
        if (bill.UserId != current.UserId)
        {
            return Forbid();
        }
        var days = await db.BillDays
            .Where(x => x.BillId == id)
            .OrderBy(x => x.Date)
            .ToListAsync();

        var tariff = Tariff.Official;
        var calculation = bill.GeneratedAt.HasValue && bill.Units >= 0
            ? BillingCalculator.Calculate(bill.Units, tariff)
            : null;
        var matchesTariff = calculation != null
            && calculation.EnergyCharge == bill.EnergyCharge
            && calculation.FixedCharge == bill.FixedCharge
            && calculation.Tax == bill.Tax;

        return Ok(new
        {
            bill,
            days,
            calculationDetails = matchesTariff ? new
            {
                slabs = BillingCalculator.GetEnergySlabs(bill.Units, tariff)
                    .Where(slab => slab.Units > 0)
                    .ToArray(),
                taxRate = tariff.TaxRate,
            } : null,
        });
    }
}
