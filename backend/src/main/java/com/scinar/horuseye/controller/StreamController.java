package com.scinar.horuseye.controller;

import com.scinar.horuseye.config.ClientIpResolver;
import com.scinar.horuseye.service.impl.StreamServiceImpl;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.async.WebAsyncUtils;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/stream")
@RequiredArgsConstructor
public class StreamController {

    private final ClientIpResolver ipResolver;
    private final StreamServiceImpl streamService;

    @GetMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe(HttpServletRequest request) {
        return streamService.subscribe(ipResolver.resolve(request), WebAsyncUtils.getAsyncManager(request));
    }
}
