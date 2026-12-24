using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LiveLine.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261220213014_AddScheduledEndUtc : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(
            name: "ScheduledEndUtc",
            table: "Queues",
            type: "datetime2",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "ScheduledEndUtc",
            table: "Queues");
    }
}
