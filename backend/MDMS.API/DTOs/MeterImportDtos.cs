namespace MDMS.API.DTOs;

public record MeterImportRow(
    string MeterNumber,
    string OwnerEmail,
    string Address,
    string TariffCategory
);

public record MeterImportRequest(
    List<MeterImportRow> Rows
);

public record MeterImportResult(
    int RowNumber,
    MeterImportRow Data,
    List<string> Errors
);