namespace Tracet.Domain.Entities;

public class PinComment
{
    public int Id { get; set; }
    public int PinId { get; set; }
    public Pin? Pin { get; set; }
    public string UserId { get; set; } = string.Empty;
    public User? User { get; set; }
    public string Text { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
