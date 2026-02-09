using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using CatracaBridge.Models;

namespace CatracaBridge.Wrappers;

/// <summary>
/// Wrapper real da DLL Comunicador.dll (COM Interop).
/// Usa late-binding via dynamic para comunicar com o objeto COM.
///
/// Pré-requisitos:
///   1. Comunicador.dll registrada: regsvr32 Comunicador.dll
///   2. FMKProveu.dll na mesma pasta ou no PATH do sistema
///   3. Executar como Administrator (para COM)
/// </summary>
[SupportedOSPlatform("windows")]
public class ComunicadorWrapper : IComunicadorWrapper
{
    private readonly ILogger<ComunicadorWrapper> _logger;
    private readonly string _progId;
    private dynamic? _comunicador;
    private bool _isConnected;
    private bool _disposed;

    public bool IsConnected => _isConnected;

    public event EventHandler<AccessEvent>? OnSolicitarAcesso;
    public event EventHandler<string>? OnDesconecta;
    public event EventHandler<string>? OnExcecao;

    public ComunicadorWrapper(ILogger<ComunicadorWrapper> logger, IConfiguration configuration)
    {
        _logger = logger;
        _progId = configuration.GetValue<string>("Comunicador:ProgId") ?? "Comunicador.Comunicador";
    }

    public bool Conectar(string ip, int porta, int numEquip, string senha)
    {
        try
        {
            _logger.LogInformation("Conectando à catraca {Ip}:{Porta} (equip: {NumEquip})", ip, porta, numEquip);

            var comType = Type.GetTypeFromProgID(_progId);
            if (comType == null)
            {
                _logger.LogError(
                    "COM ProgID '{ProgId}' nao encontrado. Registre a DLL com: regsvr32 Comunicador.dll",
                    _progId);
                return false;
            }

            _comunicador = Activator.CreateInstance(comType);
            if (_comunicador == null)
            {
                _logger.LogError("Falha ao criar instancia COM do Comunicador");
                return false;
            }

            // Registrar event handlers da DLL COM
            RegisterEventHandlers();

            // Chamar método Conectar da DLL
            _comunicador.Conectar(ip, porta, numEquip, senha);
            _isConnected = true;

            _logger.LogInformation("Conectado com sucesso a {Ip}:{Porta}", ip, porta);
            return true;
        }
        catch (COMException ex)
        {
            _logger.LogError(ex, "Erro COM ao conectar: {Message}", ex.Message);
            _isConnected = false;
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro inesperado ao conectar: {Message}", ex.Message);
            _isConnected = false;
            return false;
        }
    }

    public void Desconectar()
    {
        try
        {
            if (_comunicador != null && _isConnected)
            {
                _logger.LogInformation("Desconectando da catraca");
                _comunicador!.Desconectar();
                _isConnected = false;
                _logger.LogInformation("Desconectado com sucesso");
            }
        }
        catch (COMException ex)
        {
            _logger.LogError(ex, "Erro COM ao desconectar: {Message}", ex.Message);
        }
    }

    public bool ConfigurarAcesso(string serialCatraca, bool enabled, string? validUntil)
    {
        try
        {
            if (_comunicador == null || !_isConnected)
            {
                _logger.LogWarning("Tentativa de configurar acesso sem conexao ativa");
                return false;
            }

            _logger.LogInformation(
                "Configurando acesso: serial={Serial}, enabled={Enabled}, validUntil={ValidUntil}",
                serialCatraca, enabled, validUntil);

            // ConfigurarAcesso da DLL: serialCatraca, habilitado (1/0), dataValidade
            _comunicador!.ConfigurarAcesso(serialCatraca, enabled ? 1 : 0, validUntil ?? "");

            _logger.LogInformation("Acesso configurado para serial {Serial}", serialCatraca);
            return true;
        }
        catch (COMException ex)
        {
            _logger.LogError(ex, "Erro COM ao configurar acesso para {Serial}: {Message}", serialCatraca, ex.Message);
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao configurar acesso para {Serial}: {Message}", serialCatraca, ex.Message);
            return false;
        }
    }

