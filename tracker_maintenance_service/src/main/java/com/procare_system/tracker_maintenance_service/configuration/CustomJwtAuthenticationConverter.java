package com.procare_system.tracker_maintenance_service.configuration;

import com.procare_system.tracker_maintenance_service.entity.User;
import com.procare_system.tracker_maintenance_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
@Transactional
public class CustomJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository userRepository;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        // AWS Cognito stores the user's email in the "email" claim (or "username")
        String username = jwt.getClaimAsString("email");
        if (username == null) {
            username = jwt.getClaimAsString("username");
        }
        if (username == null) {
            username = jwt.getSubject();
        }

        List<GrantedAuthority> authorities = new ArrayList<>();

        if (username != null) {
            userRepository.findByUsername(username).ifPresent(user -> {
                if (!CollectionUtils.isEmpty(user.getRoles())) {
                    user.getRoles().forEach(role -> {
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + role.getName().name()));
                        if (!CollectionUtils.isEmpty(role.getPermissions())) {
                            role.getPermissions().forEach(permission -> authorities
                                    .add(new SimpleGrantedAuthority(permission.getName().name())));
                        }
                    });
                }
            });
        }

        return new JwtAuthenticationToken(jwt, authorities, username != null ? username : jwt.getSubject());
    }
}
