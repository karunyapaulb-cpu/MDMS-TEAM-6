namespace MDMS.API.Configuration;

public sealed record Tariff(
    decimal Slab1Limit,
    decimal Slab2Limit,
    decimal Slab1Rate,
    decimal Slab2Rate,
    decimal Slab3Rate,
    decimal FixedCharge,
    decimal TaxRate,
    decimal LateFee,
    int DueDay)
{
    public static Tariff Official { get; } = new(
        Slab1Limit: 100m,
        Slab2Limit: 200m,
        Slab1Rate: 3.50m,
        Slab2Rate: 4.80m,
        Slab3Rate: 6.00m,
        FixedCharge: 50m,
        TaxRate: 0.05m,
        LateFee: 25m,
        DueDay: 12
    );
}