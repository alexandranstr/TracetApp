namespace Tracet.Application.Common;

public enum ErrorType
{
    Validation,
    NotFound,
    Forbidden,
    Unavailable
}

public sealed record Error(ErrorType Type, string Message)
{
    public static Error Validation(string message) => new(ErrorType.Validation, message);
    public static Error NotFound(string message) => new(ErrorType.NotFound, message);
    public static Error Forbidden(string message) => new(ErrorType.Forbidden, message);
    public static Error Unavailable(string message) => new(ErrorType.Unavailable, message);
}
