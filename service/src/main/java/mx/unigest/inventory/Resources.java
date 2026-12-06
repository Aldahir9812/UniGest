package mx.unigest.inventory;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Repository
class Resources {

    private static final String SELECT = """
            SELECT r.id, r.code, r.name, r.description, r.category_id, c.name AS category_name,
                   CASE WHEN l.id IS NOT NULL THEN 'ON_LOAN' ELSE r.status END AS status
            FROM resources r JOIN categories c ON c.id = r.category_id
            LEFT JOIN loans l ON l.active_resource_id = r.id
            """;

    private static final RowMapper<Resource> RESOURCE = (row, index) -> new Resource(
            row.getLong("id"), row.getString("code"), row.getString("name"), row.getString("description"),
            row.getLong("category_id"), row.getString("category_name"), ResourceStatus.valueOf(row.getString("status")));

    private final JdbcClient database;

    Resources(JdbcClient database) {
        this.database = database;
    }

    List<Resource> list() {
        return database.sql(SELECT + "ORDER BY r.name, r.code").query(RESOURCE).list();
    }

    Optional<Resource> find(long id) {
        return database.sql(SELECT + "WHERE r.id = :id").param("id", id).query(RESOURCE).optional();
    }

    @Transactional
    Resource create(ResourceInput input) {
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        database.sql("""
                INSERT INTO resources (code, name, description, category_id)
                VALUES (:code, :name, :description, :categoryId)
                """).paramSource(input).update(key, "id");
        return find(key.getKey().longValue()).orElseThrow();
    }

    @Transactional
    Optional<Resource> update(long id, ResourceInput input) {
        int updated = database.sql("""
                UPDATE resources SET code = :code, name = :name, description = :description, category_id = :categoryId
                WHERE id = :id
                """).param("code", input.code()).param("name", input.name())
                .param("description", input.description()).param("categoryId", input.categoryId())
                .param("id", id).update();
        return updated == 0 ? Optional.empty() : find(id);
    }

    @Transactional
    Optional<Resource> changeStatus(long id, ResourceStatus status) {
        if (database.sql("SELECT id FROM resources WHERE id = :id FOR UPDATE")
                .param("id", id).query(Long.class).optional().isEmpty()) {
            return Optional.empty();
        }
        if (database.sql("SELECT id FROM loans WHERE active_resource_id = :id")
                .param("id", id).query(Long.class).optional().isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Registra la devolución antes de cambiar la disponibilidad.");
        }
        database.sql("UPDATE resources SET status = :status WHERE id = :id")
                .param("status", status.name()).param("id", id).update();
        return find(id);
    }

    boolean delete(long id) {
        return database.sql("DELETE FROM resources WHERE id = :id").param("id", id).update() > 0;
    }

    record Resource(long id, String code, String name, String description, long categoryId,
                    String categoryName, ResourceStatus status) {
    }
}
