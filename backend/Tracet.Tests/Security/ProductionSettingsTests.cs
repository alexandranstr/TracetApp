using Microsoft.Extensions.Configuration;
using Tracet.Api.Extensions;
using Xunit;

namespace Tracet.Tests.Security;

public class ProductionSettingsTests
{
    private static IConfiguration Config(params (string Key, string Value)[] values) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values.ToDictionary(v => v.Key, v => (string?)v.Value))
            .Build();

    [Fact]
    public void Every_missing_key_is_named()
    {
        var missing = ProductionSettingsCheck.Missing(Config(("GeminiApiKey", " ")), firebaseAdminReady: false);

        Assert.Equal(
            ["FirebaseAuthApiKey", "GeminiApiKey", "GoogleMapsApiKey", "FIREBASE_SERVICE_ACCOUNT_KEY_PATH"],
            missing);
    }

    [Fact]
    public void Nothing_is_missing_when_all_keys_are_set()
    {
        var config = Config(("FirebaseAuthApiKey", "a"), ("GeminiApiKey", "b"), ("GoogleMapsApiKey", "c"));

        Assert.Empty(ProductionSettingsCheck.Missing(config, firebaseAdminReady: true));
    }
}
