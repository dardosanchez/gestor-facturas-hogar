package com.hogar.facturas.service;

import com.hogar.facturas.dto.DatosFacturaDto;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;
import java.util.Optional;

@Service
public class GeminiExtractorService {

    private static final Logger log = LoggerFactory.getLogger(GeminiExtractorService.class);
    private static final int MIN_TEXT_LENGTH = 50;

    private static final String INSTRUCCIONES_EXTRACCION = """
            Analiza la siguiente factura de servicio del hogar en Argentina y extrae únicamente:
            - monto: total a pagar como número decimal (ej: 45200.50). Si no se encuentra, null.
            - fechaVencimiento: fecha del primer vencimiento en formato ISO YYYY-MM-DD. Si no se encuentra, null.
            - consumoDetalle: detalle breve de consumo si aparece en la factura (ej: "340 kWh", "45 m3", "Plan 300 Mbps"). Si no aplica o no aparece, null.
            Responde estrictamente con los datos solicitados.
            """;

    private final ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;
    private final String geminiApiKey;

    public GeminiExtractorService(
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            @Value("${app.gemini.api-key:}") String geminiApiKey
    ) {
        this.chatClientBuilderProvider = chatClientBuilderProvider;
        this.geminiApiKey = geminiApiKey;
    }

    public boolean estaHabilitado() {
        return geminiApiKey != null && !geminiApiKey.isBlank()
                && chatClientBuilderProvider.getIfAvailable() != null;
    }

    public Optional<DatosFacturaDto> extraerDatosFactura(Path pdfPath) {
        if (!estaHabilitado()) {
            log.info("Extracción con IA omitida: GEMINI_API_KEY no configurada.");
            return Optional.empty();
        }

        try {
            ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
            if (builder == null) {
                return Optional.empty();
            }
            ChatClient chatClient = builder.build();

            try (PDDocument document = Loader.loadPDF(pdfPath.toFile())) {
                PDFTextStripper stripper = new PDFTextStripper();
                stripper.setStartPage(1);
                stripper.setEndPage(Math.min(2, document.getNumberOfPages()));
                String texto = stripper.getText(document);

                if (texto != null && texto.trim().length() > MIN_TEXT_LENGTH) {
                    String textoRecortado = texto.length() > 12000 ? texto.substring(0, 12000) : texto;
                    DatosFacturaDto datos = chatClient.prompt()
                            .user(INSTRUCCIONES_EXTRACCION + "\n\nContenido de la factura:\n" + textoRecortado)
                            .call()
                            .entity(DatosFacturaDto.class);
                    return Optional.ofNullable(datos);
                }

                if (document.getNumberOfPages() > 0) {
                    PDFRenderer renderer = new PDFRenderer(document);
                    BufferedImage paginaImagen = renderer.renderImageWithDPI(0, 150);
                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    ImageIO.write(paginaImagen, "png", baos);
                    ByteArrayResource imageResource = new ByteArrayResource(baos.toByteArray());

                    DatosFacturaDto datos = chatClient.prompt()
                            .user(u -> u.text(INSTRUCCIONES_EXTRACCION)
                                    .media(MimeTypeUtils.IMAGE_PNG, imageResource))
                            .call()
                            .entity(DatosFacturaDto.class);
                    return Optional.ofNullable(datos);
                }
            }
        } catch (Exception ex) {
            log.warn("No se pudieron extraer datos con Gemini para {}: {}", pdfPath.getFileName(), ex.getMessage());
        }

        return Optional.empty();
    }
}
