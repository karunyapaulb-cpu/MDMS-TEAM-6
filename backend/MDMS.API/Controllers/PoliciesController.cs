using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/policies")]
public class PoliciesController(
    EnterprisePolicyService policies)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetPolicies(
        CancellationToken cancellationToken)
    {
        var policy = await policies.GetAsync(
            cancellationToken);

        return Ok(policy);
    }
}
