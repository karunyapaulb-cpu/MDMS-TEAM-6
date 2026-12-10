namespace MDMS.API.Services;

public static class AuditActions
{
    public const string Login = "Login";

    public const string Logout = "Logout";

    public const string SessionExpired =
        "Session Expired";

    public const string Create = "Create";

    public const string Update = "Update";

    public const string Activate = "Activate";

    public const string Deactivate = "Deactivate";

    public const string Import = "Import";

    public const string Export = "Export";

    public const string GenerateBill =
        "Generate Bill";

    public const string Payment =
        "Bill Payment";

    public const string PaymentFailed =
        "Payment Failed";

    public const string AcknowledgeAlert =
        "Acknowledge Alert";

    public const string ResolveAlert =
        "Resolve Alert";

    public const string UpdateSettings =
        "Update Settings";

    public const string RetentionCleanup =
        "Retention Cleanup";

    public const string ChangePassword =
        "Change Password";

    public const string ResetPassword =
        "Reset Password";
}
