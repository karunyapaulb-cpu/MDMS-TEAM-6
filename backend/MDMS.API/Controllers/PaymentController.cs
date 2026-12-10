using MDMS.API.Data;
using MDMS.API.DTOs;
using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Controllers;

[ApiController]
[Authorize(Roles = "Consumer")]
[Route("api/payments")]
public class PaymentsController(
    MdmsDbContext db,
    CurrentUserService current,
    PaymentService paymentService)
    : ControllerBase
{
    // MAKE PAYMENT

    [RequirePermission(PermissionCatalog.MakePayments)]
    [HttpPost]
    public async Task<IActionResult> Pay(
        PaymentRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await paymentService.PayAsync(
                current.UserId,
                request,
                cancellationToken);

            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                message = ex.Message
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    // PAYMENT HISTORY

    [HttpGet]
    public async Task<IActionResult> GetHistory(
        string? status,
        int page = 1,
        int pageSize = 10)
    {
        page = Math.Max(1, page);

        pageSize = Math.Clamp(
            pageSize, 1, 100);

        var query = db.Payments
            .AsNoTracking()
            .Where(p =>
                p.UserId == current.UserId);

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                p => p.Status == status);
        }

        var total = await query.CountAsync();

        var maxPage = Math.Max(
            1,
            (int)Math.Ceiling(
                total / (double)pageSize));

        page = Math.Min(page, maxPage);

        var items = await query
            .OrderByDescending(p => p.Timestamp)
            .ThenByDescending(p => p.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new
        {
            items,
            total,
            page,
            pageSize
        });
    }

    // GET INDIVIDUAL PAYMENT

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetPayment(
        int id)
    {
        var payment = await db.Payments
            .AsNoTracking()
            .FirstOrDefaultAsync(p =>
                p.Id == id
                && p.UserId == current.UserId);

        if (payment == null)
            return NotFound();

        return Ok(payment);
    }

    // GET SUCCESSFUL PAYMENT FOR A BILL

    [HttpGet("bill/{billId:int}")]
    public async Task<IActionResult> GetBillPayment(
        int billId)
    {
        var payment = await db.Payments
            .AsNoTracking()
            .FirstOrDefaultAsync(p =>
                p.BillId == billId
                && p.UserId == current.UserId
                && p.Status == "Success");

        if (payment == null)
            return NotFound();

        return Ok(payment);
    }
}
