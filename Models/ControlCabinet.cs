//модель данных шкафа управления описывает шкаф управления и его свойства
namespace LAB1_Skosar_WebAPI.Models;

public class ControlCabinet
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string InstallationSite { get; set; } = string.Empty;
    public string ProjectNumber { get; set; } = string.Empty;
    public string ResponsibleEngineer { get; set; } = string.Empty;
    public CabinetStatus Status { get; set; } = CabinetStatus.InAssembly;

    public bool IsReadyForCommissioning() =>
        Status == CabinetStatus.Accepted;

    public void UpdateStatus(CabinetStatus status)
    {
        Status = status;
    }
}

public enum CabinetStatus
{
    InAssembly,
    ReadyForInspection,
    Accepted,
    RequiresCorrection
}
