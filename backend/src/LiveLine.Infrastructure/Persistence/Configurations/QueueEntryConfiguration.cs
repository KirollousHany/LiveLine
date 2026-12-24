using LiveLine.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LiveLine.Infrastructure.Persistence.Configurations;

public sealed class QueueEntryConfiguration : IEntityTypeConfiguration<QueueEntry>
{
    public void Configure(EntityTypeBuilder<QueueEntry> builder)
    {
        builder.ToTable("QueueEntries");

        builder.HasKey(e => e.Id);

        builder.Property(e => e.TurnNumber)
            .IsRequired();

        builder.Property(e => e.CustomerName)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(e => e.PhoneNumber)
            .IsRequired()
            .HasMaxLength(30);

        builder.Property(e => e.IsCancelled)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(e => e.CreatedAtUtc)
            .IsRequired();

        builder.HasIndex(e => new { e.QueueId, e.TurnNumber })
            .IsUnique();

        builder.HasOne(e => e.Queue)
            .WithMany(q => q.Entries)
            .HasForeignKey(e => e.QueueId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
