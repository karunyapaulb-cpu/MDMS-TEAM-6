namespace MDMS.API.Services;

public class NotificationBackgroundService(
    IServiceScopeFactory scopeFactory,
    IConfiguration configuration,
    ILogger<NotificationBackgroundService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        bool enabled = configuration.GetValue(
            "NotificationDelivery:Enabled",
            false);

        if (!enabled)
        {
            logger.LogInformation(
                "Notification delivery is disabled.");

            return;
        }

        int interval = Math.Clamp(
            configuration.GetValue(
                "NotificationDelivery:IntervalSeconds",
                30),
            10,
            300);

        using var timer = new PeriodicTimer(
            TimeSpan.FromSeconds(interval));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope =
                    scopeFactory.CreateScope();

                var service = scope.ServiceProvider
                    .GetRequiredService<
                        NotificationDeliveryService>();

                await service.ProcessAsync(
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
                    "Notification processing failed.");
            }

            if (!await timer.WaitForNextTickAsync(
                    stoppingToken))
            {
                break;
            }
        }
    }
}