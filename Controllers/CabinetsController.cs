// контроллер, отвечает за управление списком шкафов управления
using Microsoft.AspNetCore.Mvc;
using LAB1_Skosar_WebAPI.Models; //класс описывает шкаф управления 

[ApiController]
[Route("api/[controller]")]
public class CabinetsController : ControllerBase
{
    private readonly CabinetStore _store;
    public CabinetsController(CabinetStore store) => _store = store;

    [HttpGet]
    public ActionResult<IEnumerable<ControlCabinet>> GetAll() => Ok(_store.Items);

    [HttpGet("{id:int}")]
    public ActionResult<ControlCabinet> GetById(int id)
    {
        var item = _store.Items.FirstOrDefault(x => x.Id == id);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public ActionResult<ControlCabinet> Create(ControlCabinet item)
    {
        item.Id = _store.Items.Any() ? _store.Items.Max(x => x.Id) + 1 : 1;
        _store.Items.Add(item);
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, ControlCabinet item)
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
