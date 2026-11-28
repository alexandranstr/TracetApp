using System.Net;
using System.Text.Json;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Places;

public class PlacesTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public PlacesTests(TracetApiFactory api) => _api = api;

    [Theory]
    [InlineData("/api/places/search?q=brasov")]
    [InlineData("/api/places/details?placeId=place-1")]
    [InlineData("/api/places/address?latitude=45.6&longitude=25.5")]
    public async Task Place_lookups_need_a_signed_in_user(string url)
    {
        var response = await _api.AnonymousClient().GetAsync(url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Search_returns_the_suggestions_for_the_trimmed_text()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var suggestions = await client.GetJsonAsync("/api/places/search?q=%20brasov%20");

        Assert.Equal("place-1", suggestions[0].GetProperty("placeId").GetString());
        Assert.Equal("Brasov", suggestions[0].GetProperty("name").GetString());
        Assert.Equal("Romania", suggestions[0].GetProperty("secondaryText").GetString());
        Assert.Contains("brasov", _api.Places.Searches);
    }

    [Theory]
    [InlineData("")]
    [InlineData("b")]
    [InlineData("   ")]
    public async Task Search_needs_at_least_two_characters(string text)
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var response = await client.GetAsync($"/api/places/search?q={Uri.EscapeDataString(text)}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Search_text_is_limited_to_200_characters()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var response = await client.GetAsync($"/api/places/search?q={new string('a', 201)}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Details_describe_the_place()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var place = await client.GetJsonAsync("/api/places/details?placeId=place-1");

        Assert.Equal(45.64, place.GetProperty("latitude").GetDouble());
        Assert.Equal("Brasov", place.GetProperty("cityName").GetString());
        Assert.Equal("Romania", place.GetProperty("countryName").GetString());
        Assert.Equal(1, place.GetProperty("entityType").GetInt32());
    }

    [Fact]
    public async Task Unknown_places_are_not_found()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var response = await client.GetAsync("/api/places/details?placeId=missing");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("")]
    [InlineData("a b")]
    [InlineData("../secret")]
    [InlineData("id&key=other")]
    public async Task Place_ids_may_only_contain_letters_digits_dashes_and_underscores(string placeId)
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var response = await client.GetAsync($"/api/places/details?placeId={Uri.EscapeDataString(placeId)}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Address_lookup_returns_the_city_country_and_street()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var address = await client.GetJsonAsync("/api/places/address?latitude=45.64&longitude=25.58");

        Assert.Equal("Brasov", address.GetProperty("cityName").GetString());
        Assert.Equal("Strada Republicii, Brasov", address.GetProperty("address").GetString());
    }

    [Theory]
    [InlineData("91", "10")]
    [InlineData("-91", "10")]
    [InlineData("10", "181")]
    [InlineData("10", "-181")]
    public async Task Address_lookup_needs_real_coordinates(string latitude, string longitude)
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));

        var response = await client.GetAsync($"/api/places/address?latitude={latitude}&longitude={longitude}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task When_google_fails_the_user_gets_a_generic_503_without_the_details()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));
        _api.Places.Available = false;
        try
        {
            var response = await client.GetAsync("/api/places/search?q=brasov");
            var body = await response.Content.ReadAsStringAsync();

            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
            Assert.DoesNotContain("AIza", body);
            Assert.DoesNotContain("REQUEST_DENIED", body);
        }
        finally
        {
            _api.Places.Available = true;
        }
    }

    [Fact]
    public async Task Each_user_may_look_up_60_places_per_minute()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("alice"));
        var other = _api.ClientFor(await _api.CreateUserAsync("bob"));

        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 61; i++)
            statuses.Add((await client.GetAsync("/api/places/search?q=brasov")).StatusCode);

        Assert.All(statuses.Take(60), s => Assert.Equal(HttpStatusCode.OK, s));
        Assert.Equal(HttpStatusCode.TooManyRequests, statuses[60]);
        Assert.Equal(HttpStatusCode.OK, (await other.GetAsync("/api/places/search?q=brasov")).StatusCode);
    }
}
