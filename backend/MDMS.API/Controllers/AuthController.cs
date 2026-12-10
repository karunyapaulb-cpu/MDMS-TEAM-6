using System.Security.Claims;
using MDMS.API.Data;
using MDMS.API.DTOs;
using MDMS.API.Models;
using MDMS.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Controllers;

[ApiController]
[Route("api/auth")]
[Authorize]
public class AuthController(
    MdmsDbContext db,
    IPasswordHasher<User> hasher,
    TokenService tokens,
    EmailService email,
    ILogger<AuthController> logger
) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login(
        LoginRequest request)
    {
        var address = request.Email.Trim().ToLower();

        var user = await db.Users
            .FirstOrDefaultAsync(
                u => u.Email.ToLower() == address);

        if (user == null)
            return await RejectLoginAsync(null, "Email not registered.");

        if (user.Status != "Active")
            return await RejectLoginAsync(user, "Account is deactivated.");

        var result = hasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password);

        if (result == PasswordVerificationResult.Failed)
            return await RejectLoginAsync(user, "Incorrect password.");

        var token = tokens.Generate(user);
        AddAuthAudit(user, AuditActions.Login, $"User #{user.Id}");
        await db.SaveChangesAsync(HttpContext.RequestAborted);

        return Ok(new
        {
            token,
            user = new
            {
                user.Id,
                user.Name,
                user.Email,
                user.Role,
                user.ZoneId
            }
        });
    }

    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var id = int.Parse(
            User.FindFirstValue(
                ClaimTypes.NameIdentifier)!);

        var user = await db.Users.FindAsync(id);

        if (user == null)
            return Unauthorized();

        return Ok(new
        {
            user.Id,
            user.Name,
            user.Email,
            user.Role,
            user.ZoneId
        });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromQuery] bool expired = false)
    {
        var id = int.Parse(
            User.FindFirstValue(
                ClaimTypes.NameIdentifier)!);
        if (!int.TryParse(User.FindFirstValue("tokenVersion"), out var tokenVersion))
            return Unauthorized();

        var user = await db.Users.FindAsync(id);

        if (user != null)
        {
            await using var transaction = await db.Database.BeginTransactionAsync(HttpContext.RequestAborted);
            var updated = await db.Users.Where(u => u.Id == id && u.TokenVersion == tokenVersion)
                .ExecuteUpdateAsync(setters => setters.SetProperty(
                    u => u.TokenVersion, u => u.TokenVersion + 1), HttpContext.RequestAborted);
            if (updated > 0)
            {
                AddAuthAudit(user, expired ? AuditActions.SessionExpired : AuditActions.Logout, $"User #{id}");
                await db.SaveChangesAsync(HttpContext.RequestAborted);
            }

            await transaction.CommitAsync(HttpContext.RequestAborted);
        }

        return Ok(new
        {
            message = "Logged out."
        });
    }

    [AllowAnonymous]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(
        ForgotPasswordRequest request)
    {
        var address = request.Email.Trim().ToLower();

        var user = await db.Users
            .FirstOrDefaultAsync(
                u => u.Email.ToLower() == address
                     && u.Status == "Active");

        if (user != null)
        {
            var token = PasswordResetLink.Issue(
                user, TimeSpan.FromMinutes(PasswordResetLink.RecoveryMinutes));

            await db.SaveChangesAsync();

            try
            {
                await email.SendResetPasswordAsync(
                    user.Email, token);
            }
            catch (Exception ex)
            {
                logger.LogError(
                    ex, "Reset email delivery failed.");
            }
        }

        return Ok(new
        {
            message =
                "If the account exists, a reset email has been requested."
        });
    }
    [AllowAnonymous]
[HttpGet("validate-reset-token")]
public async Task<IActionResult> ValidateResetToken(
    [FromQuery] string token)
{
    if (string.IsNullOrWhiteSpace(token))
    {
        return BadRequest(new
        {
            valid = false,
            message = "Reset token is required."
        });
    }

    var hash = PasswordResetLink.Hash(token);

    var valid = await db.Users.AnyAsync(
        u => u.ResetTokenHash == hash
             && u.Status == "Active"
             && u.ResetTokenExpiry != null
             && u.ResetTokenExpiry > DateTime.UtcNow);

    if (!valid)
    {
        return BadRequest(new
        {
            valid = false,
            message =
                "Reset link is invalid, expired or already used."
        });
    }

    return Ok(new
    {
        valid = true,
        message = "Reset token is valid."
    });
}
    [AllowAnonymous]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(
        ResetPasswordRequest request)
    {
        var hash = PasswordResetLink.Hash(request.Token);

        var user = await db.Users
            .FirstOrDefaultAsync(
                u => u.ResetTokenHash == hash
                     && u.Status == "Active");

        if (user == null ||
            user.ResetTokenExpiry == null ||
            user.ResetTokenExpiry <= DateTime.UtcNow)
        {
            return BadRequest(new
            {
                message =
                    "Reset link is invalid, expired or already used."
            });
        }

        var passwordHash = hasher.HashPassword(
            user, request.NewPassword);

        await using var transaction = await db.Database.BeginTransactionAsync(HttpContext.RequestAborted);
        var updated = await db.Users
            .Where(u => u.Id == user.Id
    && u.Status == "Active"
    && u.ResetTokenHash == hash
    && u.ResetTokenExpiry > DateTime.UtcNow)
            .ExecuteUpdateAsync(s => s
                .SetProperty(u => u.PasswordHash,
                    passwordHash)
                .SetProperty(u => u.ResetTokenHash,
                    (string?)null)
                .SetProperty(u => u.ResetTokenExpiry,
                    (DateTime?)null)
                .SetProperty(u => u.TokenVersion,
                    u => u.TokenVersion + 1));

        if (updated == 0)
            return BadRequest(new
            {
                message = "Reset link is no longer valid."
            });

        AddAuthAudit(user, AuditActions.ResetPassword, $"User #{user.Id}");
        await db.SaveChangesAsync(HttpContext.RequestAborted);
        await transaction.CommitAsync(HttpContext.RequestAborted);

        return Ok(new
        {
            message = "Password reset successfully."
        });
    }

    private async Task<IActionResult> RejectLoginAsync(User? user, string message)
    {
        AddAuthAudit(user, AuditActions.Login, "Authentication", "Failed");
        await db.SaveChangesAsync(HttpContext.RequestAborted);
        return Unauthorized(new { message });
    }

    private void AddAuthAudit(User? user, string action, string resource, string status = "Success")
    {
        db.AuditLogs.Add(new AuditLog
        {
            User = user?.Name ?? "Unknown user",
            Action = action,
            Resource = resource,
            Status = status,
            Timestamp = DateTime.UtcNow
        });
    }

}
