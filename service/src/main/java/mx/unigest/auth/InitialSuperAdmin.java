package mx.unigest.auth;

import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
class InitialSuperAdmin {

    @Bean
    ApplicationRunner initializeSuperAdmin(
            Accounts accounts, PasswordEncoder encoder, Validator validator,
            @Value("${unigest.superadmin.email}") String email,
            @Value("${unigest.superadmin.password}") String password) {
        return arguments -> {
            if (email.isEmpty() && password.isEmpty()) {
                return;
            }
            String normalizedEmail = Accounts.normalizeEmail(email);
            if (!validator.validate(new AdminSettings(normalizedEmail, password)).isEmpty()
                    || Accounts.passwordBytes(password) > 72) {
                throw new IllegalStateException("Revisa SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD");
            }
            if (accounts.find(normalizedEmail).isEmpty()) {
                try {
                    accounts.createSuperAdmin(normalizedEmail, encoder.encode(password));
                } catch (DuplicateKeyException exception) {
                    // Otra instancia pudo crear la cuenta durante el arranque.
                }
            }
            if (accounts.find(normalizedEmail).filter(account -> "SUPERADMIN".equals(account.role())).isEmpty()) {
                throw new IllegalStateException("La cuenta de inicio debe tener el rol SUPERADMIN");
            }
        };
    }

    private record AdminSettings(@NotBlank @Email @Size(max = 254) String email,
                                 @NotBlank @Size(min = 12, max = 72) String password) {
    }
}
