using Microsoft.EntityFrameworkCore;
using Tracet.Application.Abstractions;
using Tracet.Application.Tags;
using Tracet.Domain.Entities;

namespace Tracet.Application.Pins;

public static class PinTagCounts
{
    // Undoes what each pin added to its place's tag counts; call before the pins are removed.
    public static async Task ReleaseAsync(IAppDbContext db, IReadOnlyCollection<Pin> pins, CancellationToken cancellationToken)
    {
        var released = pins
            .SelectMany(p => TagVector.Parse(p.TagsVectorJson).Distinct().Select(tagId => (p.LocationId, tagId)))
            .GroupBy(key => key)
            .ToDictionary(g => g.Key, g => g.Count());
        if (released.Count == 0) return;

        var locationIds = released.Keys.Select(k => k.LocationId).Distinct().ToList();
        var rows = await db.LocationTags.Where(lt => locationIds.Contains(lt.LocationId)).ToListAsync(cancellationToken);
        foreach (var row in rows)
        {
            if (!released.TryGetValue((row.LocationId, row.TagId), out var count)) continue;
            row.TagCount -= count;
            if (row.TagCount <= 0)
                db.LocationTags.Remove(row);
        }
    }
}
