using LiveLine.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace LiveLine.Infrastructure.Persistence;

public sealed class LiveLineDbContext(DbContextOptions<LiveLineDbContext> options) : DbContext(options)
{
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<Queue> Queues => Set<Queue>();
    public DbSet<QueueEntry> QueueEntries => Set<QueueEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(LiveLineDbContext).Assembly);
    }
}
