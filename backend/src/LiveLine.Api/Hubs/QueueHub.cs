using Microsoft.AspNetCore.SignalR;

namespace LiveLine.Api.Hubs;

/// <summary>
/// Read-only SignalR Hub: visitors join per-queue groups to receive live updates.
/// </summary>
public sealed class QueueHub : Hub
{
    public static string GroupName(int queueId) => $"queue-{queueId}";

    public Task JoinQueue(int queueId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, GroupName(queueId));

    public Task LeaveQueue(int queueId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupName(queueId));
}
