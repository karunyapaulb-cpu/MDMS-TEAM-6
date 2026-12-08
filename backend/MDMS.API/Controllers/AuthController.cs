using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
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
            return Unauthorized(new
            {
                message = "Email not registered."
            });

        if (user.Status != "Active")
            return Unauthorized(new
            {
                message = "Account is deactivated."
            });

        var result = hasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password);

        if (result == PasswordVerificationResult.Failed)
            return Unauthorized(new
            {
                message = "Incorrect password."
            });

        return Ok(new
        {
            token = tokens.Generate(user),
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
    public async Task<IActionResult> Logout()
    {
        var id = int.Parse(
            User.FindFirstValue(
                ClaimTypes.NameIdentifier)!);

        var user = await db.Users.FindAsync(id);

        if (user != null)
        {
            user.TokenVersion++;
            await db.SaveChangesAsync();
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
            var token = Convert.ToHexString(
                RandomNumberGenerator.GetBytes(32));

            user.ResetTokenHash = Hash(token);

            user.ResetTokenExpiry =
                DateTime.UtcNow.AddMinutes(30);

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

    var hash = Hash(token);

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
        var hash = Hash(request.Token);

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

        return Ok(new
        {
            message = "Password reset successfully."
        });
    }

    private static string Hash(string token)
    {
        return Convert.ToHexString(
            SHA256.HashData(
                Encoding.UTF8.GetBytes(token)));
    }
}