-- Indexes for owner-scoped lists, graph retrieval and quiz history.
CREATE INDEX idx_maps_user_updated ON mind_maps (user_id, updated_at DESC);
CREATE INDEX idx_nodes_map ON mind_map_nodes (mind_map_id);
CREATE INDEX idx_edges_map ON mind_map_edges (mind_map_id);
CREATE INDEX idx_edges_source ON mind_map_edges (source_node_id);
CREATE INDEX idx_edges_target ON mind_map_edges (target_node_id);
CREATE INDEX idx_notes_user_updated ON study_notes (user_id, updated_at DESC);
CREATE INDEX idx_notes_user_node_updated ON study_notes (user_id, node_id, updated_at DESC);
CREATE INDEX idx_notes_node ON study_notes (node_id);
CREATE INDEX idx_quizzes_user_created ON quizzes (user_id, created_at DESC);
CREATE INDEX idx_quizzes_map ON quizzes (mind_map_id);
CREATE INDEX idx_quizzes_node ON quizzes (node_id);
CREATE INDEX idx_attempts_user_submitted ON quiz_attempts (user_id, submitted_at DESC);
CREATE INDEX idx_attempts_quiz_user_submitted ON quiz_attempts (quiz_id, user_id, submitted_at DESC);
CREATE INDEX idx_answers_question ON quiz_attempt_answers (question_id);
CREATE INDEX idx_answers_option ON quiz_attempt_answers (selected_option_id);
