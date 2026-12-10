using MDMS.API.Data;
using MDMS.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace MDMS.API.Services;

public class MeterReadingSimulator(
    MdmsDbContext db,
    IOptions<ReadingSimulatorOptions> options,
    ILogger<MeterReadingSimulator> logger)
{
    private readonly ReadingSimulatorOptions settings =
        options.Value;

    public async Task<int> GenerateAsync(
        CancellationToken cancellationToken = default)
    {
        var meters = await db.Meters
            .Where(m =>
                m.Status == "Active"
                && db.Users.Any(u =>
                    u.Id == m.UserId
                    && u.Status == "Active")
                && db.Zones.Any(z =>
                    z.Id == m.ZoneId
                    && z.Status == "Active"))
            .ToListAsync(cancellationToken);

        if (meters.Count == 0)
        {
            logger.LogInformation(
                "No active meters available for simulation.");

            return 0;
        }

        var timestamp = DateTime.UtcNow;

        // Indian local time for daily usage patterns.
        var localTime =
            timestamp.AddHours(5.5);

        var generated = 0;
        var skipped = 0;
        var spikes = 0;

        foreach (var meter in meters)
        {
            cancellationToken
                .ThrowIfCancellationRequested();

            // Simulate missing readings.
            if (Random.Shared.NextDouble()
                < settings.GapProbability)
            {
                skipped++;
                continue;
            }

            var sample = ReadingGenerator.Generate(
                meter.TariffCategory,
                localTime,
                settings.SimulatedMinutesPerReading,
                settings.SpikeProbability);

            var previousReading =
                Convert.ToDecimal(meter.LastReading);

            var newReading = Math.Round(
                previousReading + sample.Units,
                2);

            db.Readings.Add(new Reading
            {
                MeterId = meter.Id,

                Date = timestamp,

                Units = (double)sample.Units,

                Value = (double)newReading,

                Notes = sample.Notes
            });

            meter.LastReading = (double)newReading;

            if (sample.Notes.Contains("spike"))
            {
                spikes++;
            }

            generated++;
        }

        await db.SaveChangesAsync(
            cancellationToken);

        logger.LogInformation(
            "Reading simulation completed. " +
            "Generated: {Generated}, " +
            "Skipped: {Skipped}, " +
            "Spikes: {Spikes}",
            generated,
            skipped,
            spikes);

        return generated;
    }
}