// модель данных результата распознования изобр
namespace LAB1_Skosar_WebAPI.Models;

public class InspectionResult
{
    public int Id { get; set; }
    public int CabinetId { get; set; }
    public DateTime InspectionDate { get; set; } = DateTime.UtcNow;
    public string ImageName { get; set; } = string.Empty;
    public string RecognitionStatus { get; set; } = "Pending";
    public double QualityScore { get; set; }
    public int DefectsCount { get; set; }
    public string Comments { get; set; } = string.Empty;

    public bool IsAccepted() =>
        QualityScore >= 85 && DefectsCount == 0;

    public string GetQualityCategory() => QualityScore switch
    {
        >= 90 => "Excellent",
        >= 75 => "Satisfactory",
        >= 60 => "Requires improvement",
        _ => "Unacceptable"
    };

    public void SetResult(double qualityScore, int defectsCount, string comments)
    {
        QualityScore = Math.Clamp(qualityScore, 0, 100);
        DefectsCount = Math.Max(0, defectsCount);
        Comments = comments.Trim();
        RecognitionStatus = "Completed";
    }
}
