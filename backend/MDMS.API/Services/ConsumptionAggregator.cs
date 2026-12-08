namespace MDMS.API.Services;

public record ConsumptionSample(
    DateTime Date,
    decimal Units
);

public record ConsumptionPoint(
    string Label,
    decimal Value
);

public static class ConsumptionAggregator
{
    public static List<ConsumptionPoint> Group(
        IEnumerable<ConsumptionSample> readings,
        string range,
        DateTime date)
    {
        var result =
            new List<ConsumptionPoint>();

        switch (range)
        {
            case "Day":
                for (int hour = 0; hour < 24; hour++)
                {
                    var start =
                        date.Date.AddHours(hour);

                    var end = start.AddHours(1);

                    result.Add(new ConsumptionPoint(
                        $"{hour:D2}:00",
                        Sum(readings, start, end)));
                }

                break;

            case "Week":
                var weekStart =
                    date.Date.AddDays(-6);

                for (int i = 0; i < 7; i++)
                {
                    var start =
                        weekStart.AddDays(i);

                    result.Add(new ConsumptionPoint(
                        start.ToString("ddd"),
                        Sum(
                            readings,
                            start,
                            start.AddDays(1))));
                }

                break;

            case "Month":
                var monthStart = new DateTime(
                    date.Year,
                    date.Month,
                    1);

                var monthEnd =
                    monthStart.AddMonths(1);

                for (int i = 0; i < 5; i++)
                {
                    var start =
                        monthStart.AddDays(i * 7);

                    var end =
                        start.AddDays(7);

                    if (end > monthEnd)
                        end = monthEnd;

                    result.Add(new ConsumptionPoint(
                        $"Week {i + 1}",
                        Sum(readings, start, end)));
                }

                break;

            case "Year":
                for (int month = 1; month <= 12; month++)
                {
                    var start = new DateTime(
                        date.Year,
                        month,
                        1);

                    result.Add(new ConsumptionPoint(
                        start.ToString("MMM"),
                        Sum(
                            readings,
                            start,
                            start.AddMonths(1))));
                }

                break;
        }

        return result;
    }

    private static decimal Sum(
        IEnumerable<ConsumptionSample> readings,
        DateTime start,
        DateTime end)
    {
        return readings
            .Where(r =>
                r.Date >= start &&
                r.Date < end)
            .Sum(r => r.Units);
    }
}