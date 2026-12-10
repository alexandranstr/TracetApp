using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Tracet.Application.Abstractions;

namespace Tracet.Application.Common;

public static class UniqueSave
{
    // Returns false when a unique index refused the row because another request saved the same thing first.
    public static async Task<bool> SaveUnlessDuplicateAsync(
        this IAppDbContext db, EntityEntry entry, Func<Task<bool>> duplicateExists, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException)
        {
            entry.State = EntityState.Detached;
            if (await duplicateExists())
                return false;
            throw;
        }
    }
}
