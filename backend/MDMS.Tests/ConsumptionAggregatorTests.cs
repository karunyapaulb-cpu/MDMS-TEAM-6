using System;
using System.Linq;
using MDMS.API.Services;
using Xunit;

namespace MDMS.Tests;

public class ConsumptionAggregatorTests
{
    // TEST 1: Day grouping

    [Fact]
    public void Group_Day_Returns24HourlyBuckets()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(date.AddHours(9), 2m),

            new(
                date.AddHours(9).AddMinutes(30),
                3m),

            new(date.AddHours(10), 4m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Day",
            date);

        Assert.Equal(24, result.Count);

        Assert.Equal("09:00", result[9].Label);

        Assert.Equal(5m, result[9].Value);

        Assert.Equal(4m, result[10].Value);

        Assert.Equal(9m, result.Sum(x => x.Value));
    }

    // TEST 2: Week grouping

    [Fact]
    public void Group_Week_Returns7DailyBuckets()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(date.AddDays(-6), 10m),

            new(date.AddDays(-5), 20m),

            new(date.AddDays(-5).AddHours(2), 5m),

            new(date, 30m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Week",
            date);

        Assert.Equal(7, result.Count);

        Assert.Equal(10m, result[0].Value);

        Assert.Equal(25m, result[1].Value);

        Assert.Equal(30m, result[6].Value);

        Assert.Equal(65m, result.Sum(x => x.Value));
    }

    // TEST 3: Month grouping

    [Fact]
    public void Group_Month_Returns5WeeklyBuckets()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(new DateTime(2026, 12, 1), 10m),

            new(new DateTime(2026, 12, 7), 5m),

            new(new DateTime(2026, 12, 8), 20m),

            new(new DateTime(2026, 12, 15), 30m),

            new(new DateTime(2026, 12, 22), 40m),

            new(new DateTime(2026, 12, 29), 50m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Month",
            date);

        Assert.Equal(5, result.Count);

        Assert.Equal("Week 1", result[0].Label);

        Assert.Equal(15m, result[0].Value);

        Assert.Equal(20m, result[1].Value);

        Assert.Equal(30m, result[2].Value);

        Assert.Equal(40m, result[3].Value);

        Assert.Equal(50m, result[4].Value);

        Assert.Equal(155m, result.Sum(x => x.Value));
    }

    // TEST 4: Year grouping

    [Fact]
    public void Group_Year_Returns12MonthlyBuckets()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(new DateTime(2026, 1, 1), 100m),

            new(new DateTime(2026, 1, 15), 50m),

            new(new DateTime(2026, 2, 1), 200m),

            new(new DateTime(2026, 12, 1), 300m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Year",
            date);

        Assert.Equal(12, result.Count);

        Assert.Equal(150m, result[0].Value);

        Assert.Equal(200m, result[1].Value);

        Assert.Equal(300m, result[11].Value);

        Assert.Equal(650m, result.Sum(x => x.Value));
    }

    // TESTS 5-8: Empty readings

    [Theory]
    [InlineData("Day", 24)]
    [InlineData("Week", 7)]
    [InlineData("Month", 5)]
    [InlineData("Year", 12)]
    public void Group_EmptyReadings_ReturnsZeroValues(
        string range,
        int expectedCount)
    {
        var date = new DateTime(2026, 12, 10);

        var readings =
            Array.Empty<ConsumptionSample>();

        var result = ConsumptionAggregator.Group(
            readings,
            range,
            date);

        Assert.Equal(expectedCount, result.Count);

        Assert.All(
            result,
            point => Assert.Equal(0m, point.Value));
    }

    // TEST 9: Ignore readings outside selected day

    [Fact]
    public void Group_Day_ExcludesOtherDays()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(date.AddDays(-1), 100m),

            new(date.AddHours(9), 5m),

            new(date.AddDays(1), 200m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Day",
            date);

        Assert.Equal(
            5m,
            result.Sum(x => x.Value));
    }

    // TEST 10: Hour boundary

    [Fact]
    public void Group_Day_DoesNotDoubleCountBoundary()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(
                date.AddHours(9).AddMinutes(59),
                2m),

            new(date.AddHours(10), 3m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Day",
            date);

        Assert.Equal(2m, result[9].Value);

        Assert.Equal(3m, result[10].Value);

        Assert.Equal(5m, result.Sum(x => x.Value));
    }

    // TEST 11: February month grouping

    [Fact]
    public void Group_February_ExcludesMarchReadings()
    {
        var date = new DateTime(2026, 2, 15);

        ConsumptionSample[] readings =
        [
            new(new DateTime(2026, 2, 28), 10m),

            new(new DateTime(2026, 3, 1), 100m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Month",
            date);

        Assert.Equal(5, result.Count);

        Assert.Equal(10m, result[3].Value);

        Assert.Equal(0m, result[4].Value);

        Assert.Equal(10m, result.Sum(x => x.Value));
    }

    // TEST 12: Invalid range

    [Fact]
    public void Group_InvalidRange_ReturnsEmptyList()
    {
        var date = new DateTime(2026, 12, 10);

        ConsumptionSample[] readings =
        [
            new(date, 10m)
        ];

        var result = ConsumptionAggregator.Group(
            readings,
            "Invalid",
            date);

        Assert.Empty(result);
    }
}