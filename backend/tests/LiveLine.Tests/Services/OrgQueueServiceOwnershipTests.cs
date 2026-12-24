using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Infrastructure;
using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Application.Services;
using LiveLine.Domain.Entities;
using LiveLine.Domain.Enums;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Tests.Services;

public sealed class OrgQueueServiceOwnershipTests
{
    [Fact]
    public async Task AdvanceTurnAsync_WhenOrgDoesNotOwnQueue_ThrowsForbiddenAndDoesNotSaveOrNotify()
    {
        var queue = new Queue(organizationId: 2, "Bank Counter", QueueCategory.Bank);
        var repo = new FakeQueueRepository(queue);
        var notifier = new FakeQueueNotifier();
        var service = new OrgQueueService(repo, notifier);

        await Assert.ThrowsAsync<ForbiddenQueueAccessException>(() =>
            service.AdvanceTurnAsync(organizationId: 1, queueId: 101, new AdvanceTurnRequest(1)));

        Assert.Equal(0, repo.SaveCount);
        Assert.Equal(0, notifier.NotifyCount);
    }

    [Fact]
    public async Task UpdateStateAsync_WhenOrgDoesNotOwnQueue_ThrowsForbiddenAndDoesNotSaveOrNotify()
    {
        var queue = new Queue(organizationId: 2, "Bank Counter", QueueCategory.Bank);
        var repo = new FakeQueueRepository(queue);
        var notifier = new FakeQueueNotifier();
        var service = new OrgQueueService(repo, notifier);

        await Assert.ThrowsAsync<ForbiddenQueueAccessException>(() =>
            service.UpdateStateAsync(organizationId: 1, queueId: 101,
                new UpdateQueueStateRequest(0, QueueStatus.Delayed, "Late", 30)));

        Assert.Equal(0, repo.SaveCount);
        Assert.Equal(0, notifier.NotifyCount);
    }

    [Fact]
    public async Task AdvanceTurnAsync_WhenOwnerUpdates_SavesAndBroadcastsLiveNotification()
    {
        var queue = new Queue(organizationId: 5, "Al-Noor Clinic", QueueCategory.Clinic);
        var repo = new FakeQueueRepository(queue);
        var notifier = new FakeQueueNotifier();
        var service = new OrgQueueService(repo, notifier);

        var result = await service.AdvanceTurnAsync(organizationId: 5, queueId: 101, new AdvanceTurnRequest(1));

        Assert.Equal(1, result.CurrentTurn);
        Assert.Equal(QueueStatus.InProgress, result.Status);
        Assert.Equal(1, repo.SaveCount);
        Assert.Equal(1, notifier.NotifyCount);
        Assert.Equal(1, notifier.LastDto?.CurrentTurn);
    }

    // Liskov Substitution (SOLID - L): test fakes honor IQueueRepository & IQueueNotifier contracts.
    private sealed class FakeQueueRepository(Queue seededQueue) : IQueueRepository
    {
        public int SaveCount { get; private set; }

        public Task<Queue?> GetByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult<Queue?>(seededQueue);

        public Task<Queue?> GetByIdReadOnlyAsync(int id, CancellationToken ct = default) =>
            Task.FromResult<Queue?>(seededQueue);

        public Task<IReadOnlyList<Queue>> GetActiveByOrganizationIdAsync(int organizationId, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<Queue>>([seededQueue]);

        public Task AddAsync(Queue queue, CancellationToken ct = default) => Task.CompletedTask;
        public Task AddEntryAsync(QueueEntry entry, CancellationToken ct = default) => Task.CompletedTask;
        public void RemoveEntry(QueueEntry entry) { }

        public Task SaveChangesAsync(CancellationToken ct = default)
        {
            SaveCount++;
            return Task.CompletedTask;
        }
    }

    private sealed class FakeQueueNotifier : IQueueNotifier
    {
        public int NotifyCount { get; private set; }
        public PublicQueueDto? LastDto { get; private set; }

        public Task NotifyQueueUpdatedAsync(PublicQueueDto queue, CancellationToken ct = default)
        {
            NotifyCount++;
            LastDto = queue;
            return Task.CompletedTask;
        }
    }
}
