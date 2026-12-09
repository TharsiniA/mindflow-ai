package com.mindflow.notes.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;

class StudyNoteContentNormalizerTest {

    @Test
    void repairsEscapedMarkdown() {
        assertEquals("## Network\nDescription\n\n### Concepts\n- Nodes",
                StudyNoteContentNormalizer.normalize(
                        "## Network\\nDescription\\n\\n### Concepts\\n- Nodes"));
    }

    @Test
    void preservesNormalMarkdown() {
        String content = "## Physics\n- Waves\n- Particles";
        assertEquals(content, StudyNoteContentNormalizer.normalize(content));
    }

    @Test
    void preservesCodeEscapes() {
        String content = "## Java\\n- Use `\\n` in strings\\n- Example";
        assertEquals(content, StudyNoteContentNormalizer.normalize(content));
    }

    @Test
    void preservesOrdinaryText() {
        String content = "A literal \\n is a newline escape.";
        assertEquals(content, StudyNoteContentNormalizer.normalize(content));
    }

    @Test
    void repairsEscapedWindowsLineEndings() {
        assertEquals("## Notes\n- One\n- Two",
                StudyNoteContentNormalizer.normalize("## Notes\\r\\n- One\\r\\n- Two"));
    }
}
