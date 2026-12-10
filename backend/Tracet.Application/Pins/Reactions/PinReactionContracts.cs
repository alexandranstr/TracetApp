using System.ComponentModel.DataAnnotations;

namespace Tracet.Application.Pins.Reactions;

public sealed record AddCommentRequest([Required(ErrorMessage = "Comment cannot be empty.")] string? Text);

public sealed record PinComment(
    int Id,
    string UserId,
    string UserName,
    string? UserPhotoUrl,
    string Text,
    DateTime CreatedAt,
    bool CanDelete);

public sealed record PinLiker(string UserId, string UserName, string? UserPhotoUrl);

public sealed record PinLikes(int LikeCount, bool LikedByMe);

public sealed record PinReactions(
    int LikeCount,
    bool LikedByMe,
    IReadOnlyList<PinLiker> Likers,
    IReadOnlyList<PinComment> Comments);
