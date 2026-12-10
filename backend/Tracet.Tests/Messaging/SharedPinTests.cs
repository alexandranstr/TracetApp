using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.SignalR.Client;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Messaging;

public class SharedPinTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public SharedPinTests(TracetApiFactory api) => _api = api;

    private static Task<HttpResponseMessage> SharePinAsync(HttpClient client, int conversationId, int pinId, string? text = null) =>
        client.PostAsJsonAsync("/api/messages/send-pin", new { conversationId, pinId, text });

    private async Task<JsonElement> LastMessageAsync(string userId, int conversationId)
    {
        var history = await _api.ClientFor(userId).GetJsonAsync($"/api/messages/history/{conversationId}");
        return history.GetProperty("messages").EnumerateArray().Last();
    }

    private static int IdOf(JsonElement pin) => pin.GetProperty("id").GetInt32();

    [Fact]
    public async Task A_friend_receives_a_shared_pin_with_its_details()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var pin = await _api.ClientFor(alice).CreatePinAsync(PinTestData.NewPin(title: "Sunset at Tampa"));

        var response = await SharePinAsync(_api.ClientFor(alice), conversationId, IdOf(pin), "Go here!");
        var received = await LastMessageAsync(bob, conversationId);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Go here!", received.GetProperty("text").GetString());
        Assert.Equal("Sunset at Tampa", received.GetProperty("pin").GetProperty("title").GetString());
    }

    [Fact]
    public async Task A_shared_pin_without_text_shows_a_short_preview()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var pin = await _api.ClientFor(alice).CreatePinAsync(PinTestData.NewPin());

        await SharePinAsync(_api.ClientFor(alice), conversationId, IdOf(pin));
        var conversations = await _api.ClientFor(bob).GetJsonAsync("/api/messages/conversations");

        var summary = conversations.GetProperty("conversations").EnumerateArray()
            .Single(c => c.GetProperty("conversationId").GetInt32() == conversationId);
        Assert.Equal("Shared a pin", summary.GetProperty("lastMessage").GetString());
    }

    [Fact]
    public async Task A_private_pin_cannot_be_shared()
    {
        var (alice, _, conversationId) = await _api.FriendsWithConversationAsync();
        var pin = await _api.ClientFor(alice).CreatePinAsync(PinTestData.NewPin(isPrivate: true));

        var response = await SharePinAsync(_api.ClientFor(alice), conversationId, IdOf(pin));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task A_pin_the_receiver_cannot_see_cannot_be_shared()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var carol = await _api.CreateUserAsync("carol");
        await _api.MakeFriendsAsync(alice, carol);
        var carolsPin = await _api.ClientFor(carol).CreatePinAsync(PinTestData.NewPin());

        var response = await SharePinAsync(_api.ClientFor(alice), conversationId, IdOf(carolsPin));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task A_pin_the_sender_cannot_see_cannot_be_shared()
    {
        var (alice, _, conversationId) = await _api.FriendsWithConversationAsync();
        var stranger = await _api.CreateUserAsync("stranger");
        var strangersPin = await _api.ClientFor(stranger).CreatePinAsync(PinTestData.NewPin());

        var response = await SharePinAsync(_api.ClientFor(alice), conversationId, IdOf(strangersPin));
        var missing = await SharePinAsync(_api.ClientFor(alice), conversationId, 999_999);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
    }

    [Fact]
    public async Task A_shared_pin_made_private_or_deleted_later_is_no_longer_shown()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var client = _api.ClientFor(alice);
        var hidden = await client.CreatePinAsync(PinTestData.NewPin());
        var deleted = await client.CreatePinAsync(PinTestData.NewPin());
        await SharePinAsync(client, conversationId, IdOf(hidden));
        await SharePinAsync(client, conversationId, IdOf(deleted));

        await client.PatchAsync($"/api/pins/{IdOf(hidden)}/visibility", null);
        await client.DeleteAsync($"/api/pins/{IdOf(deleted)}");
        var history = await _api.ClientFor(bob).GetJsonAsync($"/api/messages/history/{conversationId}");

        var messages = history.GetProperty("messages").EnumerateArray().ToList();
        Assert.Equal(2, messages.Count);
        Assert.All(messages, m => Assert.Equal(JsonValueKind.Null, m.GetProperty("pin").ValueKind));
        Assert.All(messages, m => Assert.True(m.GetProperty("pinUnavailable").GetBoolean()));
    }

    [Fact]
    public async Task The_receiver_gets_the_shared_pin_in_real_time()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var pin = await _api.ClientFor(alice).CreatePinAsync(PinTestData.NewPin(title: "Live pin"));
        await using var hub = _api.HubFor(bob);
        var received = new TaskCompletionSource<string>();
        hub.On<JsonElement>("ReceiveMessage", m => received.TrySetResult(m.GetProperty("pin").GetProperty("title").GetString()!));
        await hub.StartAsync();

        await SharePinAsync(_api.ClientFor(alice), conversationId, IdOf(pin));

        Assert.Equal("Live pin", await received.Task.WaitAsync(TimeSpan.FromSeconds(10)));
    }

    [Fact]
    public async Task A_friend_can_send_a_pin_back_to_its_owner()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var pin = await _api.ClientFor(alice).CreatePinAsync(PinTestData.NewPin(title: "Alice's lake"));

        var response = await SharePinAsync(_api.ClientFor(bob), conversationId, IdOf(pin), "Remember this?");
        var last = await LastMessageAsync(alice, conversationId);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Alice's lake", last.GetProperty("pin").GetProperty("title").GetString());
    }
}
