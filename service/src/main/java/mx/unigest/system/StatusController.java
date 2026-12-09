package mx.unigest.system;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StatusController {

    @GetMapping("/api/status")
    public Status status() {
        return new Status("UP");
    }

    public record Status(String status) {
    }
}
