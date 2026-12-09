package mx.unigest.auth;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

class AccountPrincipal extends User {

    private final long sessionVersion;

    AccountPrincipal(Accounts.Account account) {
        super(account.email(), account.passwordHash(), account.enabled(), true, true, true,
                AuthorityUtils.createAuthorityList("ROLE_" + account.role()));
        this.sessionVersion = account.sessionVersion();
    }

    long sessionVersion() {
        return sessionVersion;
    }
}
