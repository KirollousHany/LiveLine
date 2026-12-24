using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LiveLine.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261220174455_AddTurnTimerFields : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "EstimatedMinutesPerTurn",
            table: "Queues",
            type: "int",
            nullable: false,
            defaultValue: 10);

        migrationBuilder.AddColumn<DateTime>(
            name: "TurnEndsAtUtc",
            table: "Queues",
            type: "datetime2",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "EstimatedMinutesPerTurn",
            table: "Queues");

        migrationBuilder.DropColumn(
            name: "TurnEndsAtUtc",
            table: "Queues");
    }
}
