using CatracaBridge.Models;

namespace CatracaBridge.Services;

public interface ICatracaService
{
    ConnectResponse Connect(ConnectRequest request);
    void Disconnect(string deviceId);
    DeviceStatusResponse GetStatus(string deviceId);
    SyncUsuariosResponse SyncUsuarios(SyncUsuariosRequest request);
    ResponderSolicitacaoResponse ResponderSolicitacao(ResponderSolicitacaoRequest request);
}
