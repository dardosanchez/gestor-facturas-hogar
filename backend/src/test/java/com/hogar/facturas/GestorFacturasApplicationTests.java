package com.hogar.facturas;

import com.hogar.facturas.model.EstadoBoleta;
import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.ReglaBimestral;
import com.hogar.facturas.model.Servicio;
import com.hogar.facturas.service.PdfProcessingService;
import com.hogar.facturas.service.PeriodoService;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GestorFacturasApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PeriodoService periodoService;

    @Autowired
    private PdfProcessingService pdfProcessingService;

    @Test
    void contextLoadsSinGeminiApiKey() throws Exception {
        mockMvc.perform(get("/api/boletas"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/estadisticas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evolucionUltimos6Meses.length()").value(6));
    }

    @Test
    void rutasAdminRequierenJwtYLoginFunciona() throws Exception {
        mockMvc.perform(get("/api/servicios"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin-test\",\"password\":\"pass-test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void reglasDeFrecuenciaYNombreSanitizado() {
        Servicio bimestralPares = new Servicio();
        bimestralPares.setFrecuencia(FrecuenciaServicio.BIMESTRAL);
        bimestralPares.setReglaBimestral(ReglaBimestral.PARES);
        bimestralPares.setFechaAlta(LocalDate.of(2026, 1, 1));

        assertThat(periodoService.determinarEstadoInicial(bimestralPares, 2026, 12))
                .contains(EstadoBoleta.PENDIENTE);
        assertThat(periodoService.determinarEstadoInicial(bimestralPares, 2026, 11))
                .contains(EstadoBoleta.NO_APLICA);

        Servicio patentePersonalizada = new Servicio();
        patentePersonalizada.setFrecuencia(FrecuenciaServicio.PERSONALIZADA);
        patentePersonalizada.setMesesAplicables("2,4,6,9,11,12");
        patentePersonalizada.setFechaAlta(LocalDate.of(2026, 1, 1));

        assertThat(periodoService.determinarEstadoInicial(patentePersonalizada, 2026, 1))
                .contains(EstadoBoleta.NO_APLICA);
        assertThat(periodoService.determinarEstadoInicial(patentePersonalizada, 2026, 2))
                .contains(EstadoBoleta.PENDIENTE);
        assertThat(periodoService.determinarEstadoInicial(patentePersonalizada, 2026, 8))
                .contains(EstadoBoleta.NO_APLICA);
        assertThat(periodoService.determinarEstadoInicial(patentePersonalizada, 2026, 9))
                .contains(EstadoBoleta.PENDIENTE);
        assertThat(periodoService.determinarEstadoInicial(patentePersonalizada, 2026, 11))
                .contains(EstadoBoleta.PENDIENTE);
        assertThat(periodoService.determinarEstadoInicial(patentePersonalizada, 2026, 12))
                .contains(EstadoBoleta.PENDIENTE);

        assertThat(pdfProcessingService.sanitizarNombreServicio("Luz - EPE"))
                .isEqualTo("Luz_EPE");
        assertThat(pdfProcessingService.sanitizarNombreServicio("Teléfono / Internet (Hogar)"))
                .isEqualTo("Telefono_Internet_Hogar");
    }

    @Test
    void convierteImagenAPdfYUnificaFrenteYDorso() throws Exception {
        byte[] pngBytes = crearImagenPrueba();
        MockMultipartFile facturaImg = new MockMultipartFile("file", "factura.png", "image/png", pngBytes);
        MockMultipartFile comprobanteImg = new MockMultipartFile("file", "comp.png", "image/png", pngBytes);

        String rutaFactura = pdfProcessingService.guardarComoPdf(facturaImg, 2026, 12, "Luz - EPE", "Factura");
        String rutaComprobante = pdfProcessingService.guardarComoPdf(comprobanteImg, 2026, 12, "Luz - EPE", "Comprobante");
        String rutaUnificado = pdfProcessingService.generarUnificadoSiCorresponde(2026, 12, "Luz - EPE", rutaFactura, rutaComprobante);

        assertThat(rutaFactura).isEqualTo("2026/12/Luz_EPE_Factura.pdf");
        assertThat(rutaUnificado).isEqualTo("2026/12/Luz_EPE_FrenteYDorso.pdf");

        Path unificadoPath = pdfProcessingService.resolverRutaSegura(rutaUnificado);
        try (PDDocument doc = Loader.loadPDF(unificadoPath.toFile())) {
            assertThat(doc.getNumberOfPages()).isEqualTo(2);
        }
    }

    private byte[] crearImagenPrueba() throws Exception {
        BufferedImage img = new BufferedImage(200, 120, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 200, 120);
        g.setColor(Color.DARK_GRAY);
        g.drawString("Factura Test", 20, 60);
        g.dispose();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }
}
