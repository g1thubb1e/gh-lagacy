package com.ssafy.githubble.global.filter;

import com.ssafy.githubble.domain.auth.jwt.JwtTokenProvider;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@RequiredArgsConstructor
public class AuthFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;

    private String getAuthentication(HttpServletRequest request){
        Cookie[] cookies = request.getCookies();
        if(cookies == null) return null;
        for (Cookie cookie : cookies) {
            if ("accessToken".equals(cookie.getName())) return cookie.getValue();
        }
        return null;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String normalizedUri = uri.startsWith("/api") ? uri.substring(4) : uri;

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        return normalizedUri.startsWith("/auth")
                || normalizedUri.startsWith("/swagger")
                || normalizedUri.startsWith("/v3/api-docs")
                || normalizedUri.startsWith("/actuator/prometheus");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String token = this.getAuthentication(request);
        if (token == null || !jwtTokenProvider.validateToken(token)) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }
        String userId = jwtTokenProvider.getContent(token);
        request.setAttribute("userId", userId);
        filterChain.doFilter(request, response);
    }
}
