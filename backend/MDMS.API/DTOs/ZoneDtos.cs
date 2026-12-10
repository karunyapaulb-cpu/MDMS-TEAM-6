using System.ComponentModel.DataAnnotations;

namespace MDMS.API.DTOs;

public record CreateZoneRequest(
    [Required, MaxLength(100)]
    string Name,

    [Required, MaxLength(200)]
    string Location,

    [Required, RegularExpression(@"^\d{6}$")]
    string Pincode,

    [MaxLength(500)]
    string Description,

    [Range(-90.0, 90.0)]
    double Latitude,

    [Range(-180.0, 180.0)]
    double Longitude,

    [Required, MaxLength(100)]
    string AdminName,

    [Required, EmailAddress, MaxLength(254)]
    [RegularExpression(ContactValidation.EmailPattern, ErrorMessage = ContactValidation.EmailHint)]
    string AdminEmail,

    [Required, MaxLength(20)]
    [RegularExpression(ContactValidation.PhonePattern, ErrorMessage = ContactValidation.PhoneHint)]
    string AdminPhone
);

public record UpdateZoneRequest(
    [Required, MaxLength(100)]
    string Name,

    [Required, MaxLength(200)]
    string Location,

    [Required, RegularExpression(@"^\d{6}$")]
    string Pincode,

    [MaxLength(500)]
    string Description,

    [Range(-90.0, 90.0)]
    double Latitude,

    [Range(-180.0, 180.0)]
    double Longitude
);
