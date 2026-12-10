using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using MDMS.API.Data;
using MDMS.API.Services;

namespace MDMS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/notifications")]
public class NotificationsController(
    MdmsDbContext db,
    CurrentUserService current)
    : ControllerBase
{
    [HttpGet("inbox")]
    public async Task<IActionResult> GetInbox(
        string? status,
        string? search,
        int page = 1,
        int pageSize = 10,
        string sortBy = "timestamp",
        string sortDirection = "desc")
    {
        var query = db.Notifications
            .Where(n =>
                n.UserId == current.UserId);

        var unreadCount =
            await query.CountAsync(
                n => !n.IsRead);

        if (status == "Read")
            query = query.Where(n => n.IsRead);

        if (status == "Unread")
            query = query.Where(n => !n.IsRead);

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(n =>
                n.Message.ToLower().Contains(search.ToLowerInvariant()) ||
                n.Type.ToLower().Contains(search.ToLowerInvariant()));
        }

        var descending =
            sortDirection == "desc";

        var sorted = sortBy switch
        {
            "type" => descending
                ? query.OrderByDescending(n => n.Type)
                : query.OrderBy(n => n.Type),

            "message" => descending
                ? query.OrderByDescending(n => n.Message)
                : query.OrderBy(n => n.Message),

            "status" => descending
                ? query.OrderByDescending(n => n.IsRead)
                : query.OrderBy(n => n.IsRead),

            _ => descending
                ? query.OrderByDescending(n => n.Timestamp)
                : query.OrderBy(n => n.Timestamp)
        };

        var result = await sorted
            .ThenBy(n => n.Id)
            .ToPagedResultAsync(page, pageSize);

        return Ok(new
        {
            unreadCount,
            result.Items,
            result.Total,
            result.Page,
            result.PageSize
        });
    }

    [HttpPatch("{id:int}/read")]
    public async Task<IActionResult> MarkRead(int id)
    {
        var notification =
            await db.Notifications
                .FirstOrDefaultAsync(n =>
                    n.Id == id &&
                    n.UserId == current.UserId);

        if (notification == null)
            return NotFound();

        notification.IsRead = true;

        await db.SaveChangesAsync();

        return Ok(new
        {
            message = "Notification marked as read."
        });
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        await db.Notifications
            .Where(n =>
                n.UserId == current.UserId &&
                !n.IsRead)
            .ExecuteUpdateAsync(setters =>
                setters.SetProperty(
                    n => n.IsRead,
                    true));

        return Ok(new
        {
            message =
                "All notifications marked as read."
        });
    }
}
