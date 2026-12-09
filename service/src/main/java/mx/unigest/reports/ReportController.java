package mx.unigest.reports;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ReportController {

    private final JdbcClient database;
    private final Clock clock;

    ReportController(JdbcClient database, Clock clock) {
        this.database = database;
        this.clock = clock;
    }

    @GetMapping("/api/reports/summary")
    Summary summary() {
        return database.sql("""
                SELECT (SELECT COUNT(*) FROM resources) AS total_resources,
                       (SELECT COUNT(*) FROM resources WHERE status = 'MAINTENANCE') AS maintenance,
                       COUNT(active_resource_id) AS on_loan,
                       COUNT(CASE WHEN returned_on IS NULL AND due_on < :today THEN 1 END) AS overdue,
                       COUNT(returned_on) AS returned
                FROM loans
                """).param("today", LocalDate.now(clock)).query((row, index) -> {
                    long total = row.getLong("total_resources");
                    long maintenance = row.getLong("maintenance");
                    long onLoan = row.getLong("on_loan");
                    return new Summary(total, total - maintenance - onLoan, maintenance, onLoan,
                            row.getLong("overdue"), row.getLong("returned"));
                }).single();
    }

    record Summary(long totalResources, long available, long maintenance, long onLoan, long overdue, long returned) {
    }
}
