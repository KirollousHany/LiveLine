using LiveLine.Application.DTOs;

namespace LiveLine.Application.Interfaces.Services;

/// <summary>
/// Interface Segregation (SOLID - I): public visitor queries are separated from org management.
/// </summary>
public interface IPublicQueueService
{
    Task<PublicQueueDto> GetPublicQueueAsync(int queueId, CancellationToken ct = default);
}
