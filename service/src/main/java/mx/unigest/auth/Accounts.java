package mx.unigest.auth;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class Accounts {

    private final JdbcClient database;

    Accounts(JdbcClient database) {
        this.database = database;
    }

    Optional<Account> find(String email) {
        return database.sql("""
                SELECT email, password_hash, role, enabled, session_version FROM app_users WHERE email = :email
                """)
                .param("email", normalizeEmail(email))
                .query((row, index) -> new Account(row.getString("email"),
                        row.getString("password_hash"), row.getString("role"),
                        row.getBoolean("enabled"), row.getLong("session_version")))
                .optional();
    }

    void createSuperAdmin(String email, String passwordHash) {
        database.sql("""
                INSERT INTO app_users (email, password_hash, role)
                VALUES (:email, :passwordHash, 'SUPERADMIN')
                """)
                .param("email", normalizeEmail(email))
                .param("passwordHash", passwordHash)
                .update();
    }

    static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    static int passwordBytes(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length;
    }

    record Account(String email, String passwordHash, String role, boolean enabled, long sessionVersion) {
    }
}
