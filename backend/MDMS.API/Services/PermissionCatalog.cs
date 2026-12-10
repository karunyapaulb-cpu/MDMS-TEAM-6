namespace MDMS.API.Services;

public static class PermissionCatalog
{
    public const string ManageMeters =
        "meters.manage";

    public const string ManageCustomers =
        "customers.manage";

    public const string ImportMeters =
        "meters.import";

    public const string ExportReports =
        "reports.export";

    public const string ManageAlerts =
        "alerts.manage";

    public const string GenerateBills =
        "bills.generate";

    public const string MakePayments =
        "payments.make";

    public static readonly Dictionary<
        string,
        string[]> Defaults = new()
    {
        ["Enterprise"] =
        [
            ManageMeters,
            ExportReports,
            GenerateBills
        ],

        ["ZoneAdmin"] =
        [
            ManageMeters,
            ManageCustomers,
            ImportMeters,
            ExportReports,
            ManageAlerts
        ],

        ["Consumer"] =
        [
            ExportReports,
            MakePayments
        ]
    };

    public static bool IsSupported(
        string role,
        string permission)
    {
        return Defaults.TryGetValue(
            role,
            out var permissions)
            && permissions.Contains(permission);
    }
}
