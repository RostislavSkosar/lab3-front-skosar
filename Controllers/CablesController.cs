//класс описывает кабель и его клемм подкл
using Microsoft.AspNetCore.Mvc;
using LAB1_Skosar_WebAPI.Models;

[ApiController]
[Route("api/[controller]")]
public class CablesController : ControllerBase
{
    private readonly CableElementStore _store;
    public CablesController(CableElementStore store) => _store = store;

    [HttpGet]
    public ActionResult<IEnumerable<CableElement>> GetAll([FromQuery] int? cabinetId)
    {
        var query = _store.Items.Where(x => cabinetId is null || x.CabinetId == cabinetId);
        return Ok(query.Select(x => x).ToList());
    }

    [HttpGet("{id:int}")]
    public ActionResult<CableElement> GetById(int id)
    {
        var item = _store.Items.FirstOrDefault(x => x.Id == id);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public ActionResult<CableElement> Create(CableElement item)
    {
        item.Id = _store.Items.Any() ? _store.Items.Max(x => x.Id) + 1 : 1;
        _store.Items.Add(item);
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, CableElement item)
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
}
