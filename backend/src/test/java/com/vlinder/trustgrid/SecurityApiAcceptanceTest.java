package com.vlinder.trustgrid;

import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.AuditEvent;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.memory.MemoryService;
import com.vlinder.trustgrid.repository.AuditEventRepository;
import com.vlinder.trustgrid.repository.UserAccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.session.MapSessionRepository;
import org.springframework.session.Session;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(SecurityApiAcceptanceTest.MapSessionTestConfiguration.class)
class SecurityApiAcceptanceTest {
    @Autowired MockMvc mvc;
    @Autowired UserAccountRepository users;
    @Autowired AuditService audit;
    @Autowired AuditEventRepository events;
    @Autowired MemoryService memory;

    @Test
    @WithMockUser(username = "admin@trustgrid.local", roles = "ADMIN")
    void administratorCanReadSettings() throws Exception {
        mvc.perform(get("/api/settings")).andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "analyst@trustgrid.local", roles = "ANALYST")
    void analystCannotManageOrganizationSettings() throws Exception {
        mvc.perform(get("/api/settings")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "analyst@trustgrid.local", roles = "ANALYST")
    void analystCannotReadAnotherUsersPrivateMemory() throws Exception {
        String body = mvc.perform(get("/api/memory")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(body).contains("Analyst-only note").doesNotContain("synthetic records for the TrustGrid hackathon demonstration");
    }

    @Test
    @WithMockUser(username = "admin@trustgrid.local", roles = "ADMIN")
    void invalidWorkflowScenarioIsRejectedByTheApi() throws Exception {
        mvc.perform(multipart("/api/tasks").with(csrf())
                        .param("title", "Bad scenario").param("request", "Validate API input").param("scenario", "shell"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "admin@trustgrid.local", roles = "ADMIN")
    void auditChainVerificationDetectsModifiedEntry() {
        UserAccount admin = users.findById("user-admin").orElseThrow();
        AuditEvent event = audit.record(admin, null, null, "test", "tamper-check", "audit", "recorded",
                "Acceptance test event.", "POL-TEST-01", Map.of("input", "safe"), null);
        assertThat(audit.verify(admin.getOrganizationId(), null).get("valid")).isEqualTo(true);
        event.setRationale("Modified after being hashed.");
        events.saveAndFlush(event);
        assertThat(audit.verify(admin.getOrganizationId(), null).get("valid")).isEqualTo(false);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class MapSessionTestConfiguration {
        @Bean
        MapSessionRepository sessionRepository() {
            return new MapSessionRepository(new ConcurrentHashMap<String, Session>());
        }
    }
}
