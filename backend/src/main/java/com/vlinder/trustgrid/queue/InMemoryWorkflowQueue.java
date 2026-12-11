package com.vlinder.trustgrid.queue;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Component
@Profile("test")
public class InMemoryWorkflowQueue implements WorkflowQueue {
    private final ConcurrentLinkedDeque<String> queue = new ConcurrentLinkedDeque<>();
    private final Set<String> claimed = ConcurrentHashMap.newKeySet();
    @Override public void enqueue(String taskId) { queue.addFirst(taskId); }
    @Override public String poll() { return queue.pollLast(); }
    @Override public boolean claim(String taskId) { return claimed.add(taskId); }
    @Override public void release(String taskId) { claimed.remove(taskId); }
}
