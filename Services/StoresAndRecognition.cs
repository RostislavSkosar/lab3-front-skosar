using LAB1_Skosar_WebAPI.Models;

public class CabinetStore
{
    private readonly List<ControlCabinet> _items = new()
    {
        new ControlCabinet { Id = 1, Name = "ШУ-101", InstallationSite = "Цех А", ProjectNumber = "АСУТП-101", ResponsibleEngineer = "Иванов И.И.", Status = CabinetStatus.ReadyForInspection },
        new ControlCabinet { Id = 2, Name = "ШУ-102", InstallationSite = "Цех Б", ProjectNumber = "АСУТП-102", ResponsibleEngineer = "Петров П.П.", Status = CabinetStatus.InAssembly }
    };
    public List<ControlCabinet> Items => _items;
}

public class CableElementStore
{
    private readonly List<CableElement> _items = new()
    {
        new CableElement { Id = 1, CabinetId = 1, CableMark = "КПСВнг 2x0.75", SourceTerminal = "PLC-Q1", TargetTerminal = "XV1-A1", CableType = "Сигнальный", LengthMeters = 12.5, ConnectionStatus = CableConnectionStatus.Connected },
        new CableElement { Id = 2, CabinetId = 1, CableMark = "ВВГнг-LS 3x2.5", SourceTerminal = "QF1", TargetTerminal = "KM1-A1", CableType = "Силовой", LengthMeters = 8.0, ConnectionStatus = CableConnectionStatus.LooseConnection },
        new CableElement { Id = 3, CabinetId = 2, CableMark = "ВВГнг-LS 4x1.5", SourceTerminal = "QF2", TargetTerminal = "XT2", CableType = "Силовой", LengthMeters = 15.0, ConnectionStatus = CableConnectionStatus.NotChecked }
    };
    public List<CableElement> Items => _items;
}

public class InspectionStore
{
    private readonly List<InspectionResult> _items = new()
    {
        new InspectionResult { Id = 1, CabinetId = 1, ImageName = "shu101_front.jpg", RecognitionStatus = "Completed", QualityScore = 82, DefectsCount = 2, Comments = "Проверить фиксацию кабеля и маркировку." },
        new InspectionResult { Id = 2, CabinetId = 2, ImageName = "shu102_inside.jpg", RecognitionStatus = "Completed", QualityScore = 96, DefectsCount = 0, Comments = "Соединения соответствуют проекту." }
    };
    public List<InspectionResult> Items => _items;
}

public interface IInspectionRecognitionService
{
    InspectionResult Recognize(int cabinetId, string imageName, long sizeBytes);
}

public class PrototypeRecognitionService : IInspectionRecognitionService
{
    public InspectionResult Recognize(int cabinetId, string imageName, long sizeBytes)
    {
        var score = sizeBytes > 100_000 ? 92.0 : 78.0;
        var defects = sizeBytes > 100_000 ? 0 : 2;
        var result = new InspectionResult
        {
            Id = 0,
            CabinetId = cabinetId,
            ImageName = imageName
        };
        result.SetResult(score, defects,
            defects == 0 ? "Автоматическая проверка не выявила отклонений." : "Обнаружены возможные отклонения в монтаже кабелей.");
        return result;
    }
}
