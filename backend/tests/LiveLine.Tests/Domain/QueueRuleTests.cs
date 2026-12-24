using LiveLine.Domain.Entities;
using LiveLine.Domain.Enums;
using LiveLine.Domain.Exceptions;

namespace LiveLine.Tests.Domain;

public sealed class QueueRuleTests
{
    [Fact]
    public void AdvanceTurn_FromNotStarted_StartsQueueAndSetsTimer()
    {
        var queue = new Queue(1, "Dr. Ahmed Clinic", QueueCategory.Clinic, estimatedMinutesPerTurn: 15);

        queue.AdvanceTurn(1);

        Assert.Equal(1, queue.CurrentTurn);
        Assert.Equal(QueueStatus.InProgress, queue.Status);
        Assert.NotNull(queue.TurnEndsAtUtc);
    }

    [Fact]
    public void UpdateState_FromInProgressToDelayed_ThrowsDomainRuleException()
    {
        var queue = new Queue(1, "Dr. Ahmed Clinic", QueueCategory.Clinic);
        queue.AdvanceTurn(1);

        Assert.Throws<DomainRuleException>(() =>
            queue.UpdateState(1, QueueStatus.Delayed, "Late", delayMinutes: 30));
    }

    [Fact]
    public void UpdateState_FromFinishedToInProgress_ThrowsDomainRuleException()
    {
        var queue = new Queue(1, "Dr. Ahmed Clinic", QueueCategory.Clinic);
        queue.AdvanceTurn(1);
        queue.UpdateState(1, QueueStatus.Finished, null);

        Assert.Throws<DomainRuleException>(() =>
            queue.UpdateState(2, QueueStatus.InProgress, null));
    }

    [Fact]
    public void UpdateState_NegativeTurn_ThrowsDomainRuleException()
    {
        var queue = new Queue(1, "Dr. Ahmed Clinic", QueueCategory.Clinic);

        Assert.Throws<DomainRuleException>(() =>
            queue.UpdateState(-1, QueueStatus.NotStarted, null));
    }

    [Fact]
    public void GetMaxCapacity_SixHoursAtSixtyMinutesPerTurn_ReturnsSix()
    {
        var start = new DateTime(2026, 12, 20, 12, 0, 0, DateTimeKind.Utc);
        var end = new DateTime(2026, 12, 20, 18, 0, 0, DateTimeKind.Utc);
        var queue = new Queue(1, "Dr. Ahmed Clinic", QueueCategory.Clinic, start, null, 60, end);

        Assert.Equal(6, queue.GetMaxCapacity());
    }

    [Theory]
    [InlineData("01012345678", true)]
    [InlineData("01198765432", true)]
    [InlineData("01234567890", true)]
    [InlineData("01555555555", true)]
    [InlineData("12345", false)]
    [InlineData("01912345678", false)]
    [InlineData("0101234567", false)]
    public void QueueEntry_ValidatesEgyptianMobileNumber(string phone, bool expectedValid)
    {
        if (expectedValid)
        {
            var entry = new QueueEntry(101, 1, "Mohamed Ali", phone);
            Assert.Equal(phone, entry.PhoneNumber);
        }
        else
        {
            Assert.Throws<DomainRuleException>(() => new QueueEntry(101, 1, "Mohamed Ali", phone));
        }
    }
}
