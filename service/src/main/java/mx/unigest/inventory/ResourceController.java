package mx.unigest.inventory;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import mx.unigest.inventory.Resources.Resource;

@RestController
@RequestMapping("/api/resources")
class ResourceController {

    private final Resources resources;

    ResourceController(Resources resources) {
        this.resources = resources;
    }

    @GetMapping
    List<Resource> list() {
        return resources.list();
    }

    @GetMapping("/{id}")
    Resource find(@PathVariable long id) {
        return resources.find(id).orElseThrow(ResourceController::notFound);
    }

    @PostMapping
    ResponseEntity<Resource> create(@Valid @RequestBody ResourceInput input) {
        Resource resource = resources.create(input);
        return ResponseEntity.created(URI.create("/api/resources/" + resource.id())).body(resource);
    }

    @PutMapping("/{id}")
    Resource update(@PathVariable long id, @Valid @RequestBody ResourceInput input) {
        return resources.update(id, input).orElseThrow(ResourceController::notFound);
    }

    @PatchMapping("/{id}/status")
    Resource changeStatus(@PathVariable long id, @Valid @RequestBody StatusRequest input) {
        if (input.status() == ResourceStatus.ON_LOAN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usa el módulo de préstamos para prestar el recurso.");
        }
        return resources.changeStatus(id, input.status()).orElseThrow(ResourceController::notFound);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        try {
            if (!resources.delete(id)) {
                throw notFound();
            }
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El recurso tiene historial de préstamos y debe conservarse.");
        }
    }

    @ExceptionHandler(DuplicateKeyException.class)
    ProblemDetail duplicateCode() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Ya existe un recurso con ese código de inventario.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail invalidCategory() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Selecciona una categoría que exista.");
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "El recurso no existe");
    }

    public record StatusRequest(@NotNull ResourceStatus status) {
    }
}
