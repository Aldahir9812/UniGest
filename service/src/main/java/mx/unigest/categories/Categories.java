package mx.unigest.categories;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
class Categories {

    private static final RowMapper<Category> CATEGORY = (row, index) -> new Category(
            row.getLong("id"), row.getString("name"), row.getString("description"));

    private final JdbcClient database;

    Categories(JdbcClient database) {
        this.database = database;
    }

    List<Category> list() {
        return database.sql("SELECT id, name, description FROM categories ORDER BY name")
                .query(CATEGORY).list();
    }

    Optional<Category> find(long id) {
        return database.sql("SELECT id, name, description FROM categories WHERE id = :id")
                .param("id", id)
                .query(CATEGORY).optional();
    }

    Category create(String name, String description) {
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        database.sql("INSERT INTO categories (name, description) VALUES (:name, :description)")
                .param("name", name)
                .param("description", description)
                .update(key, "id");
        return new Category(key.getKey().longValue(), name, description);
    }

    boolean update(long id, String name, String description) {
        return database.sql("UPDATE categories SET name = :name, description = :description WHERE id = :id")
                .param("id", id)
                .param("name", name)
                .param("description", description)
                .update() > 0;
    }

    boolean delete(long id) {
        return database.sql("DELETE FROM categories WHERE id = :id").param("id", id).update() > 0;
    }

    record Category(long id, String name, String description) {
    }
}
