using LiveLine.Application.DTOs;

namespace LiveLine.Application.Interfaces.Infrastructure;

/// <summary>
/// Observer / Pub-Sub port (Dependency Inversion): Application broadcasts updates without knowing about SignalR.
/// </summary>
public interface IQueueNotifier
{
    Task NotifyQueueUpdatedAsync(PublicQueueDto queue, CancellationToken ct = default);
}
