using LiveLine.Application.DTOs;

namespace LiveLine.Application.Interfaces.Services;

public interface IOrgQueueService
{
    Task<IReadOnlyList<OrgQueueDto>> GetActiveQueuesAsync(int organizationId, CancellationToken ct = default);
    Task<OrgQueueDto> GetQueueByIdAsync(int organizationId, int queueId, CancellationToken ct = default);
    Task<OrgQueueDto> CreateQueueAsync(int organizationId, CreateQueueRequest request, CancellationToken ct = default);
    Task<OrgQueueDto> AdvanceTurnAsync(int organizationId, int queueId, AdvanceTurnRequest request, CancellationToken ct = default);
    Task<OrgQueueDto> ExtendTurnAsync(int organizationId, int queueId, ExtendTurnRequest request, CancellationToken ct = default);
    Task<OrgQueueDto> UpdateStateAsync(int organizationId, int queueId, UpdateQueueStateRequest request, CancellationToken ct = default);
    Task<OrgQueueDto> AddEntryAsync(int organizationId, int queueId, AddQueueEntryRequest request, CancellationToken ct = default);
    Task<OrgQueueDto> UpdateEntryAsync(int organizationId, int queueId, int entryId, AddQueueEntryRequest request, CancellationToken ct = default);
    Task<OrgQueueDto> DeleteEntryAsync(int organizationId, int queueId, int entryId, CancellationToken ct = default);
}
