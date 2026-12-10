using FirebaseAdmin;

namespace Tracet.Api.Extensions;

// Stops a production server at startup instead of failing on the first request that needs a missing key.
public sealed class ProductionSettingsCheck(IConfiguration configuration, IHostEnvironment environment) : IHostedService
{
    private static readonly string[] RequiredKeys = ["FirebaseAuthApiKey", "GeminiApiKey", "GoogleMapsApiKey"];

    public static IReadOnlyList<string> Missing(IConfiguration configuration, bool firebaseAdminReady)
    {
        var missing = RequiredKeys.Where(key => string.IsNullOrWhiteSpace(configuration[key])).ToList();
        if (!firebaseAdminReady)
            missing.Add("FIREBASE_SERVICE_ACCOUNT_KEY_PATH");
        return missing;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        if (environment.IsProduction() && Missing(configuration, FirebaseApp.DefaultInstance is not null) is { Count: > 0 } missing)
            throw new InvalidOperationException($"Missing production settings: {string.Join(", ", missing)}");
        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
