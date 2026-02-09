namespace CatracaBridge.Models;

public class ConnectRequest
{
    public required string Ip { get; set; }
    public int Port { get; set; } = 3000;
    public int DeviceNumber { get; set; } = 1;
    public required string Password { get; set; }
}

public class ConnectResponse
{
    public bool Success { get; set; }
    public string DeviceId { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? Error { get; set; }
}
