using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tracet.Application.Abstractions;
using Tracet.Application.Common;
using Tracet.Domain.Entities;

namespace Tracet.Application.Conversations;

public static class ConversationQueries
{
    public static Expression<Func<Conversation, bool>> Involving(string userId) =>
        c => c.User1Id == userId || c.User2Id == userId;

    public static Expression<Func<Conversation, bool>> Between(string userId, string otherUserId) =>
        c => (c.User1Id == userId && c.User2Id == otherUserId) ||
             (c.User1Id == otherUserId && c.User2Id == userId);

    // Saves pending changes too, so a new conversation has its id when this returns.
    public static async Task<Conversation> GetOrAddConversationAsync(
        this IAppDbContext db, string userId, string otherUserId, CancellationToken cancellationToken = default)
    {
        var existing = await db.Conversations.FirstOrDefaultAsync(Between(userId, otherUserId), cancellationToken);
        if (existing is not null)
            return existing;

        var added = db.Conversations.Add(new Conversation
        {
            User1Id = userId,
            User2Id = otherUserId,
            LastMessage = string.Empty,
            LastMessageAt = DateTime.UtcNow
        });
        if (await db.SaveUnlessDuplicateAsync(added,
                () => db.Conversations.AnyAsync(Between(userId, otherUserId), cancellationToken), cancellationToken))
            return added.Entity;

        await db.SaveChangesAsync(cancellationToken);
        return await db.Conversations.FirstAsync(Between(userId, otherUserId), cancellationToken);
    }
}
