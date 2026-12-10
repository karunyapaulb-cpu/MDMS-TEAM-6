using System.Security.Cryptography;
using System.Text;
using MDMS.API.Models;

namespace MDMS.API.Services;

public static class PasswordResetLink
{
    public const int SetupHours = 24;
    public const int RecoveryMinutes = 30;

    public static string Issue(User user, TimeSpan lifetime)
    {
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        user.ResetTokenHash = Hash(token);
        user.ResetTokenExpiry = DateTime.UtcNow.Add(lifetime);
        return token;
    }

    public static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
