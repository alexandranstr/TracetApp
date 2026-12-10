using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Pins;

public class PinReactionTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public PinReactionTests(TracetApiFactory api) => _api = api;

    private async Task<(string Owner, string Friend, int PinId)> FriendsPinAsync(bool isPrivate = false)
    {
        var owner = await _api.CreateUserAsync("owner");
        var friend = await _api.CreateUserAsync("friend");
        await _api.MakeFriendsAsync(owner, friend);
        var pin = await _api.ClientFor(owner).CreatePinAsync(PinTestData.NewPin(isPrivate: isPrivate));
        return (owner, friend, pin.GetProperty("id").GetInt32());
    }

    private Task<JsonElement> ReactionsAsync(string userId, int pinId) =>
        _api.ClientFor(userId).GetJsonAsync($"/api/pins/{pinId}/reactions");

    private static Task<HttpResponseMessage> CommentAsync(HttpClient client, int pinId, string text) =>
        client.PostAsJsonAsync($"/api/pins/{pinId}/comments", new { text });

    [Fact]
    public async Task Friends_can_like_and_unlike_a_pin_once()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var client = _api.ClientFor(friend);

        await client.PostAsync($"/api/pins/{pinId}/like", null);
        var twice = await client.PostAsync($"/api/pins/{pinId}/like", null);
        var afterLike = await ReactionsAsync(owner, pinId);
        var unlike = await client.DeleteAsync($"/api/pins/{pinId}/like");

        Assert.Equal(HttpStatusCode.OK, twice.StatusCode);
        Assert.Equal(1, afterLike.GetProperty("likeCount").GetInt32());
        Assert.False(afterLike.GetProperty("likedByMe").GetBoolean());
        var body = await unlike.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("likeCount").GetInt32());
        Assert.False(body.GetProperty("likedByMe").GetBoolean());
    }

    [Fact]
    public async Task The_liker_sees_their_own_like()
    {
        var (_, friend, pinId) = await FriendsPinAsync();

        await _api.ClientFor(friend).PostAsync($"/api/pins/{pinId}/like", null);

        Assert.True((await ReactionsAsync(friend, pinId)).GetProperty("likedByMe").GetBoolean());
    }

    [Fact]
    public async Task Everyone_who_can_see_the_pin_sees_who_liked_it_newest_first()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var other = await _api.CreateUserAsync("other");
        await _api.MakeFriendsAsync(owner, other);

        await _api.ClientFor(friend).PostAsync($"/api/pins/{pinId}/like", null);
        await _api.ClientFor(other).PostAsync($"/api/pins/{pinId}/like", null);
        var likers = (await ReactionsAsync(owner, pinId)).GetProperty("likers").EnumerateArray().ToList();

        Assert.Equal(new[] { other, friend }, likers.Select(l => l.GetProperty("userId").GetString()));
        Assert.All(likers, l => Assert.False(string.IsNullOrEmpty(l.GetProperty("userName").GetString())));
    }

    [Fact]
    public async Task Likes_from_blocked_people_are_left_out_of_the_likers()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var other = await _api.CreateUserAsync("other");
        await _api.MakeFriendsAsync(owner, other);
        await _api.ClientFor(other).PostAsync($"/api/pins/{pinId}/like", null);
        await _api.ClientFor(friend).PostAsJsonAsync("/api/friendships/block", new { targetUserId = other });

        var seenByFriend = await ReactionsAsync(friend, pinId);

        Assert.Equal(0, seenByFriend.GetProperty("likers").GetArrayLength());
    }

    [Fact]
    public async Task Comments_appear_oldest_first_with_their_authors()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();

        await CommentAsync(_api.ClientFor(friend), pinId, "Looks amazing!");
        await CommentAsync(_api.ClientFor(owner), pinId, "  It was  ");
        var comments = (await ReactionsAsync(owner, pinId)).GetProperty("comments").EnumerateArray().ToList();

        Assert.Equal(new[] { "Looks amazing!", "It was" }, comments.Select(c => c.GetProperty("text").GetString()));
        Assert.Equal(friend, comments[0].GetProperty("userId").GetString());
    }

    [Fact]
    public async Task Empty_or_too_long_comments_are_refused()
    {
        var (_, friend, pinId) = await FriendsPinAsync();
        var client = _api.ClientFor(friend);

        var empty = await CommentAsync(client, pinId, "   ");
        var tooLong = await CommentAsync(client, pinId, new string('a', 501));

        Assert.Equal(HttpStatusCode.BadRequest, empty.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
    }

    [Fact]
    public async Task People_who_cannot_see_the_pin_cannot_react_to_it()
    {
        var (_, friend, privatePinId) = await FriendsPinAsync(isPrivate: true);
        var (_, _, publicPinId) = await FriendsPinAsync();
        var stranger = _api.ClientFor(await _api.CreateUserAsync("stranger"));

        var responses = new[]
        {
            await _api.ClientFor(friend).PostAsync($"/api/pins/{privatePinId}/like", null),
            await CommentAsync(_api.ClientFor(friend), privatePinId, "hi"),
            await stranger.GetAsync($"/api/pins/{publicPinId}/reactions"),
            await stranger.PostAsync($"/api/pins/{publicPinId}/like", null),
            await CommentAsync(stranger, publicPinId, "hi"),
            await stranger.PostAsync("/api/pins/999999/like", null),
        };

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.NotFound, r.StatusCode));
    }

    [Fact]
    public async Task A_comment_can_be_deleted_by_its_author_or_the_pin_owner_only()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var other = await _api.CreateUserAsync("other");
        await _api.MakeFriendsAsync(owner, other);
        var first = await (await CommentAsync(_api.ClientFor(friend), pinId, "one")).Content.ReadFromJsonAsync<JsonElement>();
        var second = await (await CommentAsync(_api.ClientFor(friend), pinId, "two")).Content.ReadFromJsonAsync<JsonElement>();
        var firstId = first.GetProperty("id").GetInt32();
        var secondId = second.GetProperty("id").GetInt32();

        var byOther = await _api.ClientFor(other).DeleteAsync($"/api/pins/{pinId}/comments/{firstId}");
        var byAuthor = await _api.ClientFor(friend).DeleteAsync($"/api/pins/{pinId}/comments/{firstId}");
        var byOwner = await _api.ClientFor(owner).DeleteAsync($"/api/pins/{pinId}/comments/{secondId}");

        Assert.Equal(HttpStatusCode.Forbidden, byOther.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, byAuthor.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, byOwner.StatusCode);
        Assert.Equal(0, (await ReactionsAsync(owner, pinId)).GetProperty("comments").GetArrayLength());
    }

    [Fact]
    public async Task Each_viewer_is_told_which_comments_they_may_delete()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var other = await _api.CreateUserAsync("other");
        await _api.MakeFriendsAsync(owner, other);
        await CommentAsync(_api.ClientFor(friend), pinId, "mine");

        bool CanDelete(JsonElement reactions) => reactions.GetProperty("comments")[0].GetProperty("canDelete").GetBoolean();

        Assert.True(CanDelete(await ReactionsAsync(friend, pinId)));
        Assert.True(CanDelete(await ReactionsAsync(owner, pinId)));
        Assert.False(CanDelete(await ReactionsAsync(other, pinId)));
    }

    [Fact]
    public async Task Comments_from_blocked_people_are_hidden()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var other = await _api.CreateUserAsync("other");
        await _api.MakeFriendsAsync(owner, other);
        await CommentAsync(_api.ClientFor(other), pinId, "from other");
        await _api.ClientFor(friend).PostAsJsonAsync("/api/friendships/block", new { targetUserId = other });

        var seenByFriend = await ReactionsAsync(friend, pinId);
        var seenByOwner = await ReactionsAsync(owner, pinId);

        Assert.Equal(0, seenByFriend.GetProperty("comments").GetArrayLength());
        Assert.Equal(1, seenByOwner.GetProperty("comments").GetArrayLength());
    }

    [Fact]
    public async Task Deleting_the_pin_or_the_account_removes_its_likes_and_comments()
    {
        var (owner, friend, pinId) = await FriendsPinAsync();
        var (otherOwner, _, otherPinId) = await FriendsPinAsync();
        await _api.ClientFor(friend).PostAsync($"/api/pins/{pinId}/like", null);
        await CommentAsync(_api.ClientFor(friend), pinId, "nice");
        var leaving = await _api.CreateUserAsync("leaving");
        await _api.MakeFriendsAsync(leaving, otherOwner);
        await _api.ClientFor(leaving).PostAsync($"/api/pins/{otherPinId}/like", null);
        await CommentAsync(_api.ClientFor(leaving), otherPinId, "bye");

        await _api.ClientFor(owner).DeleteAsync($"/api/pins/{pinId}");
        await _api.ClientFor(leaving).DeleteAsync("/api/auth/account");

        await _api.WithDbAsync(async db =>
        {
            Assert.False(await db.PinLikes.AnyAsync(l => l.PinId == pinId || l.UserId == leaving));
            Assert.False(await db.PinComments.AnyAsync(c => c.PinId == pinId || c.UserId == leaving));
        });
    }
}
