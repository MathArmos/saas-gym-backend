namespace CatracaBridge.Models;

public class AccessEvent
{
    public string DeviceId { get; set; } = string.Empty;
    public string SerialCatraca { get; set; } = string.Empty;
    public string Peripheral { get; set; } = "biometry";
    public string Operation { get; set; } = "entry"; // "entry" | "exit"
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public bool MasterCard { get; set; }
}

public class DeviceStatusResponse
{
    public string DeviceId { get; set; } = string.Empty;
    public string Ip { get; set; } = string.Empty;
    public int Port { get; set; }
    public string Status { get; set; } = "disconnected";
    public DateTime? LastHeartbeat { get; set; }
}

public class DisconnectRequest
{
    public required string DeviceId { get; set; }
}
