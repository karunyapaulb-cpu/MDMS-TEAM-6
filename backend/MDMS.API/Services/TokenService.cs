using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;
using MDMS.API.Models;

namespace MDMS.API.Services;

public class TokenService(IConfiguration config)
{
    public string Generate(User user)
    {
        var key = new SymmetricSecurityKey(
            Convert.FromBase64String(
                config["Jwt:Key"]!));

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier,
                user.Id.ToString()),

            new(ClaimTypes.Name, user.Name),

            new(ClaimTypes.Email, user.Email),

            new(ClaimTypes.Role, user.Role),

            new("tokenVersion",
                user.TokenVersion.ToString()),

            new(JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString())
        };

        if (user.ZoneId.HasValue)
        {
            claims.Add(new Claim(
                "zoneId",
                user.ZoneId.Value.ToString()));
        }

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials:
                new SigningCredentials(
                    key,
                    SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler()
            .WriteToken(token);
    }
}