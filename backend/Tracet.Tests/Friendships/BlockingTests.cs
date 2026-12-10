using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Friendships;

public class BlockingTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public BlockingTests(TracetApiFactory api) => _api = api;

    private Task<HttpResponseMessage> BlockAsync(string userId, string targetUserId) =>
        _api.ClientFor(userId).PostAsJsonAsync("/api/friendships/block", new { targetUserId });

    private async Task<string[]> FriendIdsAsync(string userId)
    {
        var overview = await _api.ClientFor(userId).GetFromJsonAsync<JsonElement>("/api/friendships/social-overview");
        return overview.GetProperty("friends").EnumerateArray().Select(f => f.GetProperty("id").GetString()!).ToArray();
    }

    private async Task<string[]> SearchAsync(string userId, string query)
    {
        var results = await _api.ClientFor(userId).GetFromJsonAsync<JsonElement>($"/api/friendships/search?q={query}");
        return results.EnumerateArray().Select(r => r.GetProperty("id").GetString()!).ToArray();
    }

    [Fact]
    public async Task Blocking_hides_the_friendship_on_both_sides_until_unblocked()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        await _api.MakeFriendsAsync(alice, bob);

        await BlockAsync(alice, bob);
        var aliceWhileBlocked = await FriendIdsAsync(alice);
        var bobWhileBlocked = await FriendIdsAsync(bob);
        await _api.ClientFor(alice).PostAsJsonAsync("/api/friendships/unblock", new { targetUserId = bob });

        Assert.DoesNotContain(bob, aliceWhileBlocked);
        Assert.DoesNotContain(alice, bobWhileBlocked);
        Assert.Contains(bob, await FriendIdsAsync(alice));
    }

    [Fact]
    public async Task Blocked_users_do_not_find_each_other_in_search()
    {
        var alice = await _api.CreateUserAsync("blocksearcher");
        var bob = await _api.CreateUserAsync("blocksearched");
        await BlockAsync(alice, bob);

        Assert.DoesNotContain(bob, await SearchAsync(alice, "blocksearch"));
        Assert.DoesNotContain(alice, await SearchAsync(bob, "blocksearch"));
    }

    [Fact]
    public async Task Friend_requests_are_refused_in_both_directions()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        await BlockAsync(alice, bob);

        var fromBob = await _api.ClientFor(bob).PostAsJsonAsync("/api/friendships/request", new { receiverId = alice });
        var fromAlice = await _api.ClientFor(alice).PostAsJsonAsync("/api/friendships/request", new { receiverId = bob });

        Assert.Equal(HttpStatusCode.BadRequest, fromBob.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, fromAlice.StatusCode);
    }

    [Fact]
    public async Task A_pending_request_from_a_blocked_user_is_hidden_and_cannot_be_accepted()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        await _api.ClientFor(bob).PostAsJsonAsync("/api/friendships/request", new { receiverId = alice });
        await BlockAsync(alice, bob);

        var requests = await _api.ClientFor(alice).GetFromJsonAsync<JsonElement>("/api/friendships/requests");
        var overview = await _api.ClientFor(alice).GetFromJsonAsync<JsonElement>("/api/friendships/social-overview");
        var accept = await _api.ClientFor(alice).PostAsJsonAsync("/api/friendships/respond", new { senderId = bob, action = "accept" });

        Assert.Equal(0, requests.GetProperty("count").GetInt32());
        Assert.Equal(0, overview.GetProperty("incomingRequests").GetArrayLength());
        Assert.Equal(HttpStatusCode.BadRequest, accept.StatusCode);
    }

    [Fact]
    public async Task The_blocker_cannot_message_or_start_a_chat_with_the_blocked_user()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        await BlockAsync(alice, bob);

        var send = await _api.ClientFor(alice).PostAsJsonAsync("/api/messages/send", new { conversationId, text = "hi" });
        var start = await _api.ClientFor(alice).PostAsJsonAsync("/api/messages/get-or-create", new { partnerId = bob });
        var startBack = await _api.ClientFor(bob).PostAsJsonAsync("/api/messages/get-or-create", new { partnerId = alice });

        Assert.Equal(HttpStatusCode.BadRequest, send.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, start.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, startBack.StatusCode);
    }
}
