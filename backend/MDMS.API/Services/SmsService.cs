namespace MDMS.API.Services;

public class SmsService(
    ILogger<SmsService> logger)
{
    public Task SendAsync(
        string phone,
        string message)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            throw new ArgumentException(
                "Recipient phone number is missing.");
        }

        var maskedPhone = phone.Length > 4
            ? $"******{phone[^4..]}"
            : "****";

        logger.LogInformation(
            "[SIMULATED SMS] Recipient: {Phone}",
            maskedPhone);

        return Task.CompletedTask;
    }
}