using LiveLine.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LiveLine.Infrastructure.Persistence.Configurations;

public sealed class OrganizationConfiguration : IEntityTypeConfiguration<Organization>
{
    public void Configure(EntityTypeBuilder<Organization> builder)
    {
        builder.ToTable("Organizations");

        builder.HasKey(o => o.Id);

        builder.Property(o => o.Name)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(o => o.Email)
            .IsRequired()
            .HasMaxLength(160);

        builder.HasIndex(o => o.Email)
            .IsUnique();

        builder.Property(o => o.PasswordHash)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(o => o.IsActive)
            .IsRequired();

        builder.Property(o => o.CreatedAtUtc)
            .IsRequired();

        builder.HasMany(o => o.Queues)
            .WithOne(q => q.Organization)
            .HasForeignKey(q => q.OrganizationId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
