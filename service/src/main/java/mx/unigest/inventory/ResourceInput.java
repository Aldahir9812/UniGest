package mx.unigest.inventory;

import java.util.Locale;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record ResourceInput(
        @NotBlank @Pattern(regexp = "[A-Z0-9][A-Z0-9_-]{0,39}") String code,
        @NotBlank @Size(max = 100) String name,
        @Size(max = 250) String description,
        @NotNull @Positive Long categoryId) {

    public ResourceInput {
        code = code == null ? null : code.strip().toUpperCase(Locale.ROOT);
        name = name == null ? null : name.strip();
        description = description == null ? "" : description.strip();
    }
}
