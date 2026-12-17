package com.scinar.horuseye.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * İstemci IP'sini çözer.
 * <p>
 * app.rate-limit.trust-forwarded=true ise X-Forwarded-For başlığı SAĞDAN okunur: her güvenilen proxy
 * (nginx, Caddy) kendinden önceki adresi listenin sonuna ekler; soldaki değerleri istemci serbestçe
 * yazabildiği için kullanılmaz. trusted-proxy-hops = istemci ile backend arasındaki güvenilen proxy
 * sayısıdır (yalnız nginx: 1, Caddy + nginx: 2). Başlıkta yeterli değer yoksa remoteAddr kullanılır.
 */
@Component
public class ClientIpResolver {

    private final boolean trustForwarded;
    private final int trustedProxyHops;

    public ClientIpResolver(boolean trustForwarded) {
        this(trustForwarded, 1);
    }

    @Autowired
    public ClientIpResolver(@Value("${app.rate-limit.trust-forwarded:false}") boolean trustForwarded,
                            @Value("${app.rate-limit.trusted-proxy-hops:1}") int trustedProxyHops) {
        this.trustForwarded = trustForwarded;
        this.trustedProxyHops = Math.max(1, trustedProxyHops);
    }

    public boolean isTrustForwarded() {
        return trustForwarded;
    }

    public String resolve(HttpServletRequest request) {
        if (trustForwarded) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                String[] parts = forwarded.split(",");
                int index = parts.length - trustedProxyHops;
                if (index >= 0) {
                    String candidate = parts[index].trim();
                    if (!candidate.isEmpty()) {
                        return candidate;
                    }
                }
            }
        }
        String remote = request.getRemoteAddr();
        return remote == null || remote.isBlank() ? "unknown" : remote;
    }
}
