using System;
using MDMS.API.Configuration;
using MDMS.API.Services;
using Xunit;

namespace MDMS.Tests;

public class BillingCalculatorTests
{
    private static readonly Tariff TestTariff = new(
        Slab1Limit: 100,
        Slab2Limit: 200,
        Slab1Rate: 3.5m,
        Slab2Rate: 4.8m,
        Slab3Rate: 6m,
        FixedCharge: 50m,
        TaxRate: 0.05m,
        LateFee: 25m,
        DueDay: 12);

    // TESTS 1-6: Progressive tariff calculation

    [Theory]
    [InlineData(0, 52.50)]
    [InlineData(100, 420.00)]
    [InlineData(101, 425.04)]
    [InlineData(200, 924.00)]
    [InlineData(201, 930.30)]
    [InlineData(256, 1276.80)]
    public void Calculate_ReturnsCorrectTotal(
        int units,
        double expectedTotal)
    {
        var result = BillingCalculator.Calculate(
            units,
            TestTariff);

        Assert.Equal(
            (decimal)expectedTotal,
            result.Total);

        Assert.Equal(
            (decimal)units,
            result.Units);
    }

    // TEST 7: Overdue bill

    [Fact]
    public void Calculate_OverdueBill_AddsLateFee()
    {
        var result = BillingCalculator.Calculate(
            256m,
            TestTariff,
            overdue: true);

        Assert.Equal(25m, result.LateFee);

        Assert.Equal(1301.80m, result.Total);
    }

    // TEST 8: Non-overdue bill

    [Fact]
    public void Calculate_NormalBill_HasNoLateFee()
    {
        var result = BillingCalculator.Calculate(
            256m,
            TestTariff,
            overdue: false);

        Assert.Equal(0m, result.LateFee);

        Assert.Equal(1276.80m, result.Total);
    }

    // TEST 9: Verify individual bill components

    [Fact]
    public void Calculate_ReturnsCorrectBreakdown()
    {
        var result = BillingCalculator.Calculate(
            256m,
            TestTariff);

        Assert.Equal(256m, result.Units);

        Assert.Equal(1166m, result.EnergyCharge);

        Assert.Equal(50m, result.FixedCharge);

        Assert.Equal(60.80m, result.Tax);

        Assert.Equal(0m, result.LateFee);

        Assert.Equal(1276.80m, result.Total);
    }

    // TEST 10: Negative consumption validation

    [Fact]
    public void Calculate_NegativeUnits_ThrowsException()
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => BillingCalculator.Calculate(
                -10m,
                TestTariff));
    }

    // TEST 11: Correct due date

    [Fact]
    public void GetDueDate_Returns12thOfNextMonth()
    {
        var billMonth = new DateTime(
            2026, 11, 1);

        var result = BillingCalculator.GetDueDate(
            billMonth,
            TestTariff);

        Assert.Equal(
            new DateTime(2026, 12, 12),
            result);
    }

    // TEST 12: Due date across years

    [Fact]
    public void GetDueDate_DecemberBill_ReturnsJanuary()
    {
        var billMonth = new DateTime(
            2026, 12, 1);

        var result = BillingCalculator.GetDueDate(
            billMonth,
            TestTariff);

        Assert.Equal(
            new DateTime(2027, 1, 12),
            result);
    }

    // TEST 13: Monetary rounding

    [Fact]
    public void RoundMoney_RoundsToTwoDecimalPlaces()
    {
        var result =
            BillingCalculator.RoundMoney(10.125m);

        Assert.Equal(10.13m, result);
    }

    // TEST 14: Verify energy slab distribution

    [Fact]
    public void GetEnergySlabs_ReturnsCorrectDistribution()
    {
        var slabs = BillingCalculator.GetEnergySlabs(
            256m,
            TestTariff);

        Assert.Equal(3, slabs.Length);

        Assert.Equal(100m, slabs[0].Units);
        Assert.Equal(3.5m, slabs[0].Rate);
        Assert.Equal(350m, slabs[0].Charge);

        Assert.Equal(100m, slabs[1].Units);
        Assert.Equal(4.8m, slabs[1].Rate);
        Assert.Equal(480m, slabs[1].Charge);

        Assert.Equal(56m, slabs[2].Units);
        Assert.Equal(6m, slabs[2].Rate);
        Assert.Equal(336m, slabs[2].Charge);
    }

    // TEST 15: Displayed charges must equal total

    [Fact]
    public void Calculate_LineItemsEqualTotal()
    {
        var result = BillingCalculator.Calculate(
            123.456789m,
            TestTariff,
            overdue: true);

        var sum =
            result.EnergyCharge +
            result.FixedCharge +
            result.Tax +
            result.LateFee;

        Assert.Equal(result.Total, sum);
    }
}