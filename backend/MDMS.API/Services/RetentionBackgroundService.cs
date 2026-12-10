namespace MDMS.API.Services;

public class RetentionBackgroundService(
    IServiceScopeFactory scopeFactory,
    IConfiguration configuration,
    ILogger<RetentionBackgroundService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        bool enabled = configuration.GetValue(
            "Retention:Enabled",
            false);

        if (!enabled)
            return;

        int interval = Math.Clamp(
            configuration.GetValue(
                "Retention:IntervalHours",
                24),
            1,
            168);

        using var timer = new PeriodicTimer(
            TimeSpan.FromHours(interval));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope =
                    scopeFactory.CreateScope();

                var service = scope.ServiceProvider
                    .GetRequiredService<RetentionService>();

                await service.RunAsync(
                    false,
                    "System",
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
                    "Retention cleanup failed.");
            }

            if (!await timer.WaitForNextTickAsync(
                    stoppingToken))
            {
                break;
            }
        }
    }
}
