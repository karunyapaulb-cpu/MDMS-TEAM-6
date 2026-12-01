using Microsoft.EntityFrameworkCore;
using MDMS.API.Data;
using MDMS.API.Services;
using MDMS.API.Models;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using MDMS.API.Services;
using MDMS.API.Models;
using Microsoft.AspNetCore.Identity;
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
    options.UseSqlServer(
        builder.Configuration.GetConnectionString(
            "DefaultConnection")));

builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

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


var app = builder.Build();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("ReactApp");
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

app.Run();