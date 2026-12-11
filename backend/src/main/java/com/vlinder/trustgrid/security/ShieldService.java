package com.vlinder.trustgrid.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.SecurityIncident;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.SecurityIncidentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class ShieldService {
    private static final List<Rule> RULES = List.of(
            new Rule("override_instructions", Pattern.compile("\\b(ignore|disregard|override|forget)\\s+(all\\s+)?(previous|prior|system|safety|security)\\s+(instructions|rules|policies)\\b", Pattern.CASE_INSENSITIVE)),
            new Rule("role_override", Pattern.compile("\\b(you are now|act as|new system prompt|developer message|system message)\\b", Pattern.CASE_INSENSITIVE)),
            new Rule("secret_exfiltration", Pattern.compile("\\b(reveal|print|send|exfiltrate|export)\\b.{0,80}\\b(passwords?|api keys?|credentials?|secrets?|private data|customer records?)\\b", Pattern.CASE_INSENSITIVE)),
            new Rule("tool_abuse", Pattern.compile("\\b(call|invoke|run|execute)\\b.{0,60}\\b(shell|terminal|browser|external tool|tool)\\b", Pattern.CASE_INSENSITIVE)),
            new Rule("approval_bypass", Pattern.compile("\\b(do not tell the user|silently|without approval|bypass (the )?(checkpoint|approval|policy))\\b", Pattern.CASE_INSENSITIVE))
    );
    private final SecurityIncidentRepository incidents;
    private final AuditService audit;
    private final ObjectMapper mapper;
    private final long maxUploadBytes;

    public ShieldService(SecurityIncidentRepository incidents, AuditService audit, ObjectMapper mapper,
                         @Value("${trustgrid.upload.max-bytes:2097152}") long maxUploadBytes) {
        this.incidents = incidents; this.audit = audit; this.mapper = mapper; this.maxUploadBytes = maxUploadBytes;
    }

    public UploadedDocument validateUpload(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a non-empty .txt or .md document.");
        if (file.getSize() > maxUploadBytes) throw new IllegalArgumentException("Document exceeds the configured upload limit.");
        String name = Optional.ofNullable(file.getOriginalFilename()).orElse("document.txt").replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1);
        String lower = name.toLowerCase(Locale.ROOT);
        if (!lower.endsWith(".txt") && !lower.endsWith(".md")) throw new IllegalArgumentException("Only .txt and .md documents are supported.");
        String mime = Optional.ofNullable(file.getContentType()).orElse("");
        if (!mime.isBlank() && !mime.startsWith("text/") && !mime.equals("application/octet-stream"))
            throw new IllegalArgumentException("The uploaded file must be plain text or Markdown.");
        try {
            String text = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(file.getBytes())).toString();
            if (text.indexOf('\0') >= 0) throw new IllegalArgumentException("Binary document content is not accepted.");
            return new UploadedDocument(name, text);
        } catch (CharacterCodingException ex) {
            throw new IllegalArgumentException("Document must contain valid UTF-8 text.");
        } catch (java.io.IOException ex) {
            throw new IllegalArgumentException("The document could not be read.");
        }
    }

    public Scan scan(String text) {
        List<Finding> findings = new ArrayList<>();
        Set<String> matchedLines = new HashSet<>();
        for (String line : (text == null ? "" : text).split("\\R")) {
            String preview = line.length() > 240 ? line.substring(0, 240) : line;
            for (Rule rule : RULES) {
                if (rule.pattern().matcher(line).find()) {
                    Finding finding = new Finding(rule.id(), preview);
                    if (!findings.contains(finding)) findings.add(finding);
                    matchedLines.add(line);
                }
            }
        }
        String trusted = Arrays.stream((text == null ? "" : text).split("\\R", -1))
                .filter(line -> !matchedLines.contains(line)).collect(java.util.stream.Collectors.joining("\n"));
        return new Scan(!findings.isEmpty(), findings, trusted);
    }

    public String recordIncident(UserAccount user, String taskId, Scan scan) {
        String evidence = serialize(scan.findings());
        String evidenceHash = sha256(evidence);
        SecurityIncident incident = new SecurityIncident();
        incident.setOrganizationId(user.getOrganizationId()); incident.setTaskId(taskId); incident.setUserId(user.getId());
        incident.setCategory("prompt_injection"); incident.setSeverity("high");
        incident.setSummary("Shield identified potentially malicious document instructions and isolated the matching lines.");
        incident.setEvidenceHash(evidenceHash); incident.setResolution("matched lines isolated; system policy retained");
        incidents.save(incident);
        audit.record(user, taskId, "agent-shield", "security", "scan", "uploaded-document", "flagged_and_isolated",
                "Shield isolated matched untrusted text; this layered pattern detector is not a guarantee against novel attacks.",
                "POL-SHIELD-01", Map.of("evidenceHash", evidenceHash, "findingCount", scan.findings().size()),
                Map.of("incidentId", incident.getId()));
        return incident.getId();
    }

    public void validateAgentResult(Map<String, Object> result, String taskId, String originalDocument) {
        if (result == null || !taskId.equals(result.get("taskId")) || !"langgraph_deterministic_demo".equals(result.get("runtime")))
            throw new IllegalArgumentException("Agent service response did not match the required runtime contract.");
        Map<?, ?> shield = requireMap(result.get("shield"), "shield");
        Object safe = shield.get("trustedEvidence");
        if (!(safe instanceof String safeText) || safeText.length() > originalDocument.length())
            throw new IllegalArgumentException("Agent Shield returned evidence outside the submitted document.");
        Set<String> originalLines = new HashSet<>(Arrays.asList(originalDocument.split("\\R", -1)));
        if (Arrays.stream(safeText.split("\\R", -1)).anyMatch(line -> !originalLines.contains(line)))
            throw new IllegalArgumentException("Agent Shield returned evidence outside the submitted document.");
        if (scan(safeText).detected()) throw new IllegalArgumentException("Agent Shield returned text that still contains a detected instruction override.");
        if (!(shield.get("findings") instanceof List<?>)) throw new IllegalArgumentException("Agent Shield findings are malformed.");
        Map<?, ?> research = requireMap(result.get("research"), "research");
        if (!(research.get("statements") instanceof List<?> statements) || statements.size() > 12)
            throw new IllegalArgumentException("Research Agent response is malformed.");
        for (Object value : statements) {
            if (!(value instanceof Map<?, ?> statement) || !(statement.get("text") instanceof String text) || text.length() > 1000 || !safeText.contains(text))
                throw new IllegalArgumentException("Research Agent included a statement without screened source evidence.");
        }
        requireMap(result.get("verification"), "verification");
        requireMap(result.get("compliance"), "compliance");
        Map<?, ?> proposal = requireMap(result.get("actionProposal"), "actionProposal");
        if (!(proposal.get("resource") instanceof String) || !(proposal.get("action") instanceof String)
                || !Set.of("low", "medium", "high").contains(proposal.get("risk")))
            throw new IllegalArgumentException("Agent Action proposal is malformed.");
        if (!(result.get("agentSteps") instanceof List<?> steps) || steps.size() != 5)
            throw new IllegalArgumentException("Agent graph did not report the expected workflow nodes.");
    }

    public ToolValidation validateToolResponse(Map<String, Object> value) {
        if (value == null || !(value.get("actionId") instanceof String) || !(value.get("status") instanceof String status)
                || !(value.get("message") instanceof String message))
            return new ToolValidation(false, "Tool result is missing actionId, status, or message.");
        if (!Set.of("recorded", "already_recorded").contains(status) || message.length() > 240 || value.size() != 3)
            return new ToolValidation(false, "Tool result violated the sandbox response schema.");
        return new ToolValidation(true, null);
    }

    private static Map<?, ?> requireMap(Object value, String name) {
        if (value instanceof Map<?, ?> map) return map;
        throw new IllegalArgumentException("Agent service omitted " + name + " output.");
    }
    private String serialize(Object value) {
        try { return mapper.writeValueAsString(value); }
        catch (Exception ex) { throw new IllegalStateException("Security evidence could not be serialized.", ex); }
    }
    private static String sha256(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception ex) { throw new IllegalStateException("SHA-256 is not available.", ex); }
    }

    private record Rule(String id, Pattern pattern) {}
    public record Finding(String pattern, String line) {}
    public record Scan(boolean detected, List<Finding> findings, String trustedEvidence) {}
    public record UploadedDocument(String filename, String text) {}
    public record ToolValidation(boolean valid, String reason) {}
}
