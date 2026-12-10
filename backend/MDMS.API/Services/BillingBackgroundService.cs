namespace MDMS.API.Services;

public class BillingBackgroundService(
    IServiceScopeFactory scopeFactory,
    ILogger<BillingBackgroundService> logger)
    : BackgroundService
{
    private DateTime? lastGeneratedMonth;

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        // Wait for application startup.

        await Task.Delay(
            TimeSpan.FromSeconds(10),
            stoppingToken);

        using var timer = new PeriodicTimer(
            TimeSpan.FromMinutes(1));

        do
        {
            try
            {
                using var scope =
                    scopeFactory.CreateScope();

                var overdueService =
                    scope.ServiceProvider
                        .GetRequiredService<
                            OverdueBillService>();

                await overdueService.ProcessAsync(
                    stoppingToken);

                var today = DateTime.UtcNow.Date;

                var previousMonth = new DateTime(
                    today.Year,
                    today.Month,
                    1).AddMonths(-1);

                if (today.Day == 1 &&
                    lastGeneratedMonth != previousMonth)
                {
                    var billingService =
                        scope.ServiceProvider
                            .GetRequiredService<
                                BillGenerationService>();

                    var result =
                        await billingService.GenerateAsync(
                            previousMonth,
                            "System",
                            stoppingToken);

                    lastGeneratedMonth = previousMonth;

                    logger.LogInformation(
                        "Monthly billing completed. " +
                        "Generated: {Generated}, " +
                        "Skipped: {Skipped}",
                        result.Generated,
                        result.Skipped);
                }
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
                    "Automatic billing processing failed.");
            }

        } while (
            await timer.WaitForNextTickAsync(
                stoppingToken));
    }
}