package com.hogar.facturas.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.Map;

/**
 * Desactiva la autoconfiguración de Spring AI Google GenAI cuando GEMINI_API_KEY está vacía,
 * evitando que la aplicación falle al arrancar sin clave de IA configurada.
 */
public class GeminiAutoConfigEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String apiKey = environment.getProperty("spring.ai.google.genai.api-key");
        String projectId = environment.getProperty("spring.ai.google.genai.project-id");

        boolean sinApiKey = apiKey == null || apiKey.isBlank();
        boolean sinProjectId = projectId == null || projectId.isBlank();

        if (sinApiKey && sinProjectId) {
            environment.getPropertySources().addFirst(
                    new MapPropertySource(
                            "geminiDisabledFallback",
                            Map.of("spring.ai.model.chat", "none")
                    )
            );
        }
    }
}
