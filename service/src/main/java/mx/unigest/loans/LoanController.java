package mx.unigest.loans;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/loans")
class LoanController {

    private final Loans loans;

    LoanController(Loans loans) {
        this.loans = loans;
    }

    @GetMapping
    List<Loans.Loan> list(Authentication user) {
        boolean staff = user.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("ROLE_SUPERADMIN") || authority.getAuthority().equals("ROLE_RESOURCE_MANAGER"));
        return loans.list(user.getName(), staff);
    }

    @GetMapping("/borrowers")
    List<Loans.Borrower> borrowers() {
        return loans.borrowers();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Loans.Loan issue(@Valid @RequestBody IssueRequest request, Authentication user) {
        return loans.issue(request.resourceId(), request.borrowerId(), request.dueOn(), user.getName());
    }

    @PostMapping("/{id}/return")
    Loans.Loan receive(@PathVariable long id, Authentication user) {
        return loans.receive(id, user.getName());
    }

    @ExceptionHandler(DuplicateKeyException.class)
    ProblemDetail duplicateLoan() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "El recurso ya tiene un préstamo activo.");
    }

    public record IssueRequest(@NotNull @Positive Long resourceId, @NotNull @Positive Long borrowerId,
                               @NotNull LocalDate dueOn) {
    }
}
