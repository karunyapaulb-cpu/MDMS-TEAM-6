using System.ComponentModel.DataAnnotations;

namespace MDMS.API.DTOs;

public record CustomerRequest(
    [Required, MaxLength(100)]
    string Name,

    [Required, EmailAddress, MaxLength(254)]
    [RegularExpression(ContactValidation.EmailPattern, ErrorMessage = ContactValidation.EmailHint)]
    string Email,

    [Required, MaxLength(20)]
    [RegularExpression(ContactValidation.PhonePattern, ErrorMessage = ContactValidation.PhoneHint)]
    string Phone
);
