
package com.college.attendance.config;

import com.college.attendance.repo.UserRepository;
import com.college.attendance.security.JwtFilter;
import com.college.attendance.security.JwtService;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain chain(
            HttpSecurity http,
            JwtService jwt,
            UserRepository users
    ) throws Exception {

        http
            .csrf(csrf -> csrf.disable())

            .cors(Customizer.withDefaults())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                .requestMatchers(HttpMethod.OPTIONS, "/**")
                .permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers("/api/auth/**")
                .permitAll()

                .requestMatchers("/api/admin/**")
                .hasRole("ADMIN")

                .requestMatchers("/api/teacher/**")
                .hasRole("TEACHER")

                .requestMatchers("/api/student/**")
                .hasRole("STUDENT")

                .anyRequest()
                .authenticated()
            )

            .exceptionHandling(exception -> exception

                .authenticationEntryPoint((req, res, ex) -> {

                    Authentication authentication =
                        SecurityContextHolder
                            .getContext()
                            .getAuthentication();

                    System.out.println(
                        "\n===== AUTHENTICATION ENTRY POINT ====="
                    );

                    System.out.println(
                        "Request: " + req.getRequestURI()
                    );

                    System.out.println(
                        "Authentication: " + authentication
                    );

                    if (authentication != null) {

                        System.out.println(
                            "Authenticated: "
                            + authentication.isAuthenticated()
                        );

                        System.out.println(
                            "Authorities: "
                            + authentication.getAuthorities()
                        );

                    } else {

                        System.out.println(
                            "Authentication is NULL"
                        );
                    }

                    System.out.println(
                        "Exception: " + ex.getMessage()
                    );

                    System.out.println(
                        "======================================\n"
                    );

                    json(res, 401, "Unauthorized");
                })

                .accessDeniedHandler((req, res, ex) -> {

                    System.out.println(
                        "\n===== ACCESS DENIED ====="
                    );

                    System.out.println(
                        "Request: " + req.getRequestURI()
                    );

                    System.out.println(
                        "Exception: " + ex.getMessage()
                    );

                    Authentication authentication =
                        SecurityContextHolder
                            .getContext()
                            .getAuthentication();

                    if (authentication != null) {
                        System.out.println(
                            "Authorities: "
                            + authentication.getAuthorities()
                        );
                    }

                    System.out.println(
                        "=========================\n"
                    );

                    json(
                        res,
                        403,
                        "Forbidden: you do not have access to this resource"
                    );
                })
            )

            .addFilterBefore(
                new JwtFilter(jwt, users),
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    private static void json(
            HttpServletResponse res,
            int code,
            String msg
    ) throws IOException {

        res.setStatus(code);
        res.setContentType("application/json");

        res.getWriter().write(
            "{\"error\":\"" + msg + "\"}"
        );
    }

    @Bean
    public CorsConfigurationSource cors(
            @Value("${app.cors.origin}") String origin
    ) {

        CorsConfiguration config =
            new CorsConfiguration();

        config.setAllowedOrigins(
            List.of(origin)
        );

        config.setAllowedMethods(
            List.of(
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS"
            )
        );

        config.setAllowedHeaders(
            List.of("*")
        );

        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
            "/**",
            config
        );

        return source;
    }
}
