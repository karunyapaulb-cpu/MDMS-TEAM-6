using MDMS.API.Middleware;
using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using MDMS.API.Services;
using MDMS.API.Models;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Authorization;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddScoped<EmailService>();

builder.Services.AddScoped<
    IPasswordHasher<User>,
    PasswordHasher<User>>();

builder.Services.AddDbContext<MdmsDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString(
            "DefaultConnection")));

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()
    ?? Array.Empty<string>();

allowedOrigins = allowedOrigins
    .Concat(new[]
    {
        "http://localhost:5173",
        "https://mdms-team-6.vercel.app",
        "https://mdms-team-6-git-deployment-postgresql-kay-s-projects147348.vercel.app"
    })
    .Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Select(origin => origin.Trim().TrimEnd('/'))
    .Distinct()
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

Console.WriteLine(
    $"Allowed CORS origins: {string.Join(", ", allowedOrigins)}");

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddScoped<TokenService>();
builder.Services.AddHttpContextAccessor();

builder.Services.AddScoped<CurrentUserService>();
builder.Services.AddScoped<AuditService>();

builder.Services
    .AddAuthentication(
        JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer =
                builder.Configuration["Jwt:Issuer"],

            ValidAudience =
                builder.Configuration["Jwt:Audience"],

            IssuerSigningKey =
                new SymmetricSecurityKey(
                    Convert.FromBase64String(
                        builder.Configuration["Jwt:Key"]!)),

            ClockSkew = TimeSpan.Zero
        };

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var db = context.HttpContext
                    .RequestServices
                    .GetRequiredService<MdmsDbContext>();

                var id = context.Principal?
                    .FindFirstValue(
                        ClaimTypes.NameIdentifier);

                if (!int.TryParse(id, out int userId))
                {
                    context.Fail("Invalid identity.");
                    return;
                }

                var user = await db.Users
                    .FindAsync(userId);

                var version = context.Principal?
                    .FindFirstValue("tokenVersion");

                if (user == null ||
                    user.Status != "Active" ||
                    version != user.TokenVersion.ToString())
                {
                    context.Fail("Session expired.");
                }
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy =
        new AuthorizationPolicyBuilder()
            .RequireAuthenticatedUser()
            .Build();
});

// PHASE 3 - BILLING SERVICES

builder.Services
    .AddScoped<BillGenerationService>();

builder.Services
    .AddScoped<OverdueBillService>();

builder.Services
    .AddHostedService<BillingBackgroundService>();
// Phase 3 - Payment services

builder.Services.AddScoped<MockPaymentGateway>();

builder.Services.AddScoped<PaymentService>();

// Phase 3 - Live meter reading simulation

builder.Services
    .AddOptions<ReadingSimulatorOptions>()
    .Bind(builder.Configuration.GetSection(
        "ReadingSimulator"))
    .Validate(o =>
        o.IntervalSeconds >= 10
        && o.IntervalSeconds <= 30,
        "Reading interval must be 10 to 30 seconds.")
    .Validate(o =>
        o.SpikeProbability >= 0
        && o.SpikeProbability <= 1,
        "Invalid spike probability.")
    .Validate(o =>
        o.GapProbability >= 0
        && o.GapProbability <= 1,
        "Invalid gap probability.")
    .Validate(o =>
        o.SimulatedMinutesPerReading > 0,
        "Simulated duration must be positive.")
    .ValidateOnStart();

builder.Services
    .AddScoped<MeterReadingSimulator>();

builder.Services
    .AddHostedService<ReadingBackgroundService>();

builder.Services.AddScoped<AlertEngineService>();

builder.Services.AddHostedService<
    AlertBackgroundService>();

// PHASE 3: NOTIFICATION DELIVERY

builder.Services.AddScoped<SmsService>();

builder.Services.AddScoped<
    NotificationDeliveryService>();

builder.Services.AddHostedService<
    NotificationBackgroundService>();

// PHASE 3: PAYMENT REMINDERS

builder.Services.AddScoped<
    PaymentReminderService>();

builder.Services.AddHostedService<
    PaymentReminderBackgroundService>();

builder.Services.AddScoped<EnterprisePolicyService>();
builder.Services.AddScoped<RetentionService>();
builder.Services.AddHostedService<RetentionBackgroundService>();
builder.Services.AddScoped<PermissionService>();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

var app = builder.Build();
app.UseExceptionHandler();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseRouting();

app.UseCors("Frontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider
        .GetRequiredService<MdmsDbContext>();

    db.Database.Migrate();
    DbSeeder.Seed(db);
    AuthSeeder.Seed(db, app.Configuration);

}
app.MapGet("/health", () =>
    Results.Ok(new
    {
        status = "Healthy",
        application = "MDMS API"
    })
).AllowAnonymous();
app.Run();
