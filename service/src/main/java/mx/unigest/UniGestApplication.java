package mx.unigest;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class UniGestApplication {

    public static void main(String[] args) {
        SpringApplication.run(UniGestApplication.class, args);
    }

    @Bean
    Clock campusClock() {
        return Clock.system(ZoneId.of("America/Mexico_City"));
    }
}
