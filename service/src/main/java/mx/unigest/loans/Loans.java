package mx.unigest.loans;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Repository
class Loans {

    private static final String SELECT = """
            SELECT l.id, l.resource_id, l.resource_code, l.resource_name, b.email AS borrower,
                   i.email AS issuer, r.email AS receiver, l.loaned_on, l.due_on, l.returned_on,
                   CASE WHEN l.returned_on IS NOT NULL THEN 'RETURNED'
                        WHEN l.due_on < :today THEN 'OVERDUE' ELSE 'ACTIVE' END AS status
            FROM loans l JOIN app_users b ON l.borrower_id = b.id
            JOIN app_users i ON l.issued_by = i.id
            LEFT JOIN app_users r ON l.returned_by = r.id
            """;

    private static final RowMapper<Loan> LOAN = (row, index) -> {
        LocalDateTime returned = row.getObject("returned_on", LocalDateTime.class);
        return new Loan(row.getLong("id"), row.getLong("resource_id"), row.getString("resource_code"),
                row.getString("resource_name"), row.getString("borrower"), row.getString("issuer"),
                row.getObject("loaned_on", LocalDateTime.class).toInstant(ZoneOffset.UTC),
                row.getObject("due_on", LocalDate.class), returned == null ? null : returned.toInstant(ZoneOffset.UTC),
                row.getString("receiver"), row.getString("status"));
    };

    private final JdbcClient database;
    private final Clock clock;

    Loans(JdbcClient database, Clock clock) {
        this.database = database;
        this.clock = clock;
    }

    List<Loan> list(String email, boolean staff) {
        return database.sql(SELECT + "WHERE :staff OR b.email = :email ORDER BY l.id DESC")
                .param("today", LocalDate.now(clock)).param("staff", staff).param("email", email)
                .query(LOAN).list();
    }

    List<Borrower> borrowers() {
        return database.sql("""
                SELECT id, email FROM app_users WHERE enabled AND role = 'UNIVERSITY_USER' ORDER BY email
                """).query((row, index) -> new Borrower(row.getLong("id"), row.getString("email"))).list();
    }

    @Transactional
    Loan issue(long resourceId, long borrowerId, LocalDate dueOn, String actor) {
        LocalDate today = LocalDate.now(clock);
        if (dueOn.isBefore(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fecha límite no puede ser anterior a hoy.");
        }
        if (database.sql("""
                SELECT id FROM app_users WHERE id = :id AND enabled AND role = 'UNIVERSITY_USER' FOR UPDATE
                """).param("id", borrowerId).query(Long.class).optional().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Selecciona un usuario universitario activo.");
        }
        ResourceSnapshot resource = database.sql("SELECT code, name, status FROM resources WHERE id = :id FOR UPDATE")
                .param("id", resourceId).query((row, index) -> new ResourceSnapshot(row.getString("code"),
                        row.getString("name"), row.getString("status"))).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El recurso no existe."));
        if (!resource.status().equals("AVAILABLE") || database.sql("""
                SELECT id FROM loans WHERE active_resource_id = :id
                """).param("id", resourceId).query(Long.class).optional().isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El recurso ya no está disponible.");
        }

        GeneratedKeyHolder key = new GeneratedKeyHolder();
        database.sql("""
                INSERT INTO loans (resource_id, borrower_id, issued_by, resource_code, resource_name, loaned_on, due_on)
                VALUES (:resourceId, :borrowerId, (SELECT id FROM app_users WHERE email = :actor),
                        :code, :name, UTC_TIMESTAMP(6), :dueOn)
                """).param("resourceId", resourceId).param("borrowerId", borrowerId).param("actor", actor)
                .param("code", resource.code()).param("name", resource.name()).param("dueOn", dueOn)
                .update(key, "id");
        return find(key.getKey().longValue());
    }

    @Transactional
    Loan receive(long id, String actor) {
        int changed = database.sql("""
                UPDATE loans SET returned_on = UTC_TIMESTAMP(6),
                    returned_by = (SELECT id FROM app_users WHERE email = :actor)
                WHERE id = :id AND returned_on IS NULL
                """).param("actor", actor).param("id", id).update();
        Loan loan = find(id);
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La devolución de este préstamo ya está registrada.");
        }
        return loan;
    }

    private Loan find(long id) {
        return database.sql(SELECT + "WHERE l.id = :id")
                .param("today", LocalDate.now(clock)).param("id", id).query(LOAN).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El préstamo no existe."));
    }

    private record ResourceSnapshot(String code, String name, String status) {
    }

    record Borrower(long id, String email) {
    }

    record Loan(long id, long resourceId, String resourceCode, String resourceName, String borrower,
                String issuer, Instant loanedAt, LocalDate dueOn, Instant returnedAt, String receiver, String status) {
    }
}
