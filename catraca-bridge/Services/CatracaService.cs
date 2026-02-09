using CatracaBridge.Hubs;
using CatracaBridge.Models;
using CatracaBridge.Wrappers;
using Microsoft.AspNetCore.SignalR;

namespace CatracaBridge.Services;

public class CatracaService : ICatracaService, IDisposable
{
    private readonly IComunicadorWrapper _comunicador;
    private readonly IHubContext<CatracaHub> _hubContext;
    private readonly ILogger<CatracaService> _logger;

    // Estado do dispositivo conectado
    private string _currentDeviceId = string.Empty;
    private string _currentIp = string.Empty;
    private int _currentPort;
    private DateTime? _lastHeartbeat;

    public CatracaService(
        IComunicadorWrapper comunicador,
        IHubContext<CatracaHub> hubContext,
        ILogger<CatracaService> logger)
    {
        _comunicador = comunicador;
        _hubContext = hubContext;
        _logger = logger;

        // Registrar handlers dos eventos COM
        _comunicador.OnSolicitarAcesso += HandleAccessRequest;
        _comunicador.OnDesconecta += HandleDisconnect;
        _comunicador.OnExcecao += HandleException;
    }

    public ConnectResponse Connect(ConnectRequest request)
    {
        _logger.LogInformation("Conectando ao dispositivo {Ip}:{Port}", request.Ip, request.Port);

        var success = _comunicador.Conectar(request.Ip, request.Port, request.DeviceNumber, request.Password);

        if (success)
        {
            _currentDeviceId = $"catraca-{request.DeviceNumber:D3}";
            _currentIp = request.Ip;
            _currentPort = request.Port;
            _lastHeartbeat = DateTime.UtcNow;

            return new ConnectResponse
            {
                Success = true,
                DeviceId = _currentDeviceId,
                Status = "connected"
            };
        }

        return new ConnectResponse
        {
            Success = false,
            DeviceId = string.Empty,
            Status = "error",
            Error = "Falha ao conectar. Verifique IP/porta e se a DLL esta registrada (regsvr32)."
        };
    }

    public void Disconnect(string deviceId)
    {
        _logger.LogInformation("Desconectando dispositivo {DeviceId}", deviceId);
        _comunicador.Desconectar();
        _currentDeviceId = string.Empty;
    }

    public DeviceStatusResponse GetStatus(string deviceId)
    {
        return new DeviceStatusResponse
        {
            DeviceId = _currentDeviceId,
            Ip = _currentIp,
            Port = _currentPort,
            Status = _comunicador.IsConnected ? "connected" : "disconnected",
            LastHeartbeat = _lastHeartbeat
        };
    }

    public SyncUsuariosResponse SyncUsuarios(SyncUsuariosRequest request)
    {
        _logger.LogInformation(
            "Sincronizando {Count} usuarios no dispositivo {DeviceId}",
            request.Usuarios.Count, request.DeviceId);

        var response = new SyncUsuariosResponse();

        foreach (var usuario in request.Usuarios)
        {
            var success = _comunicador.ConfigurarAcesso(
                usuario.SerialCatraca,
                usuario.Enabled,
                usuario.ValidUntil);

            if (success)
            {
                response.Synced++;
                _logger.LogDebug(
                    "Usuario {Serial} sincronizado (enabled={Enabled})",
                    usuario.SerialCatraca, usuario.Enabled);
            }
            else
            {
                response.Errors.Add($"Falha ao sincronizar serial {usuario.SerialCatraca}");
                _logger.LogWarning("Falha ao sincronizar usuario {Serial}", usuario.SerialCatraca);
            }
        }

        response.Success = response.Errors.Count == 0;
        _lastHeartbeat = DateTime.UtcNow;

        _logger.LogInformation(
            "Sincronizacao concluida: {Synced}/{Total} (erros: {Errors})",
            response.Synced, request.Usuarios.Count, response.Errors.Count);

        return response;
    }

    public ResponderSolicitacaoResponse ResponderSolicitacao(ResponderSolicitacaoRequest request)
    {
        var action = request.Action.Equals("grant", StringComparison.OrdinalIgnoreCase) ? 1 : 0;
        var line1 = request.DisplayText?.Line1 ?? "";
        var line2 = request.DisplayText?.Line2 ?? "";

        _logger.LogInformation(
            "Respondendo solicitacao no dispositivo {DeviceId}: {Action}",
            request.DeviceId, request.Action);

        var success = _comunicador.ResponderSolicitacaoAcesso(
            action,
            request.RequireBiometry,
            line1,
            line2,
            request.ReleaseTime);

        _lastHeartbeat = DateTime.UtcNow;

        return new ResponderSolicitacaoResponse
        {
            Success = success,
            Error = success ? null : "Falha ao responder solicitacao na catraca"
        };
    }

    /// <summary>
    /// Quando a catraca detecta biometria, broadcast via SignalR para o Node.js.
    /// </summary>
    private async void HandleAccessRequest(object? sender, AccessEvent evt)
    {
        evt.DeviceId = _currentDeviceId;
        _lastHeartbeat = DateTime.UtcNow;

        _logger.LogInformation(
            "Evento OnSolicitarAcesso: serial={Serial}, device={DeviceId}",
            evt.SerialCatraca, evt.DeviceId);

        await _hubContext.Clients.All.SendAsync("OnSolicitarAcesso", evt);
    }

    private async void HandleDisconnect(object? sender, string reason)
    {
        _logger.LogWarning("Dispositivo {DeviceId} desconectou: {Reason}", _currentDeviceId, reason);

        await _hubContext.Clients.All.SendAsync("OnDesconecta", new
        {
            DeviceId = _currentDeviceId,
            Reason = reason,
            Timestamp = DateTime.UtcNow
        });
    }

    private async void HandleException(object? sender, string message)
    {
        _logger.LogError("Excecao no dispositivo {DeviceId}: {Message}", _currentDeviceId, message);

        await _hubContext.Clients.All.SendAsync("OnExcecao", new
        {
            DeviceId = _currentDeviceId,
            Message = message,
            Timestamp = DateTime.UtcNow
        });
    }

    public void Dispose()
    {
        _comunicador.OnSolicitarAcesso -= HandleAccessRequest;
        _comunicador.OnDesconecta -= HandleDisconnect;
        _comunicador.OnExcecao -= HandleException;

        GC.SuppressFinalize(this);
    }
}
