using System.Net.Http.Json;
using System.Text.Json;
using FirebaseAdmin;
using FirebaseAdmin.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Tracet.Application.Abstractions;

namespace Tracet.Infrastructure.Firebase;

public sealed class FirebaseIdentityProvider(HttpClient http, IConfiguration configuration, ILogger<FirebaseIdentityProvider> logger)
    : IIdentityProvider
{
    public const string BaseAddress = "https://identitytoolkit.googleapis.com/";
    private const string ApiKeySetting = "FirebaseAuthApiKey";

    private static readonly string[] WrongCredentials =
    [
        "INVALID_LOGIN_CREDENTIALS", "EMAIL_NOT_FOUND", "INVALID_PASSWORD", "USER_DISABLED",
        "TOO_MANY_ATTEMPTS_TRY_LATER", "INVALID_EMAIL", "MISSING_PASSWORD"
    ];

    public async Task DeleteUserAsync(string userId, CancellationToken cancellationToken = default)
    {
        if (FirebaseApp.DefaultInstance is null) return;

        try
        {
            await FirebaseAuth.DefaultInstance.DeleteUserAsync(userId, cancellationToken);
        }
        catch (FirebaseAuthException ex) when (ex.AuthErrorCode == AuthErrorCode.UserNotFound)
        {
        }
    }

    public async Task<bool> UserExistsAsync(string userId, CancellationToken cancellationToken = default)
    {
        // Without the admin key there is nothing to ask, so a valid sign-in is trusted.
        if (FirebaseApp.DefaultInstance is null) return true;

        try
        {
            await FirebaseAuth.DefaultInstance.GetUserAsync(userId, cancellationToken);
            return true;
        }
        catch (FirebaseAuthException ex) when (ex.AuthErrorCode == AuthErrorCode.UserNotFound)
        {
            return false;
        }
        catch (FirebaseException ex)
        {
            logger.LogWarning(ex, "Could not check whether a Firebase user exists");
            return true;
        }
    }

    public async Task<string?> SignInWithPasswordAsync(string email, string password, CancellationToken cancellationToken = default)
    {
        var apiKey = configuration[ApiKeySetting];
        if (string.IsNullOrEmpty(apiKey))
            throw new IdentityUnavailableException("Firebase Auth API key is not configured.");

        using var request = new HttpRequestMessage(HttpMethod.Post, "v1/accounts:signInWithPassword")
        {
            Content = JsonContent.Create(new { email, password, returnSecureToken = false })
        };
        request.Headers.Add("x-goog-api-key", apiKey);

        try
        {
            using var response = await http.SendAsync(request, cancellationToken);
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
            var root = document.RootElement;
            if (response.IsSuccessStatusCode)
                return root.TryGetProperty("localId", out var localId) ? localId.GetString() : null;

            var message = root.TryGetProperty("error", out var error) && error.TryGetProperty("message", out var text)
                ? text.GetString() ?? string.Empty
                : string.Empty;
            if (WrongCredentials.Any(code => message.StartsWith(code, StringComparison.Ordinal)))
                return null;

            logger.LogWarning("Firebase password sign-in answered {Status}: {Message}", (int)response.StatusCode, message);
            throw new IdentityUnavailableException($"Firebase answered {(int)response.StatusCode}.");
        }
        catch (Exception ex) when (ex is not IdentityUnavailableException and not OperationCanceledException { CancellationToken.IsCancellationRequested: true })
        {
            throw new IdentityUnavailableException("Firebase could not be reached.", ex);
        }
    }

    public async Task<string> CreateSignInTokenAsync(string userId, CancellationToken cancellationToken = default)
    {
        if (FirebaseApp.DefaultInstance is null)
            throw new IdentityUnavailableException("Firebase Admin is not configured.");

        try
        {
            return await FirebaseAuth.DefaultInstance.CreateCustomTokenAsync(userId, cancellationToken);
        }
        catch (FirebaseException ex)
        {
            throw new IdentityUnavailableException("Could not create a sign-in token.", ex);
        }
    }
}
