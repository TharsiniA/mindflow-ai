package com.mindflow.notes.service;

/** Repairs recognizable, double-escaped Markdown notes conservatively. */
final class StudyNoteContentNormalizer {

    private StudyNoteContentNormalizer() {
    }

    static String normalize(String content) {
        // Preserve ordinary Markdown and potentially intentional code escapes.
        if (content == null || content.contains("\n") || content.contains("\r")
                || content.contains("`") || content.contains("\\\\")) {
            return content;
        }

        // Only repair single-line content with multiple escaped breaks and
        // recognizable Markdown section or list boundaries.
        String candidate = content.replace("\\r\\n", "\\n");
        int first = candidate.indexOf("\\n");
        if (first < 0 || candidate.indexOf("\\n", first + 2) < 0
                || !(candidate.contains("\\n#") || candidate.contains("\\n- "))) {
            return content;
        }

        return candidate.replace("\\n", "\n");
    }
}
