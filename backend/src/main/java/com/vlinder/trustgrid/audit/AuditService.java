package com.vlinder.trustgrid.audit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vlinder.trustgrid.domain.AuditEvent;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.AuditEventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AuditService {
    private static final String GENESIS = "0".repeat(64);
    private final AuditEventRepository events;
    private final ObjectMapper mapper;

    public AuditService(AuditEventRepository events, ObjectMapper mapper) { this.events = events; this.mapper = mapper; }

    @Transactional
    public synchronized AuditEvent record(UserAccount user, String taskId, String agentId, String eventType,
                                          String action, String resource, String decision, String rationale,
                                          String policyId, Object input, Object output) {
        String previous = events.findFirstByOrganizationIdOrderBySeqDesc(user.getOrganizationId())
                .map(AuditEvent::getEntryHash).orElse(GENESIS);
        Instant created = Instant.now().truncatedTo(ChronoUnit.MICROS);
        AuditEvent event = new AuditEvent();
        event.setId(UUID.randomUUID().toString()); event.setOrganizationId(user.getOrganizationId());
        event.setTaskId(taskId); event.setUserId(user.getId()); event.setAgentId(agentId);
        event.setEventType(eventType); event.setAction(action); event.setResource(resource);
        event.setDecision(decision); event.setRationale(limit(rationale, 700)); event.setPolicyId(policyId);
        event.setInputSummary(compact(input)); event.setOutputSummary(compact(output));
        event.setCreatedAt(created); event.setPreviousHash(previous);
        event.setEntryHash(hash(serialize(payload(event))));
        return events.saveAndFlush(event);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> verify(String organizationId, String taskId) {
        List<AuditEvent> rows = events.findAllByOrganizationIdOrderBySeqAsc(organizationId);
        String previous = GENESIS;
        long mismatch = 0;
        for (AuditEvent event : rows) {
            if (mismatch == 0 && (!previous.equals(event.getPreviousHash()) || !hash(serialize(payload(event))).equals(event.getEntryHash())))
                mismatch = event.getSeq() == null ? 0 : event.getSeq();
            previous = event.getEntryHash();
        }
        long taskEvents = taskId == null ? rows.size() : rows.stream().filter(e -> taskId.equals(e.getTaskId())).count();
        return Map.of("valid", mismatch == 0, "checked", rows.size(), "taskEvents", taskEvents, "firstMismatchSequence", mismatch);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(String organizationId, String taskId) {
        List<AuditEvent> rows = taskId == null
                ? new ArrayList<>(events.findTop500ByOrganizationIdOrderBySeqDesc(organizationId))
                : events.findAllByOrganizationIdAndTaskIdOrderBySeqAsc(organizationId, taskId);
        if (taskId == null) Collections.reverse(rows);
        return rows.stream().map(this::view).toList();
    }

    public Map<String, Object> view(AuditEvent event) {
        Map<String, Object> value = new LinkedHashMap<>();
        value.put("sequence", event.getSeq()); value.put("id", event.getId()); value.put("taskId", event.getTaskId());
        value.put("userId", event.getUserId()); value.put("agentId", event.getAgentId());
        value.put("eventType", event.getEventType()); value.put("action", event.getAction());
        value.put("resource", event.getResource()); value.put("decision", event.getDecision());
        value.put("rationale", event.getRationale()); value.put("policyId", event.getPolicyId());
        value.put("input", event.getInputSummary()); value.put("output", event.getOutputSummary());
        value.put("createdAt", event.getCreatedAt()); value.put("previousHash", event.getPreviousHash()); value.put("entryHash", event.getEntryHash());
        return value;
    }

    private Map<String, Object> payload(AuditEvent event) {
        Map<String, Object> value = new LinkedHashMap<>();
        value.put("id", event.getId()); value.put("org_id", event.getOrganizationId());
        value.put("task_id", event.getTaskId()); value.put("user_id", event.getUserId()); value.put("agent_id", event.getAgentId());
        value.put("event_type", event.getEventType()); value.put("action", event.getAction());
        value.put("resource", event.getResource()); value.put("decision", event.getDecision());
        value.put("rationale", event.getRationale()); value.put("policy_id", event.getPolicyId());
        value.put("input_summary", event.getInputSummary()); value.put("output_summary", event.getOutputSummary());
        value.put("created_at", event.getCreatedAt().toString()); value.put("previous_hash", event.getPreviousHash());
        return value;
    }

    private String compact(Object value) {
        if (value == null) return null;
        String text = value instanceof String string ? string : serialize(value);
        return limit(text, 800);
    }
    private static String limit(String text, int max) { return text == null || text.length() <= max ? text : text.substring(0, max); }
    private String serialize(Object value) {
        try { return mapper.writeValueAsString(value); }
        catch (Exception ex) { throw new IllegalStateException("Audit record could not be serialized.", ex); }
    }
    private static String hash(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception ex) { throw new IllegalStateException("SHA-256 is not available.", ex); }
    }
}
