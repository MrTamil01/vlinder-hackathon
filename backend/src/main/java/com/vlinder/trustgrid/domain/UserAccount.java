package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "user_accounts")
@Getter @Setter @NoArgsConstructor
public class UserAccount extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "team_id", length = 64) private String teamId;
    @Column(nullable = false, unique = true, length = 190) private String email;
    @Column(name = "display_name", nullable = false, length = 140) private String displayName;
    @Column(nullable = false, length = 24) private String role;
    @Column(name = "password_hash", nullable = false, length = 100) private String passwordHash;
    @Column(nullable = false) private boolean active = true;
}
