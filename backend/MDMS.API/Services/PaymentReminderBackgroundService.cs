namespace MDMS.API.Services;

public class PaymentReminderBackgroundService(
    IServiceScopeFactory scopeFactory,
    IConfiguration configuration,
    ILogger<PaymentReminderBackgroundService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        bool enabled = configuration.GetValue(
            "PaymentReminders:Enabled",
            true);

        if (!enabled)
            return;

        int interval = Math.Clamp(
            configuration.GetValue(
                "PaymentReminders:IntervalMinutes",
                60),
            1,
            1440);

        using var timer = new PeriodicTimer(
            TimeSpan.FromMinutes(interval));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope =
                    scopeFactory.CreateScope();

                var service = scope.ServiceProvider
                    .GetRequiredService<
                        PaymentReminderService>();

                await service.GenerateAsync(
                    stoppingToken);
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(
                    ex,
                    "Payment reminder generation failed.");
            }

            if (!await timer.WaitForNextTickAsync(
                    stoppingToken))
            {
                break;
            }
        }
    }
}