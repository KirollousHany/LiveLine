using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Application.Interfaces.Services;
using LiveLine.Application.Mappers;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Application.Services;

/// <summary>
/// Single Responsibility (SOLID - S): serves minimal, privacy-safe queue snapshots for visitors.
/// </summary>
public sealed class PublicQueueService(IQueueRepository queueRepository) : IPublicQueueService
{
    public async Task<PublicQueueDto> GetPublicQueueAsync(int queueId, CancellationToken ct = default)
    {
        var queue = await queueRepository.GetByIdReadOnlyAsync(queueId, ct)
            ?? throw new NotFoundException($"Queue #{queueId} was not found.");

        return queue.ToPublicDto();
    }
}
