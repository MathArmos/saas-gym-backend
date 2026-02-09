using CatracaBridge.Models;
using CatracaBridge.Services;
using Microsoft.AspNetCore.Mvc;

namespace CatracaBridge.Controllers;

[ApiController]
[Route("api/catraca")]
[Produces("application/json")]
public class CatracaController : ControllerBase
{
    private readonly ICatracaService _catracaService;
    private readonly ILogger<CatracaController> _logger;

    public CatracaController(ICatracaService catracaService, ILogger<CatracaController> logger)
    {
        _catracaService = catracaService;
        _logger = logger;
    }

    /// <summary>
    /// Conecta a uma catraca física via IP/porta.
    /// </summary>
    [HttpPost("connect")]
    [ProducesResponseType(typeof(ConnectResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public IActionResult Connect([FromBody] ConnectRequest request)
    {
        _logger.LogInformation("POST /api/catraca/connect - {Ip}:{Port}", request.Ip, request.Port);

        var response = _catracaService.Connect(request);

        if (response.Success)
            return Ok(response);

        return StatusCode(500, response);
    }

    /// <summary>
    /// Desconecta de uma catraca.
    /// </summary>
    [HttpPost("disconnect")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult Disconnect([FromBody] DisconnectRequest request)
    {
        _logger.LogInformation("POST /api/catraca/disconnect - {DeviceId}", request.DeviceId);

        _catracaService.Disconnect(request.DeviceId);

        return Ok(new { success = true, status = "disconnected" });
    }

    /// <summary>
    /// Retorna o status atual do dispositivo.
    /// </summary>
    [HttpGet("status/{deviceId}")]
    [ProducesResponseType(typeof(DeviceStatusResponse), StatusCodes.Status200OK)]
    public IActionResult GetStatus(string deviceId)
    {
        var response = _catracaService.GetStatus(deviceId);
        return Ok(response);
    }

    /// <summary>
    /// Sincroniza usuários na catraca.
    /// Envia lista de serialCatraca com status enabled/disabled.
    /// Chamado pelo Node.js após webhook de pagamento.
    /// </summary>
    [HttpPost("sync-usuarios")]
    [ProducesResponseType(typeof(SyncUsuariosResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public IActionResult SyncUsuarios([FromBody] SyncUsuariosRequest request)
    {
        _logger.LogInformation(
            "POST /api/catraca/sync-usuarios - {Count} usuarios para {DeviceId}",
            request.Usuarios.Count, request.DeviceId);

        var response = _catracaService.SyncUsuarios(request);

        return response.Success ? Ok(response) : StatusCode(500, response);
    }

    /// <summary>
    /// Responde a uma solicitação de acesso (grant/deny).
    /// Chamado pelo Node.js após validar biometria + status de pagamento.
    /// </summary>
    [HttpPost("responder-solicitacao")]
    [ProducesResponseType(typeof(ResponderSolicitacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public IActionResult ResponderSolicitacao([FromBody] ResponderSolicitacaoRequest request)
    {
        _logger.LogInformation(
            "POST /api/catraca/responder-solicitacao - {Action} em {DeviceId}",
            request.Action, request.DeviceId);

        var response = _catracaService.ResponderSolicitacao(request);

        return response.Success ? Ok(response) : StatusCode(500, response);
    }
}
