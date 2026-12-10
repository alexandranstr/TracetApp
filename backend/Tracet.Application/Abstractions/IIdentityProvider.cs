namespace Tracet.Application.Abstractions;

public interface IIdentityProvider
{
    Task DeleteUserAsync(string userId, CancellationToken cancellationToken = default);

    Task<bool> UserExistsAsync(string userId, CancellationToken cancellationToken = default);

    // Returns the user id when the password is right, null when it is not.
    Task<string?> SignInWithPasswordAsync(string email, string password, CancellationToken cancellationToken = default);

    Task<string> CreateSignInTokenAsync(string userId, CancellationToken cancellationToken = default);
}

public sealed class IdentityUnavailableException(string message, Exception? innerException = null)
    : Exception(message, innerException);
