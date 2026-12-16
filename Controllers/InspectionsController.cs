using Microsoft.AspNetCore.Mvc;
using LAB1_Skosar_WebAPI.Models;

//класс хранит результат распознования
[ApiController]
[Route("api/[controller]")]
public class InspectionsController : ControllerBase
{
    private readonly InspectionStore _store;
    private readonly IInspectionRecognitionService _recognizer;
    public InspectionsController(InspectionStore store, IInspectionRecognitionService recognizer)
    {
        _store = store;
        _recognizer = recognizer;
    }

    [HttpGet]
    public ActionResult<IEnumerable<InspectionResult>> GetAll() => Ok(_store.Items);

    [HttpGet("{id:int}")]
    public ActionResult<InspectionResult> GetById(int id)
    {
        var item = _store.Items.FirstOrDefault(x => x.Id == id);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public ActionResult<InspectionResult> Create(InspectionResult item)
    {
        item.Id = _store.Items.Any() ? _store.Items.Max(x => x.Id) + 1 : 1;
        _store.Items.Add(item);
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, InspectionResult item)
    {
        var current = _store.Items.FirstOrDefault(x => x.Id == id);
        if (current is null) return NotFound();
        item.Id = id;
        _store.Items[_store.Items.IndexOf(current)] = item;
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id)
    {
        var item = _store.Items.FirstOrDefault(x => x.Id == id);
        if (item is null) return NotFound();
        _store.Items.Remove(item);
        return NoContent();
    }

    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(20_000_000)]
    public async Task<ActionResult<InspectionResult>> Upload([FromForm] int cabinetId, IFormFile image)
    {
        if (image is null || image.Length == 0)
            return BadRequest("Изображение не загружено.");
        await using var stream = image.OpenReadStream();
        var result = _recognizer.Recognize(cabinetId, image.FileName, image.Length);
        result.Id = _store.Items.Any() ? _store.Items.Max(x => x.Id) + 1 : 1;
        _store.Items.Add(result);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }
}
