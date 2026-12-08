using MDMS.API.Configuration;

namespace MDMS.API.Services;

public sealed record BillCalculation(
    decimal Units,
    decimal EnergyCharge,
    decimal FixedCharge,
    decimal Tax,
    decimal LateFee,
    decimal Total
);

public static class BillingCalculator
{
    public static BillCalculation Calculate(
        decimal units,
        Tariff tariff,
        bool overdue = false)
    {
        if (units < 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(units),
                "Consumption cannot be negative.");
        }

        var slab1Units = Math.Min(
            units,
            tariff.Slab1Limit);

        var slab2Units = Math.Min(
            Math.Max(
                units - tariff.Slab1Limit,
                0m),
            tariff.Slab2Limit - tariff.Slab1Limit);

        var slab3Units = Math.Max(
            units - tariff.Slab2Limit,
            0m);

        var energy =
            slab1Units * tariff.Slab1Rate
            + slab2Units * tariff.Slab2Rate
            + slab3Units * tariff.Slab3Rate;

        var fixedCharge = tariff.FixedCharge;

        var tax =
            (energy + fixedCharge)
            * tariff.TaxRate;

        var lateFee = overdue
            ? tariff.LateFee
            : 0m;

        var total = RoundMoney(
            energy + fixedCharge + tax + lateFee);

        var roundedEnergy = RoundMoney(energy);

        var roundedFixed = RoundMoney(fixedCharge);

        var roundedLateFee = RoundMoney(lateFee);

        // Allocate any rounding difference to tax
        // so the displayed line items equal the total.

        var roundedTax =
            total
            - roundedEnergy
            - roundedFixed
            - roundedLateFee;

        return new BillCalculation(
            Units: units,
            EnergyCharge: roundedEnergy,
            FixedCharge: roundedFixed,
            Tax: roundedTax,
            LateFee: roundedLateFee,
            Total: total
        );
    }

    public static decimal RoundMoney(decimal amount)
    {
        return Math.Round(
            amount,
            2,
            MidpointRounding.AwayFromZero);
    }

    public static DateTime GetDueDate(
        DateTime billMonth,
        Tariff tariff)
    {
        var nextMonth = new DateTime(
            billMonth.Year,
            billMonth.Month,
            1).AddMonths(1);

        return nextMonth.AddDays(
            tariff.DueDay - 1);
    }
}