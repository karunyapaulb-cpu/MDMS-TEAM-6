using System.ComponentModel.DataAnnotations;

namespace MDMS.API.DTOs;

public class PaymentRequest
{
    [Range(1, int.MaxValue)]
    public int BillId { get; set; }

    [Required]
    public string Method { get; set; } = "";
}

public record PaymentResult(
    bool Success,
    string Message,
    int? PaymentId,
    string? TransactionId,
    decimal Amount
);