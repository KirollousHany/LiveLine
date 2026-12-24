using LiveLine.Application.DTOs;
using LiveLine.Application.Interfaces.Infrastructure;
using Microsoft.AspNetCore.SignalR;

namespace LiveLine.Api.Hubs;

/// <summary>
/// Observer / Pub-Sub pattern: pushes QueueUpdated events only to clients watching that queue.
/// </summary>
public sealed class SignalRQueueNotifier(IHubContext<QueueHub> hubContext) : IQueueNotifier
{
    public async Task NotifyQueueUpdatedAsync(PublicQueueDto queue, CancellationToken ct = default) =>
        await hubContext.Clients
            .Group(QueueHub.GroupName(queue.Id))
            .SendAsync("QueueUpdated", queue, ct);
}
