using System.ComponentModel.DataAnnotations;

namespace MDMS.API.DTOs;

public class UpdateAlertStatusRequest
{
    [Required]
    public string Status { get; set; } = "";

    [Required]
    [MaxLength(1000)]
    public string Note { get; set; } = "";
}