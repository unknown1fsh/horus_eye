package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.exception.RateLimitExceededException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.async.DeferredResult;
import org.springframework.web.context.request.async.WebAsyncUtils;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StreamServiceImplTest {

    private static final String IP = "192.0.2.1";

    private enum End { COMPLETION, TIMEOUT, ERROR, HEARTBEAT, PUBLISH, INITIAL_WRITE }

    private SseEmitter subscribe(StreamServiceImpl service, String ip) {
        return service.subscribe(ip, WebAsyncUtils.getAsyncManager(new MockHttpServletRequest()));
    }

    @Test
    void enforcesBothQuotasWithoutCountingRejectedConnections() {
        StreamServiceImpl service = new StreamServiceImpl(1, 2);
        subscribe(service, IP);
        assertThrows(RateLimitExceededException.class, () -> subscribe(service, IP));
        subscribe(service, "192.0.2.2");
        assertThrows(RateLimitExceededException.class, () -> subscribe(service, "192.0.2.3"));
        assertEquals(2, service.activeConnections());
        assertEquals(1, service.activeConnectionsForIp(IP));
        assertEquals(0, service.activeConnectionsForIp("192.0.2.3"));
    }

    @ParameterizedTest
    @EnumSource(End.class)
    void releasesBothCountersExactlyOnce(End end) throws Exception {
        StreamServiceImpl service = spy(new StreamServiceImpl(2, 2));
        SseEmitter emitter = mock(SseEmitter.class);
        doReturn(new SseEmitter(), emitter, new SseEmitter()).when(service).createEmitter();

        subscribe(service, IP);
        if (end == End.INITIAL_WRITE) {
            doThrow(new IOException()).when(emitter).send(any(SseEmitter.SseEventBuilder.class));
        }
        doAnswer(invocation -> {
            assertEquals(1, service.activeConnections());
            assertEquals(1, service.activeConnectionsForIp(IP));
            return null;
        }).when(emitter).complete();

        subscribe(service, IP);

        var completion = ArgumentCaptor.forClass(Runnable.class);
        verify(emitter).onCompletion(completion.capture());

        switch (end) {
            case COMPLETION -> completion.getValue().run();
            case TIMEOUT -> {
                var timeout = ArgumentCaptor.forClass(Runnable.class);
                verify(emitter).onTimeout(timeout.capture());
                timeout.getValue().run();
            }
            case ERROR -> {
                var error = ArgumentCaptor.<Consumer<Throwable>>captor();
                verify(emitter).onError(error.capture());
                error.getValue().accept(new IOException());
            }
            case HEARTBEAT, PUBLISH -> {
                doThrow(new IOException()).when(emitter).send(any(SseEmitter.SseEventBuilder.class));
                if (end == End.HEARTBEAT) {
                    service.heartbeat();
                } else {
                    service.publish("test", "message");
                }
            }
            case INITIAL_WRITE -> { }
        }
        assertEquals(1, service.activeConnections());
        assertEquals(1, service.activeConnectionsForIp(IP));

        completion.getValue().run();
        assertEquals(1, service.activeConnections());
        assertEquals(1, service.activeConnectionsForIp(IP));
        assertDoesNotThrow(() -> subscribe(service, IP));
    }

    @Test
    void releasesWhenMvcReportsAnErrorBeforeEmitterCallbacksAreAttached() throws Exception {
        var service = new StreamServiceImpl(1, 1);
        var request = new MockHttpServletRequest();
        var asyncManager = WebAsyncUtils.getAsyncManager(request);
        service.subscribe(IP, asyncManager);

        var interceptor = asyncManager.getDeferredResultInterceptor(service);
        var webRequest = new ServletWebRequest(request);
        var result = new DeferredResult<>();
        interceptor.handleError(webRequest, result, new IOException("Disconnected while writing the first event"));
        assertEquals(0, service.activeConnections());
        assertEquals(0, service.activeConnectionsForIp(IP));

        subscribe(service, IP);
        interceptor.afterCompletion(webRequest, result);
        assertEquals(1, service.activeConnections());
        assertEquals(1, service.activeConnectionsForIp(IP));
    }

    @Test
    void releasesBothCountersWhenSubscriptionSetupThrows() {
        StreamServiceImpl service = spy(new StreamServiceImpl(1, 1));
        SseEmitter emitter = mock(SseEmitter.class);
        doReturn(emitter, new SseEmitter()).when(service).createEmitter();
        doThrow(new IllegalStateException()).when(emitter).onCompletion(any());

        assertThrows(IllegalStateException.class, () -> subscribe(service, IP));
        assertEquals(0, service.activeConnections());
        assertEquals(0, service.activeConnectionsForIp(IP));
        assertDoesNotThrow(() -> subscribe(service, IP));
    }
}
