using MDMS.API.Data;
using MDMS.API.Models;

namespace MDMS.API.Services;

public class AuditService
{
    private readonly MdmsDbContext _db;
    private readonly CurrentUserService _current;

    public AuditService(
        MdmsDbContext db,
        CurrentUserService current)
    {
        _db = db;
        _current = current;
    }

    public void Add(
        string action,
        string resource,
        string status = "Success")
    {
        _db.AuditLogs.Add(new AuditLog
        {
            User = _current.Name,
            Action = action,
            Resource = resource,
            Status = status,
            Timestamp = DateTime.UtcNow
        });
    }
}