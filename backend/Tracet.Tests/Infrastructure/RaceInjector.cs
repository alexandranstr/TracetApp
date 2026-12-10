using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Tracet.Tests.Infrastructure;

// Runs a write just before the next save, like a second request that got there first.
public sealed class RaceInjector : SaveChangesInterceptor
{
    private Func<DbContext, Task>? _pending;

    public void BeforeNextSave(Func<DbContext, Task> action) => _pending = action;

    public override async ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        var action = Interlocked.Exchange(ref _pending, null);
        if (action is not null && eventData.Context is not null)
            await action(eventData.Context);
        return result;
    }
}
