using System.Net;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Tracet.Application.Abstractions;
using Tracet.Infrastructure.Firebase;
using Xunit;

namespace Tracet.Tests.Accounts;

public class FirebasePasswordCheckTests
{
    private const string ApiKey = "AIzaSyFirebaseTestKey";

    private sealed class StubFirebase(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }
        public string? RequestBody { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Request = request;
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
        }
    }

    private static FirebaseIdentityProvider ProviderFor(StubFirebase firebase, string? key = ApiKey) =>
        new(
            new HttpClient(firebase) { BaseAddress = new Uri(FirebaseIdentityProvider.BaseAddress) },
            new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["FirebaseAuthApiKey"] = key }).Build(),
            NullLogger<FirebaseIdentityProvider>.Instance);

    [Fact]
    public async Task A_right_password_returns_the_user_id_and_the_key_travels_in_a_header()
    {
        var firebase = new StubFirebase(HttpStatusCode.OK, """{"localId":"uid-123","email":"ana@example.com"}""");

        var userId = await ProviderFor(firebase).SignInWithPasswordAsync("ana@example.com", "Secret123");

        Assert.Equal("uid-123", userId);
        Assert.Equal("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword", firebase.Request!.RequestUri!.ToString());
        Assert.DoesNotContain(ApiKey, firebase.Request.RequestUri.ToString());
        Assert.Equal(ApiKey, firebase.Request.Headers.GetValues("x-goog-api-key").Single());
        Assert.Contains("ana@example.com", firebase.RequestBody);
    }

    [Theory]
    [InlineData("INVALID_LOGIN_CREDENTIALS")]
    [InlineData("EMAIL_NOT_FOUND")]
    [InlineData("INVALID_PASSWORD")]
    [InlineData("USER_DISABLED")]
    [InlineData("TOO_MANY_ATTEMPTS_TRY_LATER : Access to this account has been temporarily disabled")]
    public async Task Wrong_credentials_return_null(string firebaseMessage)
    {
        var firebase = new StubFirebase(HttpStatusCode.BadRequest, """{"error":{"code":400,"message":"MESSAGE"}}""".Replace("MESSAGE", firebaseMessage));

        Assert.Null(await ProviderFor(firebase).SignInWithPasswordAsync("ana@example.com", "wrong"));
    }

    [Theory]
    [InlineData(HttpStatusCode.BadRequest, """{"error":{"code":400,"message":"API key not valid. Please pass a valid API key."}}""")]
    [InlineData(HttpStatusCode.Forbidden, """{"error":{"code":403,"message":"Requests to this API identitytoolkit method are blocked."}}""")]
    [InlineData(HttpStatusCode.InternalServerError, "not json")]
    public async Task Key_or_server_problems_mean_firebase_is_unavailable(HttpStatusCode status, string body)
    {
        await Assert.ThrowsAsync<IdentityUnavailableException>(() =>
            ProviderFor(new StubFirebase(status, body)).SignInWithPasswordAsync("ana@example.com", "Secret123"));
    }

    [Fact]
    public async Task Without_a_key_nothing_is_sent()
    {
        var firebase = new StubFirebase(HttpStatusCode.OK, "{}");

        await Assert.ThrowsAsync<IdentityUnavailableException>(() =>
            ProviderFor(firebase, key: null).SignInWithPasswordAsync("ana@example.com", "Secret123"));

        Assert.Null(firebase.Request);
    }
}
