package com.mindflow.quiz.service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.time.LocalDateTime;

import com.mindflow.quiz.repository.QuizQuestionRepository;

import com.mindflow.quiz.dto.SubmitQuizRequest;
import com.mindflow.quiz.dto.QuizResultResponse;
import com.mindflow.quiz.entity.QuizAttempt;
import com.mindflow.quiz.entity.QuizAttemptAnswer;
import com.mindflow.quiz.repository.QuizAttemptRepository;
import com.mindflow.quiz.repository.QuizAttemptAnswerRepository;
import com.mindflow.quiz.repository.QuizOptionRepository;



import com.mindflow.quiz.dto.QuizResponse;
import com.mindflow.quiz.dto.QuizQuestionResponse;
import com.mindflow.quiz.dto.QuizOptionResponse;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiSchemas;
import com.mindflow.ai.service.AiGenerationService;
import com.mindflow.mindmap.entity.MindMap;
import com.mindflow.mindmap.entity.MindMapNode;
import com.mindflow.mindmap.repository.MindMapRepository;
import com.mindflow.quiz.dto.GeneratedQuiz;
import com.mindflow.quiz.dto.GenerateQuizRequest;
import com.mindflow.quiz.entity.Quiz;
import com.mindflow.quiz.entity.QuizOption;
import com.mindflow.quiz.entity.QuizQuestion;
import com.mindflow.quiz.repository.QuizRepository;
import com.mindflow.user.User;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class QuizService {

    private final QuizQuestionRepository quizQuestionRepository;
    private final AiGenerationService aiGenerationService;
    private final QuizPromptBuilder promptBuilder;
    private final QuizGenerationValidator validator;
    private final MindMapRepository mindMapRepository;
    private final QuizRepository quizRepository;
    private final ObjectMapper objectMapper;
    private final QuizAttemptRepository quizAttemptRepository;
    private final QuizAttemptAnswerRepository quizAttemptAnswerRepository;
    private final QuizOptionRepository quizOptionRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public QuizService(
        QuizQuestionRepository quizQuestionRepository,
        AiGenerationService aiGenerationService,
                QuizPromptBuilder promptBuilder,
                QuizGenerationValidator validator,
                MindMapRepository mindMapRepository,
                QuizRepository quizRepository,
                ObjectMapper objectMapper,
                QuizAttemptRepository quizAttemptRepository,
                QuizAttemptAnswerRepository quizAttemptAnswerRepository,
                QuizOptionRepository quizOptionRepository) {

        this.quizQuestionRepository = quizQuestionRepository;
        this.aiGenerationService = aiGenerationService;
        this.promptBuilder = promptBuilder;
        this.validator = validator;
        this.mindMapRepository = mindMapRepository;
        this.quizRepository = quizRepository;
        this.objectMapper = objectMapper;
        this.quizAttemptRepository = quizAttemptRepository;
        this.quizAttemptAnswerRepository = quizAttemptAnswerRepository;
        this.quizOptionRepository = quizOptionRepository;
    }

    @Transactional
    public QuizResponse generateQuiz(GenerateQuizRequest request, User user) {

        validateRequest(request);

        String topic;
        String sourceContent;
        MindMap mindMap = null;
        MindMapNode selectedNode = null;
        Quiz.SourceType sourceType;

        // Case 1: Topic-based quiz
        if (request.getMindMapId() == null
                && request.getNodeId() == null) {

            topic = request.getTopic().trim();
            sourceContent = null;
            sourceType = Quiz.SourceType.TOPIC;

        } else {

            // Case 2: MindMap-based quiz
            if (request.getMindMapId() != null) {

                mindMap = mindMapRepository
                        .findByIdAndUserId(
                                request.getMindMapId(),
                                user.getId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Mind map not found"));

            }

            // Case 3: Specific node-based quiz
            if (request.getNodeId() != null) {

                selectedNode = entityManager.find(
                        MindMapNode.class,
                        request.getNodeId());

                if (selectedNode == null) {
                    throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Node not found");
                                }

                if (!selectedNode.getMindMap()
                                .getUser().getId().equals(user.getId())) {
                        throw new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Node not found");
                        }

                if (mindMap != null
                        && !selectedNode.getMindMap()
                        .getId().equals(mindMap.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Node does not belong to the selected mind map");
                }

                mindMap = selectedNode.getMindMap();
            }

            if (mindMap == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mind map or node is required");
            }

            topic = selectedNode != null
                    ? selectedNode.getLabel()
                    : mindMap.getTitle();

            sourceContent = buildSourceContent(
                    mindMap,
                    selectedNode);

            sourceType = Quiz.SourceType.MIND_MAP;
        }

        // Build AI prompt
        String prompt = promptBuilder.buildPrompt(
                topic,
                sourceContent,
                request.getDifficulty(),
                request.getNumberOfQuestions());

        // Generate quiz using Groq
        String generatedJson = aiGenerationService.generateJson(
                prompt,
                AiSchemas.QUIZ);

        // Convert JSON into Java DTO
        GeneratedQuiz generatedQuiz;

        try {
            generatedQuiz = objectMapper.readValue(
                    generatedJson,
                    GeneratedQuiz.class);
        } catch (JsonProcessingException exception) {
            throw new AiGenerationException(
                    "Unable to parse generated quiz JSON");
        }

        // Validate generated questions and options
        validator.validate(
                generatedQuiz,
                request.getNumberOfQuestions());

        // Create Quiz entity
        Quiz quiz = new Quiz();
        quiz.setUser(user);
        quiz.setMindMap(mindMap);
        quiz.setNode(selectedNode);
        quiz.setTitle(generatedQuiz.getTitle());
        quiz.setDescription(generatedQuiz.getDescription());
        quiz.setSourceType(sourceType);
        quiz.setDifficulty(request.getDifficulty());
        quiz.setTotalQuestions(
                generatedQuiz.getQuestions().size());

        // Save quiz
        quizRepository.save(quiz);

        // Assign correct-answer positions independently of the AI's ordering.
        // Each randomized group of four uses A, B, C and D once, while the
        // remaining distractors are shuffled. This prevents an all-A quiz.
        List<Integer> correctPositions = new ArrayList<>();
        for (int i = 0; i < generatedQuiz.getQuestions().size(); i++) {
            if (i % 4 == 0) {
                List<Integer> group = new ArrayList<>(List.of(0, 1, 2, 3));
                Collections.shuffle(group);
                correctPositions.addAll(group);
            }
        }

        // Save questions and options
        for (int i = 0;
             i < generatedQuiz.getQuestions().size();
             i++) {

            GeneratedQuiz.GeneratedQuestion generatedQuestion =
                    generatedQuiz.getQuestions().get(i);

            QuizQuestion question = new QuizQuestion();
            question.setQuiz(quiz);
            question.setQuestionText(
                    generatedQuestion.getQuestionText());
            question.setQuestionOrder(i + 1);

            // The validator has already confirmed exactly one correct answer.
            List<GeneratedQuiz.GeneratedOption> ordered =
                    new ArrayList<>(generatedQuestion.getOptions());
            GeneratedQuiz.GeneratedOption correct = ordered.stream()
                    .filter(GeneratedQuiz.GeneratedOption::isCorrect)
                    .findFirst().orElseThrow();
            ordered.remove(correct);
            Collections.shuffle(ordered);
            ordered.add(correctPositions.get(i), correct);

            for (int j = 0; j < ordered.size(); j++) {
                GeneratedQuiz.GeneratedOption generatedOption = ordered.get(j);
                QuizOption option = new QuizOption();
                option.setQuestion(question);
                option.setOptionLabel(String.valueOf((char) ('A' + j)));
                option.setOptionText(generatedOption.getOptionText());
                option.setCorrect(generatedOption.isCorrect());
                question.getOptions().add(option);
            }

            quizQuestionRepository.save(question);
        }

        // Save questions and their options through cascade
        Quiz savedQuiz = quiz;

        List<QuizQuestionResponse> questionResponses =
                quizQuestionRepository
                        .findAllByQuizIdOrderByQuestionOrderAsc(savedQuiz.getId())
                        .stream()
                        .map(question -> {
                        List<QuizOptionResponse> optionResponses =
                                question.getOptions()
                                        .stream()
                                        .map(option -> new QuizOptionResponse(
                                                option.getId(),
                                                option.getOptionLabel(),
                                                option.getOptionText()
                                        ))
                                        .toList();

                        return new QuizQuestionResponse(
                                question.getId(),
                                question.getQuestionText(),
                                question.getQuestionOrder(),
                                optionResponses
                        );
                        })
                        .toList();

        return new QuizResponse(
                savedQuiz.getId(),
                savedQuiz.getTitle(),
                savedQuiz.getDescription(),
                savedQuiz.getSourceType(),
                savedQuiz.getDifficulty(),
                savedQuiz.getTotalQuestions(),
                savedQuiz.getCreatedAt(),
                questionResponses
        );
    }

    private String buildSourceContent(
            MindMap mindMap,
            MindMapNode selectedNode) {

        if (selectedNode != null) {
            return "Selected mind map node: "
                    + selectedNode.getLabel();
        }

        List<MindMapNode> nodes = entityManager
                .createQuery(
                        "SELECT n FROM MindMapNode n "
                                + "WHERE n.mindMap.id = :mindMapId "
                                + "ORDER BY n.id",
                        MindMapNode.class)
                .setParameter("mindMapId", mindMap.getId())
                .getResultList();

        StringBuilder content = new StringBuilder();

        content.append("Mind map title: ")
                .append(mindMap.getTitle())
                .append("\n");

        if (mindMap.getDescription() != null) {
            content.append("Description: ")
                    .append(mindMap.getDescription())
                    .append("\n");
        }

        content.append("Mind map concepts:\n");

        for (MindMapNode node : nodes) {
            content.append("- ")
                    .append(node.getLabel())
                    .append("\n");
        }

        return content.toString();
    }

    private void validateRequest(GenerateQuizRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                    "Quiz request is required");
        }

        if (request.getDifficulty() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                    "Difficulty is required");
        }

        if (request.getNumberOfQuestions() == null
                || !List.of(5, 10, 15, 20)
                .contains(request.getNumberOfQuestions())) {
            throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                    "Question count must be 5, 10, 15 or 20");
        }

        if (request.getMindMapId() == null
                && request.getNodeId() == null
                && (request.getTopic() == null
                || request.getTopic().isBlank())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                    "Topic is required for topic-based quizzes");
        }

        if ((request.getMindMapId() != null
                || request.getNodeId() != null)
                && request.getTopic() != null
                && !request.getTopic().isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                    "Provide either a topic or a mind map/node, not both");
        }
    }
        @Transactional(readOnly = true)
        public List<QuizResponse> getQuizzes(User user) {

        List<Quiz> quizzes = quizRepository
                .findAllByUserIdOrderByCreatedAtDesc(user.getId());

        return quizzes.stream()
                .map(quiz -> {

                        List<QuizQuestion> questions = quizQuestionRepository
                                .findAllByQuizIdOrderByQuestionOrderAsc(quiz.getId());

                        List<QuizQuestionResponse> questionResponses = questions.stream()
                                .map(question -> {

                                List<QuizOptionResponse> optionResponses =
                                        question.getOptions().stream()
                                                .map(option -> new QuizOptionResponse(
                                                        option.getId(),
                                                        option.getOptionLabel(),
                                                        option.getOptionText()
                                                ))
                                                .toList();

                                return new QuizQuestionResponse(
                                        question.getId(),
                                        question.getQuestionText(),
                                        question.getQuestionOrder(),
                                        optionResponses
                                );
                                })
                                .toList();

                        return new QuizResponse(
                                quiz.getId(),
                                quiz.getTitle(),
                                quiz.getDescription(),
                                quiz.getSourceType(),
                                quiz.getDifficulty(),
                                quiz.getTotalQuestions(),
                                quiz.getCreatedAt(),
                                questionResponses
                        );
                })
                .toList();
        }
        @Transactional(readOnly = true)
        public QuizResponse getQuizById(Long quizId, User user) {

                Quiz quiz = quizRepository
                        .findByIdAndUserId(quizId, user.getId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Quiz not found"));
                List<QuizQuestion> questions = quizQuestionRepository
                        .findAllByQuizIdOrderByQuestionOrderAsc(quiz.getId());

                List<QuizQuestionResponse> questionResponses = questions.stream()
                        .map(question -> {

                                List<QuizOptionResponse> optionResponses =
                                        question.getOptions().stream()
                                                .map(option -> new QuizOptionResponse(
                                                        option.getId(),
                                                        option.getOptionLabel(),
                                                        option.getOptionText()
                                                ))
                                                .toList();

                                return new QuizQuestionResponse(
                                        question.getId(),
                                        question.getQuestionText(),
                                        question.getQuestionOrder(),
                                        optionResponses
                                );
                        })
                        .toList();

                return new QuizResponse(
                        quiz.getId(),
                        quiz.getTitle(),
                        quiz.getDescription(),
                        quiz.getSourceType(),
                        quiz.getDifficulty(),
                        quiz.getTotalQuestions(),
                        quiz.getCreatedAt(),
                        questionResponses
                );
        }

        @Transactional
        public QuizResultResponse submitQuiz(
                Long quizId,
                SubmitQuizRequest request,
                User user) {

        Quiz quiz = quizRepository.findByIdAndUserId(quizId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Quiz not found"));

        List<QuizQuestion> questions =
                quizQuestionRepository.findAllByQuizIdOrderByQuestionOrderAsc(quizId);

        if (questions.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This quiz has no questions");
        }

        if (request == null
                || request.getAnswers() == null
                || request.getAnswers().size() != questions.size()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please answer every question exactly once");
        }

        Map<Long, QuizQuestion> questionsById = questions.stream()
                .collect(Collectors.toMap(
                        QuizQuestion::getId,
                        question -> question
                ));

        Map<Long, List<QuizOption>> optionsByQuestionId =
                quizOptionRepository.findAllByQuestion_IdIn(
                        questions.stream()
                                .map(QuizQuestion::getId)
                                .toList()
                ).stream()
                .collect(Collectors.groupingBy(
                        option -> option.getQuestion().getId()
                ));

        Set<Long> answeredQuestionIds = new HashSet<>();

        int score = 0;

        List<QuizAttemptAnswer> attemptAnswers = new ArrayList<>();
        List<QuizResultResponse.AnswerResult> results = new ArrayList<>();

        // Validate answers and calculate score BEFORE saving the attempt
        for (SubmitQuizRequest.AnswerRequest answer : request.getAnswers()) {

                if (answer == null
                        || answer.getQuestionId() == null
                        || answer.getSelectedOptionId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Question and selected option are required");
                }

                if (!answeredQuestionIds.add(answer.getQuestionId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate question answer");
                }

                QuizQuestion question = questionsById.get(answer.getQuestionId());

                if (question == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid question submitted");
                }

                QuizOption selectedOption = quizOptionRepository
                        .findByIdAndQuestionId(
                                answer.getSelectedOptionId(),
                                question.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Invalid option"));

                List<QuizOption> options =
                        optionsByQuestionId.getOrDefault(
                                question.getId(),
                                List.of()
                        );

                QuizOption correctOption = options.stream()
                        .filter(QuizOption::isCorrect)
                        .findFirst()
                        .orElseThrow(() ->
                                new IllegalStateException("Correct option not found"));

                boolean isCorrect = selectedOption.isCorrect();

                if (isCorrect) {
                score++;
                }

                // Prepare answer record; do not save it yet
                QuizAttemptAnswer attemptAnswer = new QuizAttemptAnswer();
                attemptAnswer.setQuestion(question);
                attemptAnswer.setSelectedOption(selectedOption);
                attemptAnswer.setCorrect(isCorrect);

                attemptAnswers.add(attemptAnswer);

                // Prepare result response
                QuizResultResponse.AnswerResult result =
                        new QuizResultResponse.AnswerResult();

                result.setQuestionId(question.getId());
                result.setQuestionText(question.getQuestionText());
                result.setSelectedOptionId(selectedOption.getId());
                result.setSelectedOptionText(selectedOption.getOptionText());
                result.setCorrectOptionId(correctOption.getId());
                result.setCorrectOptionText(correctOption.getOptionText());
                result.setCorrect(isCorrect);

                results.add(result);
        }

        // Ensure every quiz question was answered
        Set<Long> actualQuestionIds = questions.stream()
                .map(QuizQuestion::getId)
                .collect(Collectors.toSet());

        if (!answeredQuestionIds.equals(actualQuestionIds)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please answer every question exactly once");
        }

        // Create a completed attempt
        QuizAttempt attempt = new QuizAttempt();
        attempt.setQuiz(quiz);
        attempt.setUser(user);
        attempt.setTotalQuestions(questions.size());
        attempt.setScore(score);
        attempt.setSubmittedAt(LocalDateTime.now());

        // Save the completed attempt only once
        attempt = quizAttemptRepository.save(attempt);

        // Save answers after the attempt has been persisted
        for (QuizAttemptAnswer attemptAnswer : attemptAnswers) {
                attemptAnswer.setAttempt(attempt);
                quizAttemptAnswerRepository.save(attemptAnswer);
        }

        double percentage = (score * 100.0) / questions.size();

        QuizResultResponse response = new QuizResultResponse();
        response.setAttemptId(attempt.getId());
        response.setQuizId(quiz.getId());
        response.setScore(score);
        response.setTotalQuestions(questions.size());
        response.setPercentage(percentage);
        response.setSubmittedAt(attempt.getSubmittedAt());
        response.setAnswers(results);

        return response;
        }

        @Transactional(readOnly = true)
        public List<QuizResultResponse> getQuizAttempts(
                Long quizId,
                User user) {

        Quiz quiz = quizRepository
                .findByIdAndUserId(quizId, user.getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Quiz not found"));

        List<QuizAttempt> attempts =
                quizAttemptRepository
                        .findAllByQuizIdAndUserIdAndSubmittedAtIsNotNullOrderBySubmittedAtDesc(
                                quiz.getId(),
                                user.getId());

        return attempts.stream()
                .map(this::buildQuizResultResponse)
                .toList();
        }

        @Transactional(readOnly = true)
        public QuizResultResponse getAttemptResult(
                Long attemptId,
                User user) {

        QuizAttempt attempt = quizAttemptRepository
                .findByIdAndUserId(attemptId, user.getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Attempt not found"));

        // Prevent viewing results before submitting the quiz
        if (attempt.getSubmittedAt() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This quiz attempt has not been submitted yet");
        }

        return buildQuizResultResponse(attempt);
        }

        private QuizResultResponse buildQuizResultResponse(QuizAttempt attempt) {

                List<QuizAttemptAnswer> attemptAnswers =
                        quizAttemptAnswerRepository.findAllByAttemptId(attempt.getId());

                List<QuizResultResponse.AnswerResult> results = new ArrayList<>();

                for (QuizAttemptAnswer attemptAnswer : attemptAnswers) {

                        QuizQuestion question = attemptAnswer.getQuestion();
                        QuizOption selectedOption = attemptAnswer.getSelectedOption();

                        QuizOption correctOption = quizOptionRepository
                                .findAllByQuestionId(question.getId())
                                .stream()
                                .filter(QuizOption::isCorrect)
                                .findFirst()
                                .orElseThrow(() ->
                                        new RuntimeException("Correct option not found"));

                        QuizResultResponse.AnswerResult result =
                                new QuizResultResponse.AnswerResult();

                        result.setQuestionId(question.getId());
                        result.setQuestionText(question.getQuestionText());

                        if (selectedOption != null) {
                        result.setSelectedOptionId(selectedOption.getId());
                        result.setSelectedOptionText(selectedOption.getOptionText());
                        }

                        result.setCorrectOptionId(correctOption.getId());
                        result.setCorrectOptionText(correctOption.getOptionText());
                        result.setCorrect(attemptAnswer.isCorrect());

                        results.add(result);
                }

                double percentage = attempt.getTotalQuestions() == 0
                        ? 0.0
                        : (attempt.getScore() * 100.0) / attempt.getTotalQuestions();

                QuizResultResponse response = new QuizResultResponse();

                response.setAttemptId(attempt.getId());
                response.setQuizId(attempt.getQuiz().getId());
                response.setScore(attempt.getScore());
                response.setTotalQuestions(attempt.getTotalQuestions());
                response.setPercentage(percentage);
                response.setSubmittedAt(attempt.getSubmittedAt());
                response.setAnswers(results);

                return response;
        }
 }

