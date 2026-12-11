package com.vlinder.trustgrid.realtime;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class TaskEventPublisher {
    private final TaskWebSocketHandler sockets;
    public TaskEventPublisher(TaskWebSocketHandler sockets) { this.sockets = sockets; }

    public void publish(String taskId, String type, String status, String stage, String message) {
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("type", type); event.put("taskId", taskId); event.put("status", status);
        event.put("stage", stage); event.put("message", message); event.put("timestamp", Instant.now().toString());
        sockets.publish(taskId, event);
    }
}
