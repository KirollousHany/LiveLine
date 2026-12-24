using LiveLine.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LiveLine.Infrastructure.Persistence.Configurations;

public sealed class QueueConfiguration : IEntityTypeConfiguration<Queue>
{
    public void Configure(EntityTypeBuilder<Queue> builder)
    {
        builder.ToTable("Queues");

        builder.HasKey(q => q.Id);

        // Start Queue IDs at 101 so every queue gets a clean, memorable number like 101, 123
        builder.Property(q => q.Id)
            .UseIdentityColumn(seed: 101, increment: 1);

        builder.Property(q => q.Title)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(q => q.Category)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(32);

        builder.Property(q => q.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(32);

        builder.Property(q => q.CurrentTurn)
            .IsRequired();

        builder.Property(q => q.EstimatedMinutesPerTurn)
            .IsRequired()
            .HasDefaultValue(10);

        builder.Property(q => q.Note)
            .HasMaxLength(280);

        builder.Property(q => q.CreatedAtUtc)
            .IsRequired();

        builder.Property(q => q.UpdatedAtUtc)
            .IsRequired();

        builder.HasIndex(q => new { q.OrganizationId, q.Status });
    }
}
