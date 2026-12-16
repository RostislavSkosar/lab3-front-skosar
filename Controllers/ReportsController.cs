using Microsoft.AspNetCore.Mvc;
using LAB1_Skosar_WebAPI.Models;
// 5 объединен и статистических запросов по шкафам кабелям и результат распознования
[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private readonly CabinetStore _cabinets;
    private readonly CableElementStore _cables;
    private readonly InspectionStore _inspections;

    public ReportsController(CabinetStore cabinets, CableElementStore cables, InspectionStore inspections)
    {
        _cabinets = cabinets;
        _cables = cables;
        _inspections = inspections;
    }

    [HttpGet("cabinet-summary")]
    public IActionResult CabinetSummary() =>
        Ok(_cabinets.Items.Select(c => new
        {
            c.Id,
            c.Name,
            c.InstallationSite,
            c.Status,
            CableCount = _cables.Items.Count(x => x.CabinetId == c.Id),
            AverageQuality = _inspections.Items
                .Where(i => i.CabinetId == c.Id)
                .Select(i => i.QualityScore)
                .DefaultIfEmpty(0)
                .Average()
        }));

    [HttpGet("defective-cables")]
    public IActionResult DefectiveCables() =>
        Ok(_cables.Items
            .Where(cable => cable.ConnectionStatus != CableConnectionStatus.Connected 
                         && cable.ConnectionStatus != CableConnectionStatus.NotChecked)
            .Select(cable => new
            {
                cable.Id,
                cable.CableMark,
                cable.SourceTerminal,
                cable.TargetTerminal,
                cable.ConnectionStatus,
                CabinetName = _cabinets.Items
                    .Where(c => c.Id == cable.CabinetId)
                    .Select(c => c.Name)
                    .FirstOrDefault()
            }));


    [HttpGet("inspection-ranking")]
    public IActionResult InspectionRanking() =>
        Ok(_inspections.Items
            .OrderByDescending(i => i.QualityScore)
            .Join(_cabinets.Items,
                i => i.CabinetId,
                c => c.Id,
                (i, c) => new
                {
                    i.Id,
                    CabinetName = c.Name,
                    i.QualityScore,
                    i.DefectsCount,
                    QualityCategory = i.GetQualityCategory()
                }));

    [HttpGet("unready-cabinets")]
    public IActionResult UnreadyCabinets() =>
        Ok(from cabinet in _cabinets.Items
           where cabinet.Status != CabinetStatus.Accepted
           join inspection in _inspections.Items on cabinet.Id equals inspection.CabinetId into inspections
           select new
           {
               cabinet.Id,
               cabinet.Name,
               cabinet.Status,
               LastQualityScore = inspections
                   .OrderByDescending(i => i.InspectionDate)
                   .Select(i => (double?)i.QualityScore)
                   .FirstOrDefault()
           });

    [HttpGet("cables-by-type")]
    public IActionResult CablesByType() =>
        Ok(_cables.Items
            .GroupBy(c => c.CableType)
            .Select(g => new
            {
                CableType = g.Key,
                CableCount = g.Count(),
                TotalLengthMeters = g.Sum(c => c.LengthMeters)
            }));
}
