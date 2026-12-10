using Microsoft.EntityFrameworkCore;
using Tracet.Application.Abstractions;
using Tracet.Application.Common;
using Tracet.Application.Conversations;
using Tracet.Application.Friendships;
using Tracet.Application.Pins;

namespace Tracet.Application.Accounts;

public interface IAccountService
{
    Task<Result> DeleteAsync(string userId, CancellationToken cancellationToken = default);

    Task<Result<UsernameSignIn>> SignInWithUsernameAsync(string username, string password, CancellationToken cancellationToken = default);
}

public sealed class AccountService(IAppDbContext db, IFileStorage storage, IIdentityProvider identity) : IAccountService
{
    // One message for an unknown username and a wrong password, so the answer never reveals which usernames exist.
    private static readonly Error InvalidCredentials = Error.Unauthorized("Invalid username or password.");

    public async Task<Result<UsernameSignIn>> SignInWithUsernameAsync(
        string username, string password, CancellationToken cancellationToken = default)
    {
        var normalized = Usernames.Normalize(username);
        var account = await db.Users
            .Where(u => u.Username.ToLower() == normalized)
            .Select(u => new { u.Id, u.Email })
            .FirstOrDefaultAsync(cancellationToken);
        if (account is null || string.IsNullOrEmpty(account.Email))
            return InvalidCredentials;

        try
        {
            var userId = await identity.SignInWithPasswordAsync(account.Email, password, cancellationToken);
            return userId == account.Id
                ? new UsernameSignIn(await identity.CreateSignInTokenAsync(userId, cancellationToken))
                : InvalidCredentials;
        }
        catch (IdentityUnavailableException)
        {
            return Error.Unavailable("Signing in with a username is unavailable right now. Please try again or use your email.");
        }
    }

    public async Task<Result> DeleteAsync(string userId, CancellationToken cancellationToken = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
            return Error.NotFound("User not found.");

        var pins = await db.Pins.Where(p => p.UserId == userId).ToListAsync(cancellationToken);
        var sentMessages = await db.Messages.Where(m => m.SenderId == userId).ToListAsync(cancellationToken);
        var conversationIds = db.Conversations.Where(ConversationQueries.Involving(userId)).Select(c => c.Id);
        var receivedImages = await db.Messages
            .Where(m => conversationIds.Contains(m.ConversationId) && m.SenderId != userId && m.ImageUrl != null)
            .Select(m => new { m.SenderId, m.ImageUrl })
            .ToListAsync(cancellationToken);

        var files = pins
            .SelectMany(p => JsonList.Parse<string>(p.PhotoUrlsJson))
            .Concat(sentMessages.Select(m => m.ImageUrl).OfType<string>())
            .Append(user.PhotoUrl)
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .Select(url => (Owner: userId, Url: url!))
            .Concat(receivedImages.Select(m => (Owner: m.SenderId, Url: m.ImageUrl!)))
            .Distinct()
            .ToList();

        await PinTagCounts.ReleaseAsync(db, pins, cancellationToken);
        db.AIChatHistories.RemoveRange(db.AIChatHistories.Where(h => h.UserId == userId));
        db.Pins.RemoveRange(pins);
        db.Messages.RemoveRange(sentMessages);
        db.Conversations.RemoveRange(db.Conversations.Where(ConversationQueries.Involving(userId)));
        db.Friendships.RemoveRange(db.Friendships.Where(FriendshipQueries.Involving(userId)));
        db.BlockedUsers.RemoveRange(db.BlockedUsers.Where(b => b.UserId == userId || b.BlockedUserId == userId));
        db.Users.Remove(user);
        await db.SaveChangesAsync(cancellationToken);

        foreach (var (owner, url) in files)
            await storage.DeleteUserFileAsync(owner, url, cancellationToken);
        await identity.DeleteUserAsync(userId, cancellationToken);

        return Result.Success();
    }
}
