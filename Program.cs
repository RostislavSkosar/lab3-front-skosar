var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSingleton<CabinetStore>();
builder.Services.AddSingleton<CableElementStore>();
builder.Services.AddSingleton<InspectionStore>();
builder.Services.AddSingleton<IInspectionRecognitionService, PrototypeRecognitionService>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthorization();

app.MapControllers();

app.Run();
