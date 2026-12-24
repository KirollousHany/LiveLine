using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LiveLine.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261221120050_AddQueueEntryIsCancelled : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(
            name: "IsCancelled",
            table: "QueueEntries",
            type: "bit",
            nullable: false,
            defaultValue: false);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "IsCancelled",
            table: "QueueEntries");
    }
}
