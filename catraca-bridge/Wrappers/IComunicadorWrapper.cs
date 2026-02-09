using CatracaBridge.Models;

namespace CatracaBridge.Wrappers;

/// <summary>
/// Interface de abstração para a DLL Comunicador.dll da Proveu.
/// Permite trocar a implementação (real vs mock) via DI.
/// </summary>
public interface IComunicadorWrapper : IDisposable
{
    /// <summary>
    /// Conecta a uma catraca física via IP/porta.
    /// </summary>
    bool Conectar(string ip, int porta, int numEquip, string senha);

    /// <summary>
    /// Desconecta do dispositivo.
    /// </summary>
    void Desconectar();

    /// <summary>
    /// Configura acesso de um usuário na catraca.
    /// serialCatraca: ID interno vinculado à biometria.
    /// enabled: true = libera, false = bloqueia.
    /// </summary>
    bool ConfigurarAcesso(string serialCatraca, bool enabled, string? validUntil);

    /// <summary>
    /// Responde a uma solicitação de acesso (quando aluno usa biometria).
    /// action: 1 = liberar, 0 = negar.
    /// </summary>
    bool ResponderSolicitacaoAcesso(int action, bool requireBiometry, string line1, string line2, int releaseTime);

    /// <summary>
    /// Verifica se está conectado ao dispositivo.
    /// </summary>
    bool IsConnected { get; }

    /// <summary>
    /// Evento disparado quando a catraca solicita validação de acesso (biometria lida).
    /// </summary>
    event EventHandler<AccessEvent>? OnSolicitarAcesso;

    /// <summary>
    /// Evento disparado quando o dispositivo desconecta.
    /// </summary>
    event EventHandler<string>? OnDesconecta;

    /// <summary>
    /// Evento disparado quando ocorre um erro na DLL.
    /// </summary>
    event EventHandler<string>? OnExcecao;
}
