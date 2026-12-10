namespace Tracet.Domain.Entities;

public class PinLike
{
    public int Id { get; set; }
    public int PinId { get; set; }
    public Pin? Pin { get; set; }
    public string UserId { get; set; } = string.Empty;
    public User? User { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
