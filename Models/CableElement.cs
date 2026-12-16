// модель данных про кабели 
// описывает отдельный кабель или провод подключённый внутри шкафа
namespace LAB1_Skosar_WebAPI.Models;

public class CableElement
{
    public int Id { get; set; }
    public int CabinetId { get; set; }
    public string CableMark { get; set; } = string.Empty;
    public string SourceTerminal { get; set; } = string.Empty;
    public string TargetTerminal { get; set; } = string.Empty;
    public string CableType { get; set; } = string.Empty;
    public double LengthMeters { get; set; }
    public CableConnectionStatus ConnectionStatus { get; set; } = CableConnectionStatus.NotChecked;

    public bool HasValidConnection() =>
        !string.IsNullOrWhiteSpace(SourceTerminal)
        && !string.IsNullOrWhiteSpace(TargetTerminal)
        && ConnectionStatus == CableConnectionStatus.Connected;

    public void MarkChecked(CableConnectionStatus status)
    {
        ConnectionStatus = status;
    }
}

public enum CableConnectionStatus
{
    NotChecked,
    Connected,
    IncorrectTerminal,
    LooseConnection,
    Missing
}
