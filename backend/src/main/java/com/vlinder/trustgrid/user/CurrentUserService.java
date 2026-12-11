package com.vlinder.trustgrid.user;

import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.UserAccountRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class CurrentUserService {
    private final UserAccountRepository users;
    public CurrentUserService(UserAccountRepository users) { this.users = users; }

    public UserAccount require(String email) {
        return users.findByEmailIgnoreCase(email).filter(UserAccount::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User identity is inactive."));
    }

    public Map<String, Object> publicView(UserAccount user) {
        return Map.of("id", user.getId(), "organizationId", user.getOrganizationId(), "teamId", user.getTeamId(),
                "email", user.getEmail(), "name", user.getDisplayName(), "role", user.getRole());
    }
}
