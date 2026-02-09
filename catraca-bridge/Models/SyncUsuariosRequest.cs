namespace CatracaBridge.Models;

public class SyncUsuariosRequest
{
    public required string DeviceId { get; set; }
    public required List<UsuarioCatraca> Usuarios { get; set; }
}

public class UsuarioCatraca
{
    public required string SerialCatraca { get; set; }
    public required string Name { get; set; }
    public bool Enabled { get; set; }
    public string? ValidFrom { get; set; }
    public string? ValidUntil { get; set; }
    public bool BiometryRegistered { get; set; }
}

public class SyncUsuariosResponse
{
    public bool Success { get; set; }
    public int Synced { get; set; }
    public List<string> Errors { get; set; } = [];
}
