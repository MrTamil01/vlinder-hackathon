package com.vlinder.trustgrid.security;

import com.vlinder.trustgrid.user.CurrentUserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager manager;
    private final SecurityContextRepository contexts;
    private final CurrentUserService users;
    private final LoginThrottle throttle;

    public AuthController(AuthenticationManager manager, SecurityContextRepository contexts,
                          CurrentUserService users, LoginThrottle throttle) {
        this.manager = manager; this.contexts = contexts; this.users = users; this.throttle = throttle;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) { return Map.of("token", token.getToken()); }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request,
                                     HttpServletResponse response) {
        String email = body.email().trim().toLowerCase();
        String key = request.getRemoteAddr() + ":" + email;
        if (throttle.blocked(key)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many sign-in attempts. Try again later.");
        try {
            Authentication authentication = manager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(email, body.password()));
            request.getSession(true);
            request.changeSessionId();
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            contexts.saveContext(context, request, response);
            throttle.succeeded(key);
            return Map.of("user", users.publicView(users.require(authentication.getName())));
        } catch (BadCredentialsException ex) {
            throttle.failed(key);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        }
    }

    @GetMapping("/session")
    public Map<String, Object> session(Authentication authentication) {
        return Map.of("user", users.publicView(users.require(authentication.getName())));
    }

    @PostMapping("/logout")
    public Map<String, String> logout(Authentication authentication, HttpServletRequest request,
                                      HttpServletResponse response) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        response.addHeader("Set-Cookie", "JSESSIONID=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + (request.isSecure() ? "; Secure" : ""));
        return Map.of("status", "signed_out");
    }

    public record LoginRequest(@NotBlank @Email @Size(max = 190) String email,
                               @NotBlank @Size(min = 8, max = 200) String password) {}
}