    public bool ResponderSolicitacaoAcesso(int action, bool requireBiometry, string line1, string line2, int releaseTime)
    {
        try
        {
            if (_comunicador == null || !_isConnected)
            {
                _logger.LogWarning("Tentativa de responder solicitacao sem conexao ativa");
                return false;
            }

            _logger.LogInformation(
                "Respondendo solicitacao: action={Action}, line1={Line1}, line2={Line2}",
                action == 1 ? "GRANT" : "DENY", line1, line2);

            _comunicador!.ResponderSolicitacaoAcesso(action, requireBiometry ? 1 : 0, line1, line2, releaseTime);

            _logger.LogInformation("Solicitacao respondida com sucesso");
            return true;
        }
        catch (COMException ex)
        {
            _logger.LogError(ex, "Erro COM ao responder solicitacao: {Message}", ex.Message);
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao responder solicitacao: {Message}", ex.Message);
            return false;
        }
    }

    /// <summary>
    /// Registra os event handlers nos eventos COM da DLL.
    /// A DLL dispara eventos quando a catraca detecta biometria, desconecta, etc.
    /// </summary>
    private void RegisterEventHandlers()
    {
        if (_comunicador == null) return;

        try
        {
            // Eventos COM são registrados via reflection/late-binding
            // A DLL Comunicador dispara estes eventos:
            //   - OnSolicitarAcesso(serialCatraca, peripheral, operation, timestamp, masterCard)
            //   - OnDesconecta(reason)
            //   - OnExcecao(message)
            _logger.LogDebug("Registrando event handlers COM");

            // Nota: O registro real de eventos COM depende da implementação específica
            // da DLL Comunicador.dll. Se a DLL usar IConnectionPoint (eventos COM padrão),
            // precisamos usar ComEventsHelper ou gerar o interop assembly via tlbimp.
            //
            // Por enquanto, vamos usar um approach de polling ou o tlbimp será
            // configurado após testar com a DLL física registrada.
            //
            // TODO: Após registrar a DLL (regsvr32), gerar interop:
            //   tlbimp Comunicador.tlb /out:ComunicadorInterop.dll
            //   E substituir o late-binding por tipos fortemente tipados.
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Nao foi possivel registrar event handlers COM: {Message}", ex.Message);
        }
    }

    /// <summary>
    /// Método chamado internamente quando a DLL dispara OnSolicitarAcesso.
    /// Deve ser conectado ao evento COM real após tlbimp.
    /// </summary>
    internal void HandleSolicitarAcesso(string serialCatraca, string peripheral, string operation, bool masterCard)
    {
        var accessEvent = new AccessEvent
        {
            DeviceId = "current",
            SerialCatraca = serialCatraca,
            Peripheral = peripheral,
            Operation = operation,
            Timestamp = DateTime.UtcNow,
            MasterCard = masterCard
        };

        _logger.LogInformation(
            "Acesso solicitado: serial={Serial}, peripheral={Peripheral}, op={Operation}",
            serialCatraca, peripheral, operation);

        OnSolicitarAcesso?.Invoke(this, accessEvent);
    }

    internal void HandleDesconecta(string reason)
    {
        _isConnected = false;
        _logger.LogWarning("Dispositivo desconectado: {Reason}", reason);
        OnDesconecta?.Invoke(this, reason);
    }

    internal void HandleExcecao(string message)
    {
        _logger.LogError("Excecao na DLL: {Message}", message);
        OnExcecao?.Invoke(this, message);
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;

        Desconectar();

        if (_comunicador != null)
        {
            try
            {
                Marshal.ReleaseComObject(_comunicador);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Erro ao liberar objeto COM: {Message}", ex.Message);
            }
            _comunicador = null;
        }

        GC.SuppressFinalize(this);
    }
}
