package mx.unigest.auth;

import java.net.URI;
import java.sql.Types;
import java.util.List;
import java.util.Optional;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/users")
class UserController {

    private static final String SELECT = "SELECT id, email, role, enabled FROM app_users";
    private static final RowMapper<UserView> USER = (row, index) -> new UserView(
            row.getLong("id"), row.getString("email"), row.getString("role"), row.getBoolean("enabled"));

    private final JdbcClient database;
    private final PasswordEncoder passwords;

    UserController(JdbcClient database, PasswordEncoder passwords) {
        this.database = database;
        this.passwords = passwords;
    }

    @GetMapping
    List<UserView> list() {
        return database.sql(SELECT + " ORDER BY email").query(USER).list();
    }

    @PostMapping
    ResponseEntity<UserView> create(@Valid @RequestBody CreateUser input) {
        String email = Accounts.normalizeEmail(input.email());
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        database.sql("INSERT INTO app_users (email, password_hash, role) VALUES (:email, :hash, :role)")
                .param("email", email).param("hash", encode(input.password()))
                .param("role", input.role().name()).update(key, "id");
        long id = key.getKey().longValue();
        return ResponseEntity.created(URI.create("/api/users/" + id))
                .body(new UserView(id, email, input.role().name(), true));
    }

    @PutMapping("/{id}")
    @Transactional
    UserView update(@PathVariable long id, @Valid @RequestBody UpdateUser input) {
        String hash = input.password() == null ? null : encode(input.password());
        int changed = database.sql("""
                UPDATE app_users
                SET role = :role, enabled = :enabled, password_hash = COALESCE(:hash, password_hash),
                    session_version = session_version + 1
                WHERE id = :id AND role <> 'SUPERADMIN'
                """).param("role", input.role().name()).param("enabled", input.enabled())
                .param("hash", hash, Types.VARCHAR).param("id", id).update();
        Optional<UserView> user = database.sql(SELECT + " WHERE id = :id").param("id", id).query(USER).optional();
        if (user.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La cuenta no existe");
        }
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La cuenta SuperAdmin inicial está protegida.");
        }
        return user.orElseThrow();
    }

    @ExceptionHandler(DuplicateKeyException.class)
    ProblemDetail duplicateEmail() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo.");
    }

    private String encode(String password) {
        if (password.isBlank() || Accounts.passwordBytes(password) > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña debe ocupar como máximo 72 bytes.");
        }
        return passwords.encode(password);
    }

    enum ManagedRole { RESOURCE_MANAGER, UNIVERSITY_USER }

    record UserView(long id, String email, String role, boolean enabled) {
    }

    public record CreateUser(@NotBlank @Email @Size(max = 254) String email,
                             @NotBlank @Size(min = 12, max = 72) String password,
                             @NotNull ManagedRole role) {
    }

    public record UpdateUser(@NotNull ManagedRole role, @NotNull Boolean enabled, @Size(min = 12, max = 72) String password) {
    }
}
