
package com.college.attendance.security;

import com.college.attendance.model.ApprovalStatus;
import com.college.attendance.model.Role;
import com.college.attendance.model.User;
import com.college.attendance.repo.UserRepository;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

public class JwtFilter extends OncePerRequestFilter {

    private static final String COOKIE_NAME = "accessToken";

    private final JwtService jwt;
    private final UserRepository users;

    public JwtFilter(JwtService jwt, UserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest req,
            HttpServletResponse res,
            FilterChain chain
    ) throws ServletException, IOException {

        String token = null;

        // STEP 1: Extract JWT from cookie
        Cookie[] cookies = req.getCookies();

        if (cookies != null) {
            for (Cookie cookie : cookies) {

                if (COOKIE_NAME.equals(cookie.getName())) {
                    token = cookie.getValue();
                    break;
                }
            }
        }

        System.out.println("\n========== JWT DEBUG START ==========");
        System.out.println("[JWT DEBUG] Request: " + req.getRequestURI());
        System.out.println("[JWT DEBUG] Cookie found: " + (token != null));

        // STEP 2: Check token availability
        if (token == null || token.isBlank()) {

            System.out.println("[JWT DEBUG] No JWT token found.");

            chain.doFilter(req, res);
            return;
        }

        try {

            // STEP 3: Validate JWT signature and expiry
            Claims claims = jwt.parse(token);

            String username = claims.getSubject();

            System.out.println("[JWT DEBUG] Token validated successfully.");
            System.out.println("[JWT DEBUG] Subject: " + username);

            // STEP 4: Find user in database
            Optional<User> userOptional =
                    users.findByUsername(username);

            System.out.println(
                    "[JWT DEBUG] User exists: "
                    + userOptional.isPresent()
            );

            if (userOptional.isEmpty()) {

                System.out.println("[JWT DEBUG] User not found in database.");

            } else {

                User user = userOptional.get();

                // STEP 5: Check user status
                boolean active = user.isActive();

                boolean approved =
                        user.getRole() == Role.ADMIN
                        || user.getApprovalStatus()
                                == ApprovalStatus.APPROVED;

                System.out.println(
                        "[JWT DEBUG] Role: " + user.getRole()
                );

                System.out.println(
                        "[JWT DEBUG] Active: " + active
                );

                System.out.println(
                        "[JWT DEBUG] Approved: " + approved
                );

                // STEP 6: Authenticate user
                if (active && approved) {

                    var authentication =
                            new UsernamePasswordAuthenticationToken(
                                    user.getUsername(),
                                    null,
                                    List.of(
                                            new SimpleGrantedAuthority(
                                                    "ROLE_" + user.getRole().name()
                                            )
                                    )
                            );

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);

                    System.out.println(
                            "[JWT DEBUG] Authentication successful."
                    );

                } else {

                    SecurityContextHolder.clearContext();

                    System.out.println(
                            "[JWT DEBUG] Authentication rejected."
                    );
                }
            }

        } catch (JwtException | IllegalArgumentException ex) {

            SecurityContextHolder.clearContext();

            System.out.println(
                    "[JWT DEBUG] JWT validation failed: "
                    + ex.getClass().getSimpleName()
                    + " - " + ex.getMessage()
            );
        }

        System.out.println("========== JWT DEBUG END ==========\n");

        // STEP 7: Continue filter chain
        var auth = SecurityContextHolder.getContext().getAuthentication();

System.out.println("========== SECURITY CONTEXT CHECK ==========");

System.out.println("Authentication: " + auth);

System.out.println(
    "Authenticated: " +
    (auth != null && auth.isAuthenticated())
);

System.out.println(
    "Authorities: " +
    (auth != null ? auth.getAuthorities() : "NULL")
);

System.out.println("============================================");
        try {
    chain.doFilter(req, res);
} catch (Exception ex) {

    System.out.println("===== ORIGINAL REQUEST ERROR =====");

    System.out.println("Request URI: " + req.getRequestURI());

    ex.printStackTrace();

    System.out.println("==================================");

    throw new ServletException(ex);
}
    }
}
