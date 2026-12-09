package mx.unigest.categories;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import mx.unigest.categories.Categories.Category;

@RestController
@RequestMapping("/api/categories")
class CategoryController {

    private final Categories categories;

    CategoryController(Categories categories) {
        this.categories = categories;
    }

    @GetMapping
    List<Category> list() {
        return categories.list();
    }

    @GetMapping("/{id}")
    Category find(@PathVariable long id) {
        return categories.find(id).orElseThrow(CategoryController::notFound);
    }

    @PostMapping
    ResponseEntity<Category> create(@Valid @RequestBody CategoryRequest request) {
        Category category = categories.create(request.name(), request.description());
        return ResponseEntity.created(URI.create("/api/categories/" + category.id())).body(category);
    }

    @PutMapping("/{id}")
    Category update(@PathVariable long id, @Valid @RequestBody CategoryRequest request) {
        if (!categories.update(id, request.name(), request.description())) {
            throw notFound();
        }
        return new Category(id, request.name(), request.description());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        try {
            if (!categories.delete(id)) {
                throw notFound();
            }
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La categoría tiene recursos asignados. Reasígnalos antes de eliminarla.");
        }
    }

    @ExceptionHandler(DuplicateKeyException.class)
    ProblemDetail duplicateName() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre");
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "La categoría no existe");
    }

    public record CategoryRequest(@NotBlank @Size(max = 100) String name,
                                  @Size(max = 250) String description) {
        public CategoryRequest {
            name = name == null ? null : name.strip();
            description = description == null ? "" : description.strip();
        }
    }
}
