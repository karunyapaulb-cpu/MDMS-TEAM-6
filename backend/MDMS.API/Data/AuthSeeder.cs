using MDMS.API.Models;
using Microsoft.AspNetCore.Identity;

namespace MDMS.API.Data;

public static class AuthSeeder
{
    public static void Seed(
        MdmsDbContext db,
        IConfiguration config)
    {
        var hasher = new PasswordHasher<User>();

        var users = db.Users
            .Where(u => u.PasswordHash == "")
            .ToList();

        if (users.Count > 0)
        {
            var password = config["Seed:Password"]
                ?? throw new InvalidOperationException(
                    "Configure Seed:Password first.");

            foreach (var user in users)
            {
                user.PasswordHash =
                    hasher.HashPassword(user, password);

                user.CreatedAt =
                    new DateTime(2025, 11, 1);

                if (user.Status == "Deactivated")
                {
                    user.DeactivatedAt =
                        new DateTime(2026, 11, 24);
                }
            }
        }

        var coordinates =
            new Dictionary<string, (double Lat, double Lng)>
        {
            ["Mangalore"] = (12.9141, 74.8560),
            ["Udupi"] = (13.3409, 74.7421),
            ["Surathkal"] = (12.9840, 74.7970),
            ["Mulki"] = (13.0910, 74.7940)
        };

        foreach (var zone in db.Zones.ToList())
        {
            if (zone.Latitude == 0 &&
                zone.Longitude == 0 &&
                coordinates.TryGetValue(
                    zone.Name, out var point))
            {
                zone.Latitude = point.Lat;
                zone.Longitude = point.Lng;
            }
        }

        db.SaveChanges();
    }
}