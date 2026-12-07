package com.mindflow.progress.dto;

import java.time.LocalDateTime;

public record RecentActivityResponse(

        Long referenceId,
        String activityType,
        String title,
        String description,
        LocalDateTime activityTime

) {
}