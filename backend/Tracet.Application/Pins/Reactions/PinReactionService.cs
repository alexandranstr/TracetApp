using Microsoft.EntityFrameworkCore;
using Tracet.Application.Abstractions;
using Tracet.Application.Common;
using Tracet.Application.Social;
using Tracet.Domain.Entities;

namespace Tracet.Application.Pins.Reactions;

public interface IPinReactionService
{
    Task<Result<PinReactions>> GetAsync(string userId, int pinId, CancellationToken cancellationToken = default);

    Task<Result<PinLikes>> LikeAsync(string userId, int pinId, CancellationToken cancellationToken = default);

    Task<Result<PinLikes>> UnlikeAsync(string userId, int pinId, CancellationToken cancellationToken = default);

    Task<Result<PinComment>> CommentAsync(string userId, int pinId, string? text, CancellationToken cancellationToken = default);

    Task<Result> DeleteCommentAsync(string userId, int pinId, int commentId, CancellationToken cancellationToken = default);
}

public sealed class PinReactionService(IAppDbContext db, ISocialGraph socialGraph) : IPinReactionService
{
    public const int MaxCommentLength = 500;

    private static readonly Error PinNotFound = Error.NotFound("Pin not found.");

    public async Task<Result<PinReactions>> GetAsync(string userId, int pinId, CancellationToken cancellationToken = default)
    {
        var access = await VisiblePinAsync(userId, pinId, cancellationToken);
        if (!access.IsSuccess)
            return access.Error!;

        var hidden = access.Value.Audience.BlockedUserIds;
        var comments = await db.PinComments
            .Include(c => c.User)
            .Where(c => c.PinId == pinId && !hidden.Contains(c.UserId))
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);
        var likers = await db.PinLikes
            .Include(l => l.User)
            .Where(l => l.PinId == pinId && !hidden.Contains(l.UserId))
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Select(l => new PinLiker(
                l.UserId,
                l.User == null ? "Traveler" : (string.IsNullOrWhiteSpace(l.User.DisplayName) ? l.User.Username : l.User.DisplayName),
                l.User == null ? null : l.User.PhotoUrl))
            .ToListAsync(cancellationToken);

        return new PinReactions(
            likers.Count,
            likers.Any(l => l.UserId == userId),
            likers,
            comments.Select(c => ToComment(c, userId, access.Value.Pin.UserId)).ToList());
    }

    public async Task<Result<PinLikes>> LikeAsync(string userId, int pinId, CancellationToken cancellationToken = default)
    {
        var access = await VisiblePinAsync(userId, pinId, cancellationToken);
        if (!access.IsSuccess)
            return access.Error!;

        if (!await db.PinLikes.AnyAsync(l => l.PinId == pinId && l.UserId == userId, cancellationToken))
        {
            var like = db.PinLikes.Add(new PinLike { PinId = pinId, UserId = userId, CreatedAt = DateTime.UtcNow });
            await db.SaveUnlessDuplicateAsync(like,
                () => db.PinLikes.AnyAsync(l => l.PinId == pinId && l.UserId == userId, cancellationToken),
                cancellationToken);
        }
        return await LikesAsync(userId, access.Value.Audience, pinId, cancellationToken);
    }

    public async Task<Result<PinLikes>> UnlikeAsync(string userId, int pinId, CancellationToken cancellationToken = default)
    {
        var access = await VisiblePinAsync(userId, pinId, cancellationToken);
        if (!access.IsSuccess)
            return access.Error!;

        await db.PinLikes.Where(l => l.PinId == pinId && l.UserId == userId).ExecuteDeleteAsync(cancellationToken);
        return await LikesAsync(userId, access.Value.Audience, pinId, cancellationToken);
    }

    public async Task<Result<PinComment>> CommentAsync(
        string userId, int pinId, string? text, CancellationToken cancellationToken = default)
    {
        var trimmed = text?.Trim() ?? string.Empty;
        if (trimmed.Length == 0)
            return Error.Validation("Comment cannot be empty.");
        if (trimmed.Length > MaxCommentLength)
            return Error.Validation($"Comment is too long. Maximum {MaxCommentLength} characters.");

        var access = await VisiblePinAsync(userId, pinId, cancellationToken);
        if (!access.IsSuccess)
            return access.Error!;

        var comment = db.PinComments.Add(new Domain.Entities.PinComment
        {
            PinId = pinId,
            UserId = userId,
            Text = trimmed,
            CreatedAt = DateTime.UtcNow
        }).Entity;
        await db.SaveChangesAsync(cancellationToken);
        await db.Users.Where(u => u.Id == userId).LoadAsync(cancellationToken);
        return ToComment(comment, userId, access.Value.Pin.UserId);
    }

    public async Task<Result> DeleteCommentAsync(
        string userId, int pinId, int commentId, CancellationToken cancellationToken = default)
    {
        var access = await VisiblePinAsync(userId, pinId, cancellationToken);
        if (!access.IsSuccess)
            return access.Error!;

        var comment = await db.PinComments.FirstOrDefaultAsync(c => c.Id == commentId && c.PinId == pinId, cancellationToken);
        if (comment is null)
            return Error.NotFound("Comment not found.");
        if (comment.UserId != userId && access.Value.Pin.UserId != userId)
            return Error.Forbidden("You can only delete your own comments or comments on your pins.");

        db.PinComments.Remove(comment);
        await db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private async Task<Result<(Pin Pin, PinAudience Audience)>> VisiblePinAsync(
        string userId, int pinId, CancellationToken cancellationToken)
    {
        var audience = await socialGraph.PinAudienceAsync(userId, cancellationToken);
        var pin = await db.Pins
            .Where(p => p.Id == pinId)
            .Where(PinQueries.VisibleTo(audience))
            .FirstOrDefaultAsync(cancellationToken);
        return pin is null ? PinNotFound : (pin, audience);
    }

    private async Task<PinLikes> LikesAsync(
        string userId, PinAudience audience, int pinId, CancellationToken cancellationToken) =>
        new(await db.PinLikes.CountAsync(l => l.PinId == pinId && !audience.BlockedUserIds.Contains(l.UserId), cancellationToken),
            await db.PinLikes.AnyAsync(l => l.PinId == pinId && l.UserId == userId, cancellationToken));

    private static PinComment ToComment(Domain.Entities.PinComment comment, string viewerId, string pinOwnerId) => new(
        comment.Id,
        comment.UserId,
        comment.User?.PublicName ?? "Traveler",
        comment.User?.PhotoUrl,
        comment.Text,
        comment.CreatedAt,
        comment.UserId == viewerId || pinOwnerId == viewerId);
}
