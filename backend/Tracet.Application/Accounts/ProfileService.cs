using Microsoft.EntityFrameworkCore;
using Tracet.Application.Abstractions;
using Tracet.Application.Common;
using Tracet.Domain.Entities;

namespace Tracet.Application.Accounts;

public interface IProfileService
{
    Task<Result<UserProfile>> SyncAsync(string userId, string? email, string? name, CancellationToken cancellationToken = default);

    Task<Result<UserProfile>> GetAsync(string userId, CancellationToken cancellationToken = default);

    Task<Result<UserProfile>> UpdateAsync(string userId, UpdateProfileRequest request, CancellationToken cancellationToken = default);

}

public sealed class ProfileService(IAppDbContext db, StorageSettings storage, IIdentityProvider identity, IFileStorage files) : IProfileService
{
    private const string ProfilePhotoFolder = "profiles";

    public async Task<Result<UserProfile>> SyncAsync(string userId, string? email, string? name, CancellationToken cancellationToken = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
        {
            // A sign-in token stays valid for up to an hour after the account is deleted.
            if (!await identity.UserExistsAsync(userId, cancellationToken))
                return Error.Unauthorized("This account no longer exists.");
            user = db.Users.Add(new User { Id = userId, CreatedAt = DateTime.UtcNow }).Entity;
        }

        user.Email = email ?? string.Empty;
        if (string.IsNullOrEmpty(user.DisplayName) && !string.IsNullOrEmpty(name))
            user.DisplayName = name;

        await db.SaveChangesAsync(cancellationToken);
        return UserProfile.From(user);
    }

    public async Task<Result<UserProfile>> GetAsync(string userId, CancellationToken cancellationToken = default)
    {
        var user = await FindAsync(userId, cancellationToken);
        return user is null ? Error.NotFound("User not found.") : UserProfile.From(user);
    }

    public async Task<Result<UserProfile>> UpdateAsync(string userId, UpdateProfileRequest request, CancellationToken cancellationToken = default)
    {
        var user = await FindAsync(userId, cancellationToken);
        if (user is null)
            return Error.NotFound("User not found.");

        if (!string.IsNullOrWhiteSpace(request.Username))
        {
            var username = Usernames.Normalize(request.Username);
            if (Usernames.Validate(username) is { } error)
                return error;
            if (await db.Users.AnyAsync(u => u.Username == username && u.Id != userId, cancellationToken))
                return Error.Validation("Username is already taken.");
            user.Username = username;
        }

        if (!string.IsNullOrWhiteSpace(request.PhotoUrl)
            && !StorageUrl.IsUserFile(request.PhotoUrl, storage, ProfilePhotoFolder, userId))
            return Error.Validation("Profile photo must be uploaded to your own Tracet storage first.");

        if (!string.IsNullOrWhiteSpace(request.DisplayName))
            user.DisplayName = request.DisplayName.Trim();
        var oldPhoto = user.PhotoUrl;
        if (request.PhotoUrl is not null)
            user.PhotoUrl = NullIfBlank(request.PhotoUrl);
        if (request.PhoneNumber is not null)
            user.PhoneNumber = NullIfBlank(request.PhoneNumber);
        if (request.HomeCountry is not null)
            user.HomeCountry = request.HomeCountry;

        var chosen = user.Username;
        if (!await db.SaveUnlessDuplicateAsync(db.Users.Entry(user),
                () => db.Users.AnyAsync(u => u.Username == chosen && u.Id != userId, cancellationToken),
                cancellationToken))
            return Error.Validation("Username is already taken.");

        if (!string.IsNullOrWhiteSpace(oldPhoto) && oldPhoto != user.PhotoUrl)
            await files.DeleteUserFileAsync(userId, oldPhoto, cancellationToken);
        return UserProfile.From(user);
    }

    private Task<User?> FindAsync(string userId, CancellationToken cancellationToken) =>
        db.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

    private static string? NullIfBlank(string value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
