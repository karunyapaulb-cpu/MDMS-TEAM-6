using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MDMS.API.Controllers;

[Authorize(Roles = "Enterprise")]
[ApiController]
[Route("api/retention")]
public class RetentionController(
    RetentionService retention,
    CurrentUserService current)
    : ControllerBase
{
    [HttpGet("preview")]
    public async Task<IActionResult> Preview(
        CancellationToken cancellationToken)
    {
        var result = await retention.RunAsync(
            true,
            current.Name,
            cancellationToken);

        return Ok(result);
    }

    [HttpPost("cleanup")]
    public async Task<IActionResult> Cleanup(
        [FromQuery] bool confirm,
        CancellationToken cancellationToken)
    {
        if (!confirm)
        {
            return BadRequest(new
            {
                message =
                    "Cleanup requires explicit confirmation."
            });
        }

        var result = await retention.RunAsync(
            false,
            current.Name,
            cancellationToken);

        return Ok(result);
    }
}
