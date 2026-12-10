
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace MDMS.API.Services;

public class EmailService
{
    private readonly IConfiguration _config;

    private static readonly HttpClient Http = new()
    {
        Timeout = TimeSpan.FromSeconds(30)
    };

    public EmailService(IConfiguration config)
    {
        _config = config;
    }

    // MAIN EMAIL METHOD

    public async Task SendAsync(
        string recipient,
        string subject,
        string body)
    {
        var provider = _config["Email:Provider"] ?? "Smtp";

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

        if (provider.Equals(
            "GmailApi",
            StringComparison.OrdinalIgnoreCase))
        {
            await SendUsingGmailApiAsync(message);
        }
        else if (provider.Equals(
            "Smtp",
            StringComparison.OrdinalIgnoreCase))
        {
            await SendUsingSmtpAsync(message);
        }
        else
        {
            throw new InvalidOperationException(
                $"Unsupported email provider: {provider}.");
        }
    }

    // EXISTING SMTP IMPLEMENTATION
    // Used during local development

    private async Task SendUsingSmtpAsync(
        MimeMessage message)
    {
        var host = GetRequiredSetting("Smtp:Host");

        var username =
            GetRequiredSetting("Smtp:Username");

        var password =
            GetRequiredSetting("Smtp:Password");

        using var client = new SmtpClient();

        await client.ConnectAsync(
            host,
            int.Parse(_config["Smtp:Port"] ?? "587"),
            SecureSocketOptions.StartTls);

        await client.AuthenticateAsync(
            username,
            password);

        await client.SendAsync(message);

        await client.DisconnectAsync(true);
    }

    // GMAIL API IMPLEMENTATION
    // Used during Render deployment

    private async Task SendUsingGmailApiAsync(
        MimeMessage message)
    {
        var accessToken =
            await GetGmailAccessTokenAsync();

        using var stream = new MemoryStream();

        await message.WriteToAsync(stream);

        // Gmail API requires Base64 URL encoding.

        var encodedMessage = Convert
            .ToBase64String(stream.ToArray())
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");

        request.Headers.Authorization =
            new AuthenticationHeaderValue(
                "Bearer",
                accessToken);

        request.Content = JsonContent.Create(new
        {
            raw = encodedMessage
        });

        using var response =
            await Http.SendAsync(request);

        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException(
                $"Gmail API email delivery failed. " +
                $"HTTP status: {(int)response.StatusCode}.");
        }
    }

    // GENERATE ACCESS TOKEN USING REFRESH TOKEN

    private async Task<string> GetGmailAccessTokenAsync()
    {
        var clientId =
            GetRequiredSetting("GmailApi:ClientId");

        var clientSecret =
            GetRequiredSetting("GmailApi:ClientSecret");

        var refreshToken =
            GetRequiredSetting("GmailApi:RefreshToken");

        using var content = new FormUrlEncodedContent(
            new Dictionary<string, string>
            {
                ["client_id"] = clientId,
                ["client_secret"] = clientSecret,
                ["refresh_token"] = refreshToken,
                ["grant_type"] = "refresh_token"
            });

        using var response = await Http.PostAsync(
            "https://oauth2.googleapis.com/token",
            content);

        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException(
                $"Gmail OAuth token request failed. " +
                $"HTTP status: {(int)response.StatusCode}.");
        }

        var json =
            await response.Content.ReadAsStringAsync();

        using var document =
            JsonDocument.Parse(json);

        if (!document.RootElement.TryGetProperty(
            "access_token",
            out var token))
        {
            throw new InvalidOperationException(
                "Gmail OAuth response did not contain an access token.");
        }

        return token.GetString()
            ?? throw new InvalidOperationException(
                "Gmail access token is empty.");
    }

    // CONFIGURATION VALIDATION

    private string GetRequiredSetting(string key)
    {
        var value = _config[key];

        return !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new InvalidOperationException(
                $"Missing configuration setting: {key}.");
    }

    // EXISTING PASSWORD SETUP EMAIL

    public Task SendPasswordSetupAsync(
        string email,
        string name,
        string token)
    {
        var url = GetRequiredSetting(
            "Frontend:BaseUrl").TrimEnd('/');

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

    // EXISTING PASSWORD RESET EMAIL

    public Task SendResetPasswordAsync(
        string email,
        string token)
    {
        var url = GetRequiredSetting(
            "Frontend:BaseUrl").TrimEnd('/');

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
