using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MDMS.API.Migrations
{
    /// <inheritdoc />
    public partial class TrackCascadeDeactivation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DeactivatedBy",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeactivatedBy",
                table: "Meters",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DeactivatedBy",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DeactivatedBy",
                table: "Meters");
        }
    }
}
