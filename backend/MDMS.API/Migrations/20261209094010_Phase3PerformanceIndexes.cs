using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MDMS.API.Migrations
{
    /// <inheritdoc />
    public partial class Phase3PerformanceIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Payments_UserId_Timestamp",
                table: "Payments",
                columns: new[] { "UserId", "Timestamp" });

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_UserId_IsRead_Timestamp",
                table: "Notifications",
                columns: new[] { "UserId", "IsRead", "Timestamp" });

            migrationBuilder.CreateIndex(
                name: "IX_Bills_UserId_Month",
                table: "Bills",
                columns: new[] { "UserId", "Month" });

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogs_Timestamp",
                table: "AuditLogs",
                column: "Timestamp");

            migrationBuilder.CreateIndex(
                name: "IX_Alerts_ZoneId_Status_Timestamp",
                table: "Alerts",
                columns: new[] { "ZoneId", "Status", "Timestamp" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Payments_UserId_Timestamp",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Notifications_UserId_IsRead_Timestamp",
                table: "Notifications");

            migrationBuilder.DropIndex(
                name: "IX_Bills_UserId_Month",
                table: "Bills");

            migrationBuilder.DropIndex(
                name: "IX_AuditLogs_Timestamp",
                table: "AuditLogs");

            migrationBuilder.DropIndex(
                name: "IX_Alerts_ZoneId_Status_Timestamp",
                table: "Alerts");
        }
    }
}
