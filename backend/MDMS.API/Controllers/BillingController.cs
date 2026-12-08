using MDMS.API.Configuration;
using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MDMS.API.Controllers;

[ApiController]
[Authorize(Roles = "Enterprise")]
[Route("api/billing")]
public class BillingController : ControllerBase
{
    [HttpGet("tariff")]
    public IActionResult GetTariff()
    {
        return Ok(Tariff.Official);
    }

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

        var result = BillingCalculator.Calculate(
            units,
            Tariff.Official,
            overdue);

        return Ok(result);
    }
}