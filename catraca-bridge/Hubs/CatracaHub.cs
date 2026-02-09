using Microsoft.AspNetCore.SignalR;

namespace CatracaBridge.Hubs;

/// <summary>
/// SignalR Hub para eventos da catraca em tempo real.
///
/// Eventos emitidos para o Node.js:
///   - OnSolicitarAcesso: quando aluno usa biometria
///   - OnDesconecta: quando dispositivo desconecta
///   - OnExcecao: quando ocorre erro na DLL
///
/// O Node.js (CatracaEventListener) conecta neste hub e escuta esses eventos.
/// </summary>
public class CatracaHub : Hub
{
    private readonly ILogger<CatracaHub> _logger;

    public CatracaHub(ILogger<CatracaHub> logger)
    {
        _logger = logger;
    }

    public override async Task OnConnectedAsync()
    {
        _logger.LogInformation("Cliente conectado ao CatracaHub: {ConnectionId}", Context.ConnectionId);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogInformation("Cliente desconectado do CatracaHub: {ConnectionId}", Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Permite que clientes enviem ping para verificar a conexão.
    /// </summary>
    public async Task Ping()
    {
        await Clients.Caller.SendAsync("Pong", new
        {
            Timestamp = DateTime.UtcNow,
            ConnectionId = Context.ConnectionId
        });
    }
}
