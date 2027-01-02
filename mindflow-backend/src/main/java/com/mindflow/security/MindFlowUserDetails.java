package com.mindflow.security;

import com.mindflow.user.User;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import java.util.List;

/** Password version survives credential erasure during authentication. */
public final class MindFlowUserDetails extends org.springframework.security.core.userdetails.User {
    private final long passwordVersion;

    public MindFlowUserDetails(User user) {
        super(user.getEmail(), user.getPassword(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        this.passwordVersion = user.getPasswordVersion();
    }

    public long getPasswordVersion() {
        return passwordVersion;
    }
}
