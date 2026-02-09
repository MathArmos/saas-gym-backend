using CatracaBridge.Hubs;
using CatracaBridge.Services;
using CatracaBridge.Wrappers;
using Serilog;
using Serilog.Events;

// ---------- Serilog bootstrap (captura erros no startup) ----------
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .WriteTo.Console(outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}")
    .WriteTo.File("logs/catraca-bridge-.log", rollingInterval: RollingInterval.Day)
    .CreateLogger();

try
{
    Log.Information("Iniciando CatracaBridge...");

    var builder = WebApplication.CreateBuilder(args);

    // ---------- Serilog ----------
    builder.Host.UseSerilog();

    // ---------- Controllers ----------
    builder.Services.AddControllers();

    // ---------- Swagger ----------
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(options =>
    {
        options.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
        {
            Title = "CatracaBridge API",
            Version = "v1",
            Description = "Microservico bridge entre Node.js e Catraca Tupa (Comunicador.dll)"
        });
    });

    // ---------- SignalR ----------
    builder.Services.AddSignalR();

    // ---------- CORS (Node.js backend) ----------
    var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
        ?? ["http://localhost:3000", "http://localhost:3333"];

    builder.Services.AddCors(options =>
    {
        options.AddPolicy("NodeJsBackend", policy =>
        {
            policy
                .WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials(); // Necessario para SignalR
        });
    });

    // ---------- Dependency Injection ----------
    builder.Services.AddSingleton<IComunicadorWrapper, ComunicadorWrapper>();
    builder.Services.AddSingleton<ICatracaService, CatracaService>();

    var app = builder.Build();

    // ---------- Middleware Pipeline ----------
    app.UseCors("NodeJsBackend");

    // Swagger sempre ativo (microservico interno, nao exposto publicamente)
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "CatracaBridge API v1");
        options.RoutePrefix = string.Empty; // Swagger na raiz: http://localhost:5000
    });

    app.UseSerilogRequestLogging();
    app.MapControllers();
    app.MapHub<CatracaHub>("/catraca-hub");

    Log.Information("CatracaBridge rodando em http://localhost:5000");
    Log.Information("Swagger: http://localhost:5000");
    Log.Information("SignalR Hub: http://localhost:5000/catraca-hub");

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "CatracaBridge falhou ao iniciar");
}
finally
{
    Log.CloseAndFlush();
}
