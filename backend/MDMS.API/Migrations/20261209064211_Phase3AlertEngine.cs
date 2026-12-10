using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MDMS.API.Migrations
{
    /// <inheritdoc />
    public partial class Phase3AlertEngine : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
    name: "IX_Alerts_MeterId_Rule",
    table: "Alerts");

            migrationBuilder.Sql(
                """
                UPDATE Alerts
                SET Status = 'Open'
                WHERE Status = 'Pending';
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Alerts",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "ResolutionNote",
                table: "Alerts",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);
            migrationBuilder.CreateIndex(
    name: "IX_Alerts_MeterId_Rule",
    table: "Alerts",
    columns: new[] { "MeterId", "Rule" },
    unique: true,
    filter: "[Rule] <> '' AND [Status] <> 'Resolved'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
    name: "IX_Alerts_MeterId_Rule",
    table: "Alerts");

            migrationBuilder.Sql(
                """
                UPDATE Alerts
                SET Status = 'Pending'
                WHERE Status = 'Open';
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Alerts",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20);

            migrationBuilder.AlterColumn<string>(
                name: "ResolutionNote",
                table: "Alerts",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(1000)",
                oldMaxLength: 1000,
                oldNullable: true);
            migrationBuilder.CreateIndex(
    name: "IX_Alerts_MeterId_Rule",
    table: "Alerts",
    columns: new[] { "MeterId", "Rule" },
    unique: true,
    filter: "[Rule] <> '' AND [Status] <> 'Resolved'");
        }
    }
}
