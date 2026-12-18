package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.exception.RateLimitExceededException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.context.request.async.DeferredResult;
import org.springframework.web.context.request.async.DeferredResultProcessingInterceptor;
import org.springframework.web.context.request.async.WebAsyncManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class StreamServiceImpl {

    private static final long HEARTBEAT_MS = 15_000L;
    private static final long SUBSCRIPTION_TIMEOUT_MS = Duration.ofHours(2).toMillis();

    private final int maxConnectionsPerIp;
    private final int maxConnections;
    private final Map<Long, Subscription> subscriptions = new ConcurrentHashMap<>();
    private final AtomicLong nextId = new AtomicLong(1);
    private final Map<String, Integer> connectionsByIp = new ConcurrentHashMap<>();
    private final AtomicInteger totalConnections = new AtomicInteger();

    private record Subscription(SseEmitter emitter, Runnable release) {}

    public StreamServiceImpl(@Value("${app.stream.max-connections-per-ip:3}") int maxConnectionsPerIp,
                             @Value("${app.stream.max-connections:500}") int maxConnections) {
        this.maxConnectionsPerIp = maxConnectionsPerIp;
        this.maxConnections = maxConnections;
    }

    public SseEmitter subscribe(String ip, WebAsyncManager asyncManager) {
        SseEmitter emitter = createEmitter();
        if (!acquireSlot(ip)) {
            throw new RateLimitExceededException(60L);
        }

        long id = nextId.getAndIncrement();
        AtomicBoolean released = new AtomicBoolean();
        Runnable release = () -> {
            if (released.compareAndSet(false, true)) {
                subscriptions.remove(id);
                releaseSlot(ip);
            }
        };
        Subscription subscription = new Subscription(emitter, release);

        try {
            emitter.onCompletion(release);
            emitter.onTimeout(() -> {
                release.run();
                emitter.complete();
            });
            emitter.onError(error -> release.run());
            // The first buffered write can fail before MVC attaches the emitter's callbacks.
            asyncManager.registerDeferredResultInterceptor(this, new DeferredResultProcessingInterceptor() {
                @Override
                public <T> boolean handleError(NativeWebRequest request, DeferredResult<T> result, Throwable error) {
                    release.run();
                    return true;
                }

                @Override
                public <T> void afterCompletion(NativeWebRequest request, DeferredResult<T> result) {
                    release.run();
                }
            });

            if (send(subscription, "connected", Map.of(
                    "id", id, "serverTime", Instant.now().toString(), "subscribers", totalConnections.get()))) {
                subscriptions.put(id, subscription);
            }
            return emitter;
        } catch (RuntimeException ex) {
            release.run();
            throw ex;
        }
    }

    SseEmitter createEmitter() {
        return new SseEmitter(SUBSCRIPTION_TIMEOUT_MS);
    }

    private boolean acquireSlot(String ip) {
        if (totalConnections.incrementAndGet() > maxConnections) {
            totalConnections.decrementAndGet();
            return false;
        }
        final boolean[] allowed = {true};
        connectionsByIp.compute(ip, (key, current) -> {
            int next = (current == null ? 0 : current) + 1;
            if (next > maxConnectionsPerIp) {
                allowed[0] = false;
                return current;
            }
            return next;
        });
        if (!allowed[0]) {
            totalConnections.decrementAndGet();
            return false;
        }
        return true;
    }

    private void releaseSlot(String ip) {
        connectionsByIp.computeIfPresent(ip, (key, current) -> current <= 1 ? null : current - 1);
        totalConnections.decrementAndGet();
    }

    int activeConnections() {
        return totalConnections.get();
    }

    int activeConnectionsForIp(String ip) {
        return connectionsByIp.getOrDefault(ip, 0);
    }

    @Scheduled(fixedDelay = HEARTBEAT_MS)
    public void heartbeat() {
        String now = Instant.now().toString();
        publish("heartbeat", Map.of("serverTime", now, "subscribers", subscriptions.size()));
    }

    public void publish(String topic, Object payload) {
        subscriptions.values().forEach(subscription -> send(subscription, topic, payload));
    }

    private boolean send(Subscription subscription, String event, Object data) {
        try {
            subscription.emitter().send(SseEmitter.event().name(event).data(data));
            return true;
        } catch (IOException | IllegalStateException ex) {
            subscription.release().run();
            subscription.emitter().complete();
            return false;
        }
    }
}
