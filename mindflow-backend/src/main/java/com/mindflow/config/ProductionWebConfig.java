package com.mindflow.config;

import java.time.Clock;
import java.security.Principal;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@Profile("prod")
public class ProductionWebConfig implements WebMvcConfigurer {
    private final AiRequestLimiter limiter;

    public ProductionWebConfig(@Value("${app.ai.requests-per-minute:5}") int limit) {
        this.limiter = new AiRequestLimiter(Clock.systemUTC(), limit, 10000);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request,
                    HttpServletResponse response, Object handler) throws Exception {
                Principal principal = request.getUserPrincipal();
                if (!"POST".equals(request.getMethod()) || principal == null) {
                    return true;
                }
                long retry = limiter.retryAfter(principal.getName());
                if (retry == 0) {
                    return true;
                }
                response.setStatus(429);
                response.setHeader("Retry-After", Long.toString(retry));
                response.setContentType("application/json");
                response.getWriter().write("{\"message\":\"AI request limit reached. Please try again shortly.\"}");
                return false;
            }
        }).addPathPatterns(
                "/api/ai/mindmaps/generate",
                "/api/ai/mindmaps/*/nodes/*/expand",
                "/api/notes/generate",
                "/api/notes/generate/from-node",
                "/api/quizzes/generate",
                "/api/study-tools/flashcards",
                "/api/study-tools/ask");
    }
}
