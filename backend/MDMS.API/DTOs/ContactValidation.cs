namespace MDMS.API.DTOs;

internal static class ContactValidation
{
    public const string EmailPattern = @"[A-Za-z0-9_!#$%&'*+=?~\x2d\x2f\x5e\x60\x7b\x7c\x7d]+(?:\.[A-Za-z0-9_!#$%&'*+=?~\x2d\x2f\x5e\x60\x7b\x7c\x7d]+)*@[A-Za-z0-9](?:(?:[A-Za-z0-9]|-){0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:(?:[A-Za-z0-9]|-){0,61}[A-Za-z0-9])?)+";
    public const string PhonePattern = @"(?:[0-9](?:(?: |-)?[0-9]){9}|\+[1-9](?:(?: |-)?[0-9]){6,14})";
    public const string EmailHint = "Enter a full email address, such as name@example.com.";
    public const string PhoneHint = "Enter a 10-digit phone number, or include + and the country code.";
}
