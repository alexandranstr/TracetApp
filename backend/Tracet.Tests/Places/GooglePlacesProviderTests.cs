using System.Globalization;
using System.Net;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Tracet.Application.Abstractions;
using Tracet.Infrastructure;
using Tracet.Infrastructure.Google;
using Xunit;

namespace Tracet.Tests.Places;

public class GooglePlacesProviderTests
{
    private const string ApiKey = "AIzaSyTestKeyThatMustNeverBeLogged";

    private sealed class StubGoogle(string body, HttpStatusCode status = HttpStatusCode.OK) : HttpMessageHandler
    {
        public List<Uri> Requests { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request.RequestUri!);
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") });
        }
    }

    private static IConfiguration Config(string? key = ApiKey) =>
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["GoogleMapsApiKey"] = key }).Build();

    private static GooglePlacesProvider ProviderFor(StubGoogle google, string? key = ApiKey) =>
        new(new HttpClient(google) { BaseAddress = new Uri(GooglePlacesProvider.BaseAddress) }, Config(key), NullLogger<GooglePlacesProvider>.Instance);

    [Fact]
    public async Task Search_turns_predictions_into_suggestions_and_sends_the_key_and_text()
    {
        var google = new StubGoogle("""
            {"status":"OK","predictions":[
              {"place_id":"ChIJ1","description":"Brasov, Romania","structured_formatting":{"main_text":"Brasov","secondary_text":"Romania"}},
              {"place_id":"ChIJ2","description":"Brasov County, Romania"}]}
            """);

        var suggestions = await ProviderFor(google).SearchAsync("bra sov");

        Assert.Equal(new[] { "ChIJ1", "ChIJ2" }, suggestions.Select(s => s.PlaceId));
        Assert.Equal("Brasov", suggestions[0].Name);
        Assert.Equal("Romania", suggestions[0].SecondaryText);
        Assert.Equal("Brasov County, Romania", suggestions[1].Name);
        Assert.Equal("", suggestions[1].SecondaryText);
        var query = google.Requests.Single().Query;
        Assert.Contains("input=bra%20sov", query);
        Assert.Contains($"key={ApiKey}", query);
    }

    [Fact]
    public async Task Search_without_matches_is_an_empty_list()
    {
        var suggestions = await ProviderFor(new StubGoogle("""{"status":"ZERO_RESULTS","predictions":[]}""")).SearchAsync("zzzz");

        Assert.Empty(suggestions);
    }

    [Fact]
    public async Task Details_read_position_address_city_country_and_kind_of_place()
    {
        var google = new StubGoogle("""
            {"status":"OK","result":{
              "formatted_address":"Brasov, Romania","types":["locality","political"],
              "geometry":{"location":{"lat":45.6427,"lng":25.5887}},
              "address_components":[
                {"long_name":"Brasov","types":["locality","political"]},
                {"long_name":"Brasov County","types":["administrative_area_level_2","political"]},
                {"long_name":"Romania","types":["country","political"]}]}}
            """);

        var details = await ProviderFor(google).GetDetailsAsync("ChIJ1");

        Assert.NotNull(details);
        Assert.Equal(45.6427, details.Latitude);
        Assert.Equal(25.5887, details.Longitude);
        Assert.Equal("Brasov, Romania", details.Address);
        Assert.Equal("Brasov", details.CityName);
        Assert.Equal("Romania", details.CountryName);
        Assert.Equal(1, details.EntityType);
        Assert.Contains("place_id=ChIJ1", google.Requests.Single().Query);
    }

    [Theory]
    [InlineData("route", 2)]
    [InlineData("street_address", 2)]
    [InlineData("neighborhood", 3)]
    [InlineData("sublocality", 3)]
    [InlineData("administrative_area_level_1", 1)]
    [InlineData("restaurant", 0)]
    public async Task Details_classify_the_place_by_its_google_type(string googleType, int expected)
    {
        var google = new StubGoogle(
            """{"status":"OK","result":{"types":["TYPE"],"geometry":{"location":{"lat":1,"lng":2}}}}""".Replace("TYPE", googleType));

        var details = await ProviderFor(google).GetDetailsAsync("ChIJ1");

        Assert.Equal(expected, details!.EntityType);
    }

    [Fact]
    public async Task A_place_without_a_city_uses_its_sublocality()
    {
        var google = new StubGoogle("""
            {"status":"OK","result":{"geometry":{"location":{"lat":1,"lng":2}},
              "address_components":[{"long_name":"Old Town","types":["sublocality","political"]}]}}
            """);

        var details = await ProviderFor(google).GetDetailsAsync("ChIJ1");

        Assert.Equal("Old Town", details!.CityName);
        Assert.Equal("", details.CountryName);
    }

    [Theory]
    [InlineData("""{"status":"NOT_FOUND"}""")]
    [InlineData("""{"status":"INVALID_REQUEST"}""")]
    [InlineData("""{"status":"OK","result":{"formatted_address":"No position"}}""")]
    public async Task Details_for_an_unknown_place_are_null(string body)
    {
        Assert.Null(await ProviderFor(new StubGoogle(body)).GetDetailsAsync("ChIJ1"));
    }

    [Fact]
    public async Task Address_lookup_reads_city_country_and_street()
    {
        var google = new StubGoogle("""
            {"status":"OK","results":[{"formatted_address":"Strada Republicii 1, Brasov, Romania",
              "address_components":[
                {"long_name":"Brasov","types":["locality","political"]},
                {"long_name":"Romania","types":["country","political"]}]}]}
            """);

        var address = await ProviderFor(google).LookUpAddressAsync(45.64, 25.58);

        Assert.Equal("Brasov", address.CityName);
        Assert.Equal("Romania", address.CountryName);
        Assert.Equal("Strada Republicii 1, Brasov, Romania", address.Address);
        Assert.Contains("latlng=45.64%2C25.58", google.Requests.Single().Query);
    }

    [Fact]
    public async Task Address_lookup_in_the_middle_of_nowhere_falls_back_to_the_coordinates_in_any_culture()
    {
        var previous = CultureInfo.CurrentCulture;
        CultureInfo.CurrentCulture = new CultureInfo("ro-RO");
        try
        {
            var address = await ProviderFor(new StubGoogle("""{"status":"ZERO_RESULTS","results":[]}""")).LookUpAddressAsync(45.12347, 25.6789);

            Assert.Equal("45.1235, 25.6789", address.Address);
            Assert.Equal("", address.CityName);
        }
        finally
        {
            CultureInfo.CurrentCulture = previous;
        }
    }

    [Theory]
    [InlineData("""{"status":"REQUEST_DENIED","error_message":"This API project is not authorized"}""", HttpStatusCode.OK)]
    [InlineData("""{"status":"OVER_QUERY_LIMIT"}""", HttpStatusCode.OK)]
    [InlineData("""{"status":"OK","predictions":[]}""", HttpStatusCode.InternalServerError)]
    [InlineData("not json at all", HttpStatusCode.OK)]
    public async Task Google_failures_become_one_unavailable_exception(string body, HttpStatusCode status)
    {
        await Assert.ThrowsAsync<PlacesUnavailableException>(() => ProviderFor(new StubGoogle(body, status)).SearchAsync("brasov"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public async Task Without_an_api_key_nothing_is_sent_to_google(string? key)
    {
        var google = new StubGoogle("""{"status":"OK","predictions":[]}""");

        await Assert.ThrowsAsync<PlacesUnavailableException>(() => ProviderFor(google, key).SearchAsync("brasov"));

        Assert.Empty(google.Requests);
    }

    private sealed class CapturingLoggerProvider : ILoggerProvider
    {
        public List<string> Lines { get; } = [];

        public ILogger CreateLogger(string categoryName) => new Capture(Lines);

        public void Dispose() { }

        private sealed class Capture(List<string> lines) : ILogger
        {
            public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

            public bool IsEnabled(LogLevel logLevel) => true;

            public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
            {
                lock (lines) lines.Add(formatter(state, exception) + exception);
            }
        }
    }

    [Fact]
    public async Task The_api_key_never_appears_in_the_logs()
    {
        var logs = new CapturingLoggerProvider();
        var services = new ServiceCollection();
        services.AddLogging(builder => builder.SetMinimumLevel(LogLevel.Trace).AddProvider(logs));
        services.AddSingleton(Config());
        services.AddGooglePlaces();
        services.AddHttpClient<GooglePlacesProvider>()
            .ConfigurePrimaryHttpMessageHandler(() => new StubGoogle("""{"status":"OK","predictions":[]}"""));
        await using var provider = services.BuildServiceProvider();

        await provider.GetRequiredService<IPlacesProvider>().SearchAsync("brasov");

        Assert.Contains(logs.Lines, line => line.Contains("maps.googleapis.com"));
        Assert.DoesNotContain(logs.Lines, line => line.Contains(ApiKey));
    }
}
