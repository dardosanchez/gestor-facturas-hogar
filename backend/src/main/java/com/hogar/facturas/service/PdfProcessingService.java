package com.hogar.facturas.service;

import com.hogar.facturas.exception.BadRequestException;
import com.hogar.facturas.exception.ResourceNotFoundException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.io.IOUtils;
import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class PdfProcessingService {

    private static final Logger log = LoggerFactory.getLogger(PdfProcessingService.class);
    private static final float A4_MARGIN_PT = 28f;
    private static final Set<String> EXTENSIONES_IMAGEN = Set.of("jpg", "jpeg", "png", "webp");

    private final Path basePath;

    public PdfProcessingService(@Value("${app.storage.base-path:/app/storage}") String basePathStr) {
        this.basePath = Paths.get(basePathStr).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.basePath);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo crear el directorio de almacenamiento: " + this.basePath, e);
        }
    }

    public String sanitizarNombreServicio(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            return "Servicio";
        }
        String sinTildes = Normalizer.normalize(nombre, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        String limpio = sinTildes
                .replaceAll("\\s*-\\s*", "_")
                .replaceAll("[^A-Za-z0-9_-]+", "_")
                .replaceAll("_+", "_")
                .replaceAll("^[_-]+|[_-]+$", "");
        return limpio.isBlank() ? "Servicio" : limpio;
    }

    public String guardarComoPdf(MultipartFile archivo, int anio, int mes, String nombreServicio, String sufijo) {
        if (archivo == null || archivo.isEmpty()) {
            throw new BadRequestException("El archivo está vacío.");
        }

        String extension = extraerExtension(archivo.getOriginalFilename(), archivo.getContentType());
        if (!"pdf".equals(extension) && !EXTENSIONES_IMAGEN.contains(extension)) {
            throw new BadRequestException("Formato no soportado. Suba un archivo PDF o imagen (JPG, PNG, WEBP).");
        }

        String mesDosDigitos = String.format("%02d", mes);
        String servicioSanitizado = sanitizarNombreServicio(nombreServicio);
        String nombreArchivo = servicioSanitizado + "_" + sufijo + ".pdf";
        String rutaRelativa = anio + "/" + mesDosDigitos + "/" + nombreArchivo;

        Path destino = resolverRutaSegura(rutaRelativa);
        try {
            Files.createDirectories(destino.getParent());
            byte[] bytes = archivo.getBytes();

            if ("pdf".equals(extension)) {
                validarPdf(bytes);
                Files.write(destino, bytes);
            } else {
                convertirImagenAPdfA4(bytes, destino);
            }
            return rutaRelativa;
        } catch (BadRequestException ex) {
            throw ex;
        } catch (IOException ex) {
            log.error("Error al guardar archivo PDF en {}", destino, ex);
            throw new IllegalStateException("No se pudo procesar ni guardar el archivo subido.", ex);
        }
    }

    public String generarUnificadoSiCorresponde(
            int anio,
            int mes,
            String nombreServicio,
            String rutaFactura,
            String rutaComprobante
    ) {
        if (rutaFactura == null || rutaFactura.isBlank() || rutaComprobante == null || rutaComprobante.isBlank()) {
            return null;
        }
        return unificarListaPdfs(anio, mes, nombreServicio, "FrenteYDorso", List.of(rutaFactura, rutaComprobante));
    }

    public String unificarListaPdfs(
            int anio,
            int mes,
            String nombreServicio,
            String sufijoDestino,
            List<String> rutasRelativas
    ) {
        if (rutasRelativas == null || rutasRelativas.size() < 2) {
            return null;
        }

        for (String ruta : rutasRelativas) {
            if (ruta == null || ruta.isBlank() || !Files.exists(resolverRutaSegura(ruta))) {
                return null;
            }
        }

        String mesDosDigitos = String.format("%02d", mes);
        String servicioSanitizado = sanitizarNombreServicio(nombreServicio);
        String rutaRelativaUnificado = anio + "/" + mesDosDigitos + "/" + servicioSanitizado + "_" + sufijoDestino + ".pdf";
        Path destino = resolverRutaSegura(rutaRelativaUnificado);

        try {
            Files.createDirectories(destino.getParent());
            PDFMergerUtility merger = new PDFMergerUtility();
            merger.setDestinationFileName(destino.toString());
            for (String ruta : rutasRelativas) {
                merger.addSource(resolverRutaSegura(ruta).toFile());
            }
            merger.mergeDocuments(IOUtils.createMemoryOnlyStreamCache());
            return rutaRelativaUnificado;
        } catch (IOException ex) {
            log.error("Error al generar PDF unificado en {}", destino, ex);
            throw new IllegalStateException("No se pudo generar el PDF unificado Frente y Dorso.", ex);
        }
    }

    public void eliminarArchivoSiExiste(String rutaRelativa) {
        if (rutaRelativa == null || rutaRelativa.isBlank()) {
            return;
        }
        try {
            Path path = resolverRutaSegura(rutaRelativa);
            Files.deleteIfExists(path);
        } catch (IOException ex) {
            log.warn("No se pudo eliminar el archivo {}: {}", rutaRelativa, ex.getMessage());
        }
    }

    public Path resolverRutaSegura(String rutaRelativa) {
        Path resolved = basePath.resolve(rutaRelativa).normalize();
        if (!resolved.startsWith(basePath)) {
            throw new BadRequestException("Ruta de archivo inválida.");
        }
        return resolved;
    }

    public Resource cargarComoRecurso(String rutaRelativa) {
        if (rutaRelativa == null || rutaRelativa.isBlank()) {
            throw new ResourceNotFoundException("El archivo solicitado no existe para esta boleta.");
        }
        Path path = resolverRutaSegura(rutaRelativa);
        if (!Files.exists(path)) {
            throw new ResourceNotFoundException("No se encontró el archivo físico en disco.");
        }
        try {
            return new UrlResource(path.toUri());
        } catch (MalformedURLException ex) {
            throw new IllegalStateException("Error al acceder al archivo en disco.", ex);
        }
    }

    private void validarPdf(byte[] bytes) {
        try (PDDocument ignored = Loader.loadPDF(bytes)) {
            // PDF válido
        } catch (IOException ex) {
            throw new BadRequestException("El archivo PDF está dañado o no es un PDF válido.");
        }
    }

    private void convertirImagenAPdfA4(byte[] imageBytes, Path destino) throws IOException {
        BufferedImage imagen = ImageIO.read(new ByteArrayInputStream(imageBytes));
        if (imagen == null) {
            throw new BadRequestException("No se pudo leer la imagen subida. Verifique que el formato sea JPG, PNG o WEBP.");
        }

        try (PDDocument doc = new PDDocument()) {
            PDPage pagina = new PDPage(PDRectangle.A4);
            doc.addPage(pagina);

            PDImageXObject pdImagen = LosslessFactory.createFromImage(doc, imagen);

            float pageWidth = PDRectangle.A4.getWidth();
            float pageHeight = PDRectangle.A4.getHeight();
            float maxWidth = pageWidth - (A4_MARGIN_PT * 2);
            float maxHeight = pageHeight - (A4_MARGIN_PT * 2);

            float scale = Math.min(maxWidth / imagen.getWidth(), maxHeight / imagen.getHeight());
            float drawWidth = imagen.getWidth() * scale;
            float drawHeight = imagen.getHeight() * scale;

            float x = (pageWidth - drawWidth) / 2f;
            float y = (pageHeight - drawHeight) / 2f;

            try (PDPageContentStream contentStream = new PDPageContentStream(doc, pagina)) {
                contentStream.drawImage(pdImagen, x, y, drawWidth, drawHeight);
            }

            doc.save(destino.toFile());
        }
    }

    private String extraerExtension(String originalFilename, String contentType) {
        if (originalFilename != null && originalFilename.contains(".")) {
            String ext = originalFilename.substring(originalFilename.lastIndexOf('.') + 1)
                    .trim()
                    .toLowerCase(Locale.ROOT);
            if (!ext.isBlank()) {
                return ext;
            }
        }
        if (contentType == null) {
            return "";
        }
        String ct = contentType.toLowerCase(Locale.ROOT);
        if (ct.contains("pdf")) return "pdf";
        if (ct.contains("jpeg") || ct.contains("jpg")) return "jpg";
        if (ct.contains("png")) return "png";
        if (ct.contains("webp")) return "webp";
        return "";
    }
}
