using System.Security.Cryptography;

namespace MDMS.API.Services;

public static class PasswordGenerator
{
    public static string Generate()
    {
        return Convert.ToHexString(
            RandomNumberGenerator.GetBytes(16)
        ) + "aA1!";
    }
}