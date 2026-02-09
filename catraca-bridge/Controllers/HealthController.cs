using CatracaBridge.Wrappers;
using Microsoft.AspNetCore.Mvc;

namespace CatracaBridge.Controllers;

[ApiController]
[Route("api")]
public class HealthController : ControllerBase
{
    private readonly IComunicadorWrapper _comunicador;

    public HealthController(IComunicadorWrapper comunicador)
    {
        _comunicador = comunicador;
    }

    /// <summary>
    /// Health check do microserviço.
    /// </summary>
    [HttpGet("health")]
    public IActionResult Health()
    {
        return Ok(new
        {
            status = "healthy",
            service = "CatracaBridge",
            version = "1.0.0",
            deviceConnected = _comunicador.IsConnected,
            timestamp = DateTime.UtcNow
        });
    }
}
