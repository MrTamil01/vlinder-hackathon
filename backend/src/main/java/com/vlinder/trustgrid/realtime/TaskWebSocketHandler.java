package com.vlinder.trustgrid.realtime;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vlinder.trustgrid.repository.UserAccountRepository;
import com.vlinder.trustgrid.repository.WorkflowTaskRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class TaskWebSocketHandler extends TextWebSocketHandler {
    private final Map<String, Set<WebSocketSession>> sessions = new ConcurrentHashMap<>();
    private final UserAccountRepository users;
    private final WorkflowTaskRepository tasks;
    private final ObjectMapper mapper;

    public TaskWebSocketHandler(UserAccountRepository users, WorkflowTaskRepository tasks, ObjectMapper mapper) {
        this.users = users; this.tasks = tasks; this.mapper = mapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        if (session.getPrincipal() == null || session.getPrincipal().getName() == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Authentication required.")); return;
        }
        String taskId = taskId(session);
        var user = users.findByEmailIgnoreCase(session.getPrincipal().getName()).orElse(null);
        var task = user == null ? null : tasks.findByIdAndOrganizationId(taskId, user.getOrganizationId()).orElse(null);
        if (task == null || !"admin".equals(user.getRole()) && !task.getUserId().equals(user.getId())) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Workflow is unavailable.")); return;
        }
        session.getAttributes().put("taskId", taskId);
        sessions.computeIfAbsent(taskId, ignored -> ConcurrentHashMap.newKeySet()).add(session);
        send(session, Map.of("type", "connected", "taskId", taskId, "status", task.getStatus()));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        if (message.getPayloadLength() <= 64 && "ping".equalsIgnoreCase(message.getPayload().trim())) send(session, Map.of("type", "pong"));
        else session.close(CloseStatus.NOT_ACCEPTABLE.withReason("This socket is read-only."));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Object key = session.getAttributes().get("taskId");
        if (key == null) return;
        Set<WebSocketSession> active = sessions.get(key.toString());
        if (active != null) {
            active.remove(session);
            if (active.isEmpty()) sessions.remove(key.toString(), active);
        }
    }

    public void publish(String taskId, Map<String, Object> event) {
        Set<WebSocketSession> active = sessions.get(taskId);
        if (active == null) return;
        for (WebSocketSession session : active) if (session.isOpen()) send(session, event);
    }

    private void send(WebSocketSession session, Map<String, Object> body) {
        try {
            synchronized (session) { if (session.isOpen()) session.sendMessage(new TextMessage(mapper.writeValueAsString(body))); }
        } catch (Exception ignored) { afterConnectionClosed(session, CloseStatus.SERVER_ERROR); }
    }

    private String taskId(WebSocketSession session) {
        String path = session.getUri() == null ? "" : session.getUri().getPath();
        String prefix = "/ws/tasks/";
        if (!path.startsWith(prefix) || path.length() <= prefix.length() || path.substring(prefix.length()).contains("/"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid workflow socket path.");
        return path.substring(prefix.length());
    }
}
