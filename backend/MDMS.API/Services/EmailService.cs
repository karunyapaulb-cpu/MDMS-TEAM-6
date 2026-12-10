using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace MDMS.API.Services;

public class EmailService
{
    private readonly IConfiguration _config;

    public EmailService(IConfiguration config)
    {
        _config = config;
    }

    public async Task SendAsync(
        string recipient,
        string subject,
        string body)
    {
        var host = GetRequiredSetting("Smtp:Host");
        var username = GetRequiredSetting("Smtp:Username");
        var password = GetRequiredSetting("Smtp:Password");
        var message = new MimeMessage();

        message.From.Add(new MailboxAddress(
            _config["Smtp:FromName"] ?? "MDMS",
            GetRequiredSetting("Smtp:From")));

        message.To.Add(MailboxAddress.Parse(recipient));

        message.Subject = subject;

        message.Body = new TextPart("plain")
        {
            Text = body
        };

        using var client = new SmtpClient();

        await client.ConnectAsync(
            host,
            int.Parse(_config["Smtp:Port"] ?? "587"),
            SecureSocketOptions.StartTls);

        await client.AuthenticateAsync(username, password);

        await client.SendAsync(message);

        await client.DisconnectAsync(true);
    }

    private string GetRequiredSetting(string key)
    {
        var value = _config[key];
        return !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new InvalidOperationException($"Missing configuration setting: {key}.");
    }

    public Task SendPasswordSetupAsync(
        string email,
        string name,
        string token)
    {
        var url = GetRequiredSetting("Frontend:BaseUrl").TrimEnd('/');

        return SendAsync(
            email,
            "Welcome to MDMS",
            $"""
            Hello {name},

            Your MDMS account has been created.

            Set your password using this link:

            {url}/reset-password/{token}?setup=1

            The link expires after {PasswordResetLink.SetupHours} hours and can only be used once.
            If it expires, use Forgot password on the sign-in page to request a new link.

            Regards,
            MDMS Team
            """);
    }

    public Task SendResetPasswordAsync(
        string email,
        string token)
    {
        var url = GetRequiredSetting("Frontend:BaseUrl").TrimEnd('/');

        return SendAsync(
            email,
            "MDMS Password Reset",
            $"""
            A password reset was requested for your account.

            Reset your password using this link:

            {url}/reset-password/{token}

            This link expires after {PasswordResetLink.RecoveryMinutes} minutes
            and can only be used once.

            If you did not request this reset,
            ignore this email.

            Regards,
            MDMS Team
            """);
    }
}
