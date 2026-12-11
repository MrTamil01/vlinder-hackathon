package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "organizations")
@Getter @Setter @NoArgsConstructor
public class Organization extends BaseEntity {
    @Column(nullable = false, length = 180) private String name;
}
