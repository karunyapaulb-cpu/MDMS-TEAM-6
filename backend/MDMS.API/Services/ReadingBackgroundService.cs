using Microsoft.Extensions.Options;

namespace MDMS.API.Services;

public class ReadingBackgroundService(
    IServiceScopeFactory scopeFactory,
    IOptions<ReadingSimulatorOptions> options,
    ILogger<ReadingBackgroundService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        var settings = options.Value;

        if (!settings.Enabled)
        {
            logger.LogInformation(
                "Meter reading simulator is disabled.");

            return;
        }

        var interval = Math.Clamp(
            settings.IntervalSeconds,
            10,
            30);

        logger.LogInformation(
            "Meter reading simulator started. " +
            "Interval: {Interval} seconds.",
            interval);

        try
        {
            // Allow application startup to complete.
            await Task.Delay(
                TimeSpan.FromSeconds(5),
                stoppingToken);

            using var timer = new PeriodicTimer(
                TimeSpan.FromSeconds(interval));

            do
            {
                try
                {
                    using var scope =
                        scopeFactory.CreateScope();

                    var simulator = scope
                        .ServiceProvider
                        .GetRequiredService<
                            MeterReadingSimulator>();

                    await simulator.GenerateAsync(
                        stoppingToken);
                    var alertEngine = scope.ServiceProvider
                        .GetRequiredService<AlertEngineService>();

                    await alertEngine.EvaluateAsync(stoppingToken);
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
                        "Meter reading simulation failed.");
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

        logger.LogInformation(
            "Meter reading simulator stopped.");
    }
}