using MDMS.API.Configuration;
using MDMS.API.Services;
using Xunit;

namespace MDMS.Tests;

public class BillingCalculatorTests
{
    [Theory]
    [InlineData(0, "52.50")]
    [InlineData(100, "420.00")]
    [InlineData(101, "425.04")]
    [InlineData(200, "924.00")]
    [InlineData(201, "930.30")]
    [InlineData(256, "1276.80")]
    public void Calculate_ReturnsCorrectTotal(
        int units,
        string expected)
    {
        var result = BillingCalculator.Calculate(
            units,
            Tariff.Official);

        Assert.Equal(
            decimal.Parse(
                expected,
                System.Globalization.CultureInfo
                    .InvariantCulture),
            result.Total);
    }

    [Fact]
    public void Calculate_AddsLateFee()
    {
        var result = BillingCalculator.Calculate(
            256m,
            Tariff.Official,
            overdue: true);

        Assert.Equal(25m, result.LateFee);

        Assert.Equal(1301.80m, result.Total);
    }

    [Fact]
    public void Calculate_ReturnsCorrectBreakdown()
    {
        var result = BillingCalculator.Calculate(
            256m,
            Tariff.Official);

        Assert.Equal(
            1166m,
            result.EnergyCharge);

        Assert.Equal(
            50m,
            result.FixedCharge);

        Assert.Equal(
            60.80m,
            result.Tax);

        Assert.Equal(
            1276.80m,
            result.Total);
    }

    [Fact]
    public void Calculate_RejectsNegativeUnits()
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => BillingCalculator.Calculate(
                -10m,
                Tariff.Official));
    }

    [Fact]
    public void Calculate_LineItemsEqualTotal()
    {
        var result = BillingCalculator.Calculate(
            123.456m,
            Tariff.Official);

        var sum =
            result.EnergyCharge
            + result.FixedCharge
            + result.Tax
            + result.LateFee;

        Assert.Equal(result.Total, sum);
    }

    [Fact]
    public void GetDueDate_ReturnsNextMonth12th()
    {
        var month = new DateTime(
            2026, 11, 1);

        var result = BillingCalculator.GetDueDate(
            month,
            Tariff.Official);

        Assert.Equal(
            new DateTime(2026, 12, 12),
            result);
    }

    [Fact]
    public void GetDueDate_HandlesYearChange()
    {
        var month = new DateTime(
            2026, 12, 1);

        var result = BillingCalculator.GetDueDate(
            month,
            Tariff.Official);

        Assert.Equal(
            new DateTime(2027, 1, 12),
            result);
    }
}