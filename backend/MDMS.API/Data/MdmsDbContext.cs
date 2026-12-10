using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using MDMS.API.Models;

namespace MDMS.API.Data;

public class MdmsDbContext : DbContext
{
    public MdmsDbContext(
        DbContextOptions<MdmsDbContext> options)
        : base(options)
    {
    }

    public DbSet<Zone> Zones => Set<Zone>();

    public DbSet<User> Users => Set<User>();

    public DbSet<Meter> Meters => Set<Meter>();

    public DbSet<Bill> Bills => Set<Bill>();

    public DbSet<BillDay> BillDays => Set<BillDay>();

    public DbSet<Reading> Readings => Set<Reading>();

    public DbSet<Alert> Alerts => Set<Alert>();

    public DbSet<Notification> Notifications
        => Set<Notification>();

    public DbSet<AuditLog> AuditLogs
        => Set<AuditLog>();

    public DbSet<Setting> Settings
        => Set<Setting>();

    public DbSet<PasswordResetToken> PasswordResetTokens
        => Set<PasswordResetToken>();

    // PHASE 3

    public DbSet<Payment> Payments
        => Set<Payment>();

    public DbSet<NotificationDelivery> NotificationDeliveries
        => Set<NotificationDelivery>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        base.ConfigureConventions(configurationBuilder);
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcTimestampConverter>();
    }

    protected override void OnModelCreating(
        ModelBuilder model)
    {
        base.OnModelCreating(model);

        // These values identify billing calendar dates, independent of time zones.
        model.Entity<Bill>().Property(x => x.Month).HasColumnType("date");
        model.Entity<Bill>().Property(x => x.DueDate).HasColumnType("date");
        model.Entity<BillDay>().Property(x => x.Date).HasColumnType("date");

        model.Entity<AuditLog>().HasIndex(a => a.Timestamp);
        model.Entity<Notification>().HasIndex(n => new { n.UserId, n.IsRead, n.Timestamp });
        model.Entity<Alert>().HasIndex(a => new { a.ZoneId, a.Status, a.Timestamp });
        model.Entity<Bill>().HasIndex(b => b.UserId);
        model.Entity<Payment>().HasIndex(p => p.UserId);
        model.Entity<Bill>().HasIndex(b => new { b.UserId, b.Month });
        model.Entity<Payment>().HasIndex(p => new { p.UserId, p.Timestamp });

        model.Entity<RolePermission>(entity =>
        {
            entity.Property(x => x.Role).HasMaxLength(30).IsRequired();
            entity.Property(x => x.Permission).HasMaxLength(100).IsRequired();
            entity.HasIndex(x => new { x.Role, x.Permission }).IsUnique();
        });

        // USER RELATIONSHIPS

        model.Entity<User>()
            .HasOne<Zone>()
            .WithMany()
            .HasForeignKey(x => x.ZoneId)
            .OnDelete(DeleteBehavior.Restrict);

        // METER RELATIONSHIPS

        model.Entity<Meter>()
            .HasOne<Zone>()
            .WithMany()
            .HasForeignKey(x => x.ZoneId)
            .OnDelete(DeleteBehavior.Restrict);

        model.Entity<Meter>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        model.Entity<Meter>()
            .HasIndex(x => x.MeterNumber)
            .IsUnique();

        // BILL RELATIONSHIPS

        model.Entity<Bill>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId);

        model.Entity<BillDay>()
            .HasOne<Bill>()
            .WithMany()
            .HasForeignKey(x => x.BillId);

        // READING RELATIONSHIPS

        model.Entity<Reading>()
            .HasOne<Meter>()
            .WithMany()
            .HasForeignKey(x => x.MeterId);

        // DECIMAL PRECISION

        model.Entity<Bill>()
            .Property(x => x.Amount)
            .HasPrecision(18, 2);

        model.Entity<BillDay>()
            .Property(x => x.Cost)
            .HasPrecision(18, 2);

        // PASSWORD RESET TOKENS

        model.Entity<PasswordResetToken>()
            .Property(t => t.TokenHash)
            .HasMaxLength(64)
            .IsRequired();

        model.Entity<PasswordResetToken>()
            .HasIndex(t => t.TokenHash)
            .IsUnique();

        model.Entity<PasswordResetToken>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(t => t.UserId);

        // ==========================================
        // PHASE 3: BILLING
        // ==========================================

        model.Entity<Bill>()
            .HasOne<Meter>()
            .WithMany()
            .HasForeignKey(x => x.MeterId)
            .OnDelete(DeleteBehavior.Restrict);

        model.Entity<Bill>()
            .HasIndex(x => new
            {
                x.MeterId,
                x.Month
            })
            .IsUnique()
            .HasFilter(""" "MeterId" IS NOT NULL """);

        model.Entity<Bill>()
            .Property(x => x.Units)
            .HasPrecision(18, 6);

        model.Entity<Bill>()
            .Property(x => x.EnergyCharge)
            .HasPrecision(18, 2);

        model.Entity<Bill>()
            .Property(x => x.FixedCharge)
            .HasPrecision(18, 2);

        model.Entity<Bill>()
            .Property(x => x.Tax)
            .HasPrecision(18, 2);

        model.Entity<Bill>()
            .Property(x => x.LateFee)
            .HasPrecision(18, 2);

        // ==========================================
        // PHASE 3: PAYMENTS
        // ==========================================

        model.Entity<Payment>(entity =>
        {
            entity.Property(p => p.Amount)
                .HasPrecision(18, 2);

            entity.Property(p => p.Method)
                .HasMaxLength(30);

            entity.Property(p => p.Status)
                .HasMaxLength(20);

            entity.Property(p => p.TransactionId)
                .HasMaxLength(100);

            entity.HasIndex(p => p.TransactionId)
                .IsUnique();

            // Only one successful payment per bill.

            entity.HasIndex(p => p.BillId)
                .IsUnique()
                .HasFilter(""" "Status" = 'Success' """);

            entity.HasOne<Bill>()
                .WithMany()
                .HasForeignKey(p => p.BillId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne<User>()
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ==========================================
        // PHASE 3: READING PERFORMANCE
        // ==========================================

        model.Entity<Reading>()
            .HasIndex(x => new
            {
                x.MeterId,
                x.Date
            });

        // ==========================================
        // PHASE 3: ALERTS
        // ==========================================

        model.Entity<Alert>(entity =>
        {
            entity.Property(x => x.Rule)
                .HasMaxLength(100);

            entity.Property(x => x.Status)
                .HasMaxLength(20);

            entity.Property(x => x.ResolutionNote)
                .HasMaxLength(1000);

            // Prevent duplicate unresolved alerts
            // for the same meter and rule.

            entity.HasIndex(x => new
            {
                x.MeterId,
                x.Rule
            })
            .IsUnique()
            .HasFilter(
                """ "Rule" <> '' AND "Status" <> 'Resolved' """);
        });

        // ==========================================
        // PHASE 3: NOTIFICATION DELIVERY
        // ==========================================

        model.Entity<NotificationDelivery>(entity =>
{
    entity.HasOne<Notification>()
        .WithMany()
        .HasForeignKey(x => x.NotificationId)
        .OnDelete(DeleteBehavior.Cascade);

    entity.Property(x => x.Channel)
        .HasMaxLength(30);

    entity.Property(x => x.Status)
        .HasMaxLength(20);

    entity.Property(x => x.Recipient)
        .HasMaxLength(320);

    entity.Property(x => x.ErrorMessage)
        .HasMaxLength(1000);

    entity.HasIndex(x => new
    {
        x.NotificationId,
        x.Channel
    })
    .IsUnique();
});
        model.Entity<Notification>(entity =>
{
    entity.Property(x => x.DeduplicationKey)
        .HasMaxLength(150);

    entity.HasIndex(x => x.DeduplicationKey)
        .IsUnique()
        .HasFilter(""" "DeduplicationKey" IS NOT NULL """);
});
    }

}

// The API and seed data treat unspecified event times as UTC clock values.
internal sealed class UtcTimestampConverter() : ValueConverter<DateTime, DateTime>(
    value => value.Kind == DateTimeKind.Local
        ? value.ToUniversalTime()
        : DateTime.SpecifyKind(value, DateTimeKind.Utc),
    value => value);
