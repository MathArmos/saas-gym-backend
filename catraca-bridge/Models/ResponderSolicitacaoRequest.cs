namespace CatracaBridge.Models;

public class ResponderSolicitacaoRequest
{
    public required string DeviceId { get; set; }
    public required string Action { get; set; } // "grant" | "deny"
    public bool RequireBiometry { get; set; }
    public DisplayText? DisplayText { get; set; }
    public int ReleaseTime { get; set; } = 5;
}

public class DisplayText
{
    public string Line1 { get; set; } = string.Empty;
    public string Line2 { get; set; } = string.Empty;
}

public class ResponderSolicitacaoResponse
{
    public bool Success { get; set; }
    public string? Error { get; set; }
}
