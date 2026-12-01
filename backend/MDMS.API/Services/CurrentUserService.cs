using System.Security.Claims;

namespace MDMS.API.Services;

public class CurrentUserService
{
    private readonly IHttpContextAccessor _accessor;

    public CurrentUserService(
        IHttpContextAccessor accessor)
    {
        _accessor = accessor;
    }

    private ClaimsPrincipal Principal =>
        _accessor.HttpContext?.User
        ?? throw new InvalidOperationException(
            "No HTTP context available.");

    public int UserId =>
        int.Parse(
            Principal.FindFirstValue(
                ClaimTypes.NameIdentifier)!);

    public string Role =>
        Principal.FindFirstValue(
            ClaimTypes.Role) ?? "";

    public int? ZoneId =>
        int.TryParse(
            Principal.FindFirstValue("zoneId"),
            out var zoneId)
            ? zoneId
            : null;

    public string Name =>
        Principal.FindFirstValue(
            ClaimTypes.Name) ?? "";

    public bool IsEnterprise =>
        Role == "Enterprise";

    public bool IsZoneAdmin =>
        Role == "ZoneAdmin";

    public bool IsConsumer =>
        Role == "Consumer";

    public bool CanAccessZone(int zoneId)
    {
        return IsEnterprise ||
            (IsZoneAdmin && ZoneId == zoneId);
    }

    public bool CanAccessMeter(
        int zoneId,
        int ownerId)
    {
        return IsEnterprise ||
            (IsZoneAdmin && ZoneId == zoneId) ||
            (IsConsumer && UserId == ownerId);
    }
}