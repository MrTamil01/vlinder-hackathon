package com.vlinder.trustgrid.queue;

public interface WorkflowQueue {
    void enqueue(String taskId);
    String poll();
    boolean claim(String taskId);
    void release(String taskId);
}
