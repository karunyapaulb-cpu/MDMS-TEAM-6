using MDMS.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Controllers;

[Authorize(Roles = "Enterprise")]
[ApiController]
[Route("api/notification-deliveries")]
public class NotificationDeliveriesController(
    MdmsDbContext db)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetDeliveries(
        string? channel,
        string? status,
        int page = 1,
        int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        page = Math.Clamp(page, 1, 1000000);

        pageSize = Math.Clamp(pageSize, 1, 100);

        var query =
            from delivery in db.NotificationDeliveries
                .AsNoTracking()

            join notification in db.Notifications
                on delivery.NotificationId
                equals notification.Id

            join user in db.Users
                on notification.UserId
                equals user.Id

            select new
            {
                delivery.Id,

                delivery.NotificationId,

                UserId = user.Id,

                UserName = user.Name,

                user.ZoneId,

                notification.Type,

                notification.Message,

                delivery.Channel,

                delivery.Recipient,

                delivery.Status,

                delivery.SentAt,

                delivery.ErrorMessage,

                notification.Timestamp
            };

        if (!string.IsNullOrWhiteSpace(channel))
        {
            query = query.Where(
                x => x.Channel == channel);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(
                x => x.Status == status);
        }

        var total = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.Timestamp)
            .ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return Ok(new
        {
            items = items.Select(item => item with
            {
                SentAt = item.SentAt is { } sentAt
                    ? DateTime.SpecifyKind(sentAt, DateTimeKind.Utc)
                    : (DateTime?)null,
                Timestamp = DateTime.SpecifyKind(item.Timestamp, DateTimeKind.Utc)
            }),
            total,
            page,
            pageSize
        });
    }
}
