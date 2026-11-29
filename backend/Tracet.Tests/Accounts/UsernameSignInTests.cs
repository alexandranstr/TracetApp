using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Accounts;

public class UsernameSignInTests : IClassFixture<TracetApiFactory>
{
    private const string Url = "/api/auth/username-sign-in";
    private static int _addressSeed;
    private readonly TracetApiFactory _api;

    public UsernameSignInTests(TracetApiFactory api) => _api = api;

    private HttpClient FreshVisitor() => _api.AnonymousClientFrom($"10.20.{Interlocked.Increment(ref _addressSeed)}.1");

    private async Task<(string UserId, string Username)> WalkerAsync(string password = "Secret123")
    {
        var id = await _api.CreateUserAsync("walker");
        _api.Identity.Accounts[$"{id}@test.local"] = (password, id);
        return (id, id.ToLowerInvariant());
    }

    [Fact]
    public async Task Right_username_and_password_give_a_sign_in_token_and_never_the_email()
    {
        var (id, username) = await WalkerAsync();

        var response = await FreshVisitor().PostAsJsonAsync(Url, new { username, password = "Secret123" });
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal($"custom-token-for-{id}", JsonDocument.Parse(body).RootElement.GetProperty("customToken").GetString());
        Assert.DoesNotContain("@test.local", body);
    }

    [Fact]
    public async Task The_username_may_start_with_an_at_sign_and_use_any_case()
    {
        var (_, username) = await WalkerAsync();

        var response = await FreshVisitor().PostAsJsonAsync(Url, new { username = "@" + username.ToUpperInvariant(), password = "Secret123" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task A_wrong_password_and_an_unknown_username_get_the_same_answer()
    {
        var (_, username) = await WalkerAsync();
        var visitor = FreshVisitor();

        var wrongPassword = await visitor.PostAsJsonAsync(Url, new { username, password = "nope" });
        var unknownUser = await visitor.PostAsJsonAsync(Url, new { username = "nobody-at-all", password = "Secret123" });

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownUser.StatusCode);
        Assert.Equal(await wrongPassword.Content.ReadAsStringAsync(), await unknownUser.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData(null, "Secret123")]
    [InlineData("walker", null)]
    [InlineData("", "")]
    public async Task Username_and_password_are_required(string? username, string? password)
    {
        var response = await FreshVisitor().PostAsJsonAsync(Url, new { username, password });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Overlong_input_is_rejected_before_reaching_firebase()
    {
        var response = await FreshVisitor().PostAsJsonAsync(Url, new { username = new string('a', 65), password = new string('b', 129) });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task When_firebase_is_down_the_visitor_gets_a_generic_503()
    {
        var (_, username) = await WalkerAsync();
        _api.Identity.Available = false;
        try
        {
            var response = await FreshVisitor().PostAsJsonAsync(Url, new { username, password = "Secret123" });
            var body = await response.Content.ReadAsStringAsync();

            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
            Assert.DoesNotContain("AIza", body);
        }
        finally
        {
            _api.Identity.Available = true;
        }
    }

    [Fact]
    public async Task Each_address_may_try_ten_times_per_minute()
    {
        var (_, username) = await WalkerAsync();
        var visitor = FreshVisitor();

        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 11; i++)
            statuses.Add((await visitor.PostAsJsonAsync(Url, new { username, password = "wrong" })).StatusCode);

        Assert.All(statuses.Take(10), s => Assert.Equal(HttpStatusCode.Unauthorized, s));
        Assert.Equal(HttpStatusCode.TooManyRequests, statuses[10]);
        Assert.Equal(HttpStatusCode.OK, (await FreshVisitor().PostAsJsonAsync(Url, new { username, password = "Secret123" })).StatusCode);
    }

    [Fact]
    public async Task The_old_email_lookup_no_longer_exists()
    {
        var target = await _api.CreateUserAsync("findme");
        var client = _api.ClientFor(await _api.CreateUserAsync("seeker"));

        var response = await client.GetAsync($"/api/auth/resolve-email?username={target}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
