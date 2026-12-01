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
        var message = new MimeMessage();

        message.From.Add(new MailboxAddress(
            _config["Smtp:FromName"] ?? "MDMS",
            _config["Smtp:From"]!));

        message.To.Add(MailboxAddress.Parse(recipient));

        message.Subject = subject;

        message.Body = new TextPart("plain")
        {
            Text = body
        };

        using var client = new SmtpClient();

        await client.ConnectAsync(
            _config["Smtp:Host"],
            int.Parse(_config["Smtp:Port"] ?? "587"),
            SecureSocketOptions.StartTls);

        await client.AuthenticateAsync(
            _config["Smtp:Username"],
            _config["Smtp:Password"]);

        await client.SendAsync(message);

        await client.DisconnectAsync(true);
    }

    public Task SendCredentialsAsync(
        string email,
        string name,
        string password)
    {
        var url = _config["Frontend:BaseUrl"];

        return SendAsync(
            email,
            "Welcome to MDMS",
            $"""
            Hello {name},

            Your MDMS account has been created.

            Email: {email}
            Temporary password: {password}

            Login: {url}/login

            Please change your password after logging in.

            Regards,
            MDMS Team
            """);
    }

    public Task SendResetPasswordAsync(
        string email,
        string token)
    {
        var url = _config["Frontend:BaseUrl"];

        return SendAsync(
            email,
            "MDMS Password Reset",
            $"""
            A password reset was requested for your account.

            Reset your password using this link:

            {url}/reset-password/{token}

            This link expires after 30 minutes
            and can only be used once.

            If you did not request this reset,
            ignore this email.

            Regards,
            MDMS Team
            """);
    }
}