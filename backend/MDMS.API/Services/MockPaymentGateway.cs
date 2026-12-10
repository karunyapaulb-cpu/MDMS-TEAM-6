using System.Security.Cryptography;

namespace MDMS.API.Services;

public record GatewayResult(
    bool Success,
    string TransactionId
);

public class MockPaymentGateway
{
    public async Task<GatewayResult> ProcessAsync(
        decimal amount,
        string method,
        CancellationToken cancellationToken = default)
    {
        if (amount <= 0)
        {
            throw new ArgumentException(
                "Payment amount must be positive.");
        }

        // Simulate gateway processing delay.
        await Task.Delay(
            1500,
            cancellationToken);

        // 85% success rate.
        var success =
            RandomNumberGenerator.GetInt32(100) < 85;

        var transactionId =
            $"TXN-{Guid.NewGuid():N}".ToUpperInvariant();

        return new GatewayResult(
            success,
            transactionId);
    }
}