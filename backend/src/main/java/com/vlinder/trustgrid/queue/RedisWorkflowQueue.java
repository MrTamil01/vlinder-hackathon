package com.vlinder.trustgrid.queue;

import org.springframework.context.annotation.Profile;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@Profile("!test")
public class RedisWorkflowQueue implements WorkflowQueue {
    private static final String QUEUE_KEY = "trustgrid:workflow:queue";
    private final StringRedisTemplate redis;
    public RedisWorkflowQueue(StringRedisTemplate redis) { this.redis = redis; }

    @Override public void enqueue(String taskId) { redis.opsForList().leftPush(QUEUE_KEY, taskId); }
    @Override public String poll() { return redis.opsForList().rightPop(QUEUE_KEY); }
    @Override public boolean claim(String taskId) {
        return Boolean.TRUE.equals(redis.opsForValue().setIfAbsent("trustgrid:workflow:claim:" + taskId, "1", Duration.ofMinutes(5)));
    }
    @Override public void release(String taskId) { redis.delete("trustgrid:workflow:claim:" + taskId); }
}
