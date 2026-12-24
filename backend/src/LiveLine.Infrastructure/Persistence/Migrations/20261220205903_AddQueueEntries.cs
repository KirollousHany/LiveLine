using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LiveLine.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261220205903_AddQueueEntries : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "QueueEntries",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                QueueId = table.Column<int>(type: "int", nullable: false),
                TurnNumber = table.Column<int>(type: "int", nullable: false),
                CustomerName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                PhoneNumber = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_QueueEntries", x => x.Id);
                table.ForeignKey(
                    name: "FK_QueueEntries_Queues_QueueId",
                    column: x => x.QueueId,
                    principalTable: "Queues",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_QueueEntries_QueueId_TurnNumber",
            table: "QueueEntries",
            columns: new[] { "QueueId", "TurnNumber" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "QueueEntries");
    }
}
