package com.mindflow.ai.provider;

public interface AiProvider {

    String getName();

    String generateJson(String prompt);
}