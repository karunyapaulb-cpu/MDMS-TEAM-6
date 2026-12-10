namespace MDMS.API.Services;

public class AlertBackgroundService(
    IServiceScopeFactory scopeFactory,
    IConfiguration configuration,
    ILogger<AlertBackgroundService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        var enabled = configuration.GetValue(
            "AlertEngine:Enabled", true);

        if (!enabled)
        {
            logger.LogInformation(
                "Alert engine is disabled.");

            return;
        }

        var interval = Math.Clamp(
            configuration.GetValue(
                "AlertEngine:IntervalSeconds", 15),
            10,
            300);

        logger.LogInformation(
            "Alert engine started. Interval: " +
            "{Interval} seconds.",
            interval);

        try
        {
            await Task.Delay(
                TimeSpan.FromSeconds(10),
                stoppingToken);

            using var timer = new PeriodicTimer(
                TimeSpan.FromSeconds(interval));

            do
            {
                try
                {
                    using var scope =
                        scopeFactory.CreateScope();

                    var engine = scope.ServiceProvider
                        .GetRequiredService<
                            AlertEngineService>();

                    await engine.EvaluateAsync(
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken
                        .IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    logger.LogError(
                        ex,
                        "Automatic alert evaluation failed.");
                }
            }
            while (
                await timer.WaitForNextTickAsync(
                    stoppingToken));
        }
        catch (OperationCanceledException)
            when (stoppingToken.IsCancellationRequested)
        {
            // Normal application shutdown.
        }
    }
}