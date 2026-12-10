namespace MDMS.API.Services;

public record SimulatedReading(
    decimal Units,
    string Notes
);

public static class ReadingGenerator
{
    public static SimulatedReading Generate(
        string tariffCategory,
        DateTime timestamp,
        int simulatedMinutes,
        double spikeProbability)
    {
        var hour = timestamp.Hour;

        // Average power demand in kW.
        decimal baseLoad =
            tariffCategory.ToLowerInvariant() switch
            {
                "commercial" => 3.5m,
                "industrial" => 8.0m,
                _ => 1.2m
            };

        decimal multiplier;

        // Lower consumption during the night.
        if (hour >= 0 && hour < 6)
        {
            multiplier = 0.35m;
        }

        // Morning peak.
        else if (hour >= 6 && hour < 10)
        {
            multiplier = 1.35m;
        }

        // Afternoon consumption.
        else if (hour >= 10 && hour < 17)
        {
            multiplier = 0.85m;
        }

        // Evening peak.
        else if (hour >= 17 && hour < 22)
        {
            multiplier = 1.65m;
        }

        // Late evening.
        else
        {
            multiplier = 0.60m;
        }

        // Random variation between 80% and 120%.
        var variation = 0.8m +
            (decimal)Random.Shared.NextDouble() * 0.4m;

        var durationHours =
            simulatedMinutes / 60m;

        var units =
            baseLoad *
            multiplier *
            variation *
            durationHours;

        var notes = "Simulated normal reading";

        // Occasionally generate abnormal consumption.
        if (Random.Shared.NextDouble()
            < spikeProbability)
        {
            units *= 15m;

            notes = "Simulated consumption spike";
        }

        units = Math.Round(
            Math.Max(units, 0.01m),
            2,
            MidpointRounding.AwayFromZero);

        return new SimulatedReading(
            units,
            notes);
    }
}