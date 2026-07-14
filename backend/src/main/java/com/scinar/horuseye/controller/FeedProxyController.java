package com.scinar.horuseye.controller;

import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.reactive.JdkClientHttpConnector;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * Server-side proxy for public feeds whose providers do not send permissive
 * CORS headers (OpenSky, GDELT). The browser cannot reach them directly so we
 * fetch from the backend instead. Responses are returned verbatim as JSON so
 * the existing frontend parsers keep working unchanged.
 */
@RestController
@RequestMapping("/api/v1/feeds")
public class FeedProxyController {

    private static final String OPENSKY_URL = "https://opensky-network.org/api/states/all";
    private static final String GDELT_URL = "https://api.gdeltproject.org/api/v1/gkg_geojson"
            + "?QUERY=MILITARY&TIMESPAN=1440&MAXROWS=250&OUTPUTFIELDS=name,url,domain,tone";
    private static final String WILDFIRES_URL = "https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=open&limit=200";
    private static final String STORMS_URL = "https://eonet.gsfc.nasa.gov/api/v3/events?category=severeStorms&status=open&limit=100";

    // Open-Meteo Air Quality API — free, no key, real-time AQI for major world cities
    // We batch multiple cities into one request using comma-separated lat/lng arrays
    private static final String AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
            + "?latitude=40.71,51.51,35.69,48.86,55.76,39.91,-33.87,19.43,28.61,-23.55,37.57,1.35,30.04,31.23,34.05"
            + "&longitude=-74.01,-0.13,139.69,2.35,37.62,116.40,151.21,-99.13,77.21,-46.63,126.98,103.82,31.24,121.47,-118.24"
            + "&current=european_aqi,pm10,pm2_5,nitrogen_dioxide,ozone"
            + "&timezone=auto";

    private final WebClient webClient;
    private final String allowedOrigin;

    public FeedProxyController(@Value("${app.cors.allowed-origin:http://localhost:4200}") String allowedOrigin) {
        this.allowedOrigin = allowedOrigin;
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();

        this.webClient = WebClient.builder()
                .clientConnector(new JdkClientHttpConnector(httpClient))
                .codecs(c -> c.defaultCodecs().maxInMemorySize(16 * 1024 * 1024))
                .build();
    }

    @GetMapping(value = "/aircraft", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> aircraft() {
        return ResponseEntity.ok()
                .header("Access-Control-Allow-Origin", allowedOrigin)
                .header("Cache-Control", "public, max-age=10")
                .body(fetch(OPENSKY_URL));
    }

    @GetMapping(value = "/gdelt", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> gdelt() {
        return ResponseEntity.ok()
                .header("Access-Control-Allow-Origin", allowedOrigin)
                .header("Cache-Control", "public, max-age=300")
                .body(fetch(GDELT_URL));
    }

    @GetMapping(value = "/wildfires", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> wildfires() {
        return ResponseEntity.ok()
                .header("Access-Control-Allow-Origin", allowedOrigin)
                .header("Cache-Control", "public, max-age=300")
                .body(fetch(WILDFIRES_URL));
    }

    @GetMapping(value = "/storms", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> storms() {
        return ResponseEntity.ok()
                .header("Access-Control-Allow-Origin", allowedOrigin)
                .header("Cache-Control", "public, max-age=300")
                .body(fetch(STORMS_URL));
    }

    @GetMapping(value = "/air-quality", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> airQuality() {
        return ResponseEntity.ok()
                .header("Access-Control-Allow-Origin", allowedOrigin)
                .header("Cache-Control", "public, max-age=600")
                .body(fetch(AIR_QUALITY_URL));
    }

    private String fetch(String url) {
        return webClient.get()
                .uri(java.net.URI.create(url))
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(20))
                .onErrorReturn("{\"error\":\"proxy fetch failed\"}")
                .block();
    }
}
