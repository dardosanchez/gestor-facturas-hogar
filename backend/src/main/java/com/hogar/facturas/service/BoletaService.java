package com.hogar.facturas.service;

import com.hogar.facturas.dto.BoletaResponse;
import com.hogar.facturas.dto.BoletaUpdateRequest;
import com.hogar.facturas.dto.DatosFacturaDto;
import com.hogar.facturas.dto.UploadFacturaResponse;
import com.hogar.facturas.exception.BadRequestException;
import com.hogar.facturas.exception.ResourceNotFoundException;
import com.hogar.facturas.model.BoletaMensual;
import com.hogar.facturas.model.EstadoBoleta;
import com.hogar.facturas.model.TipoArchivo;
import com.hogar.facturas.repository.BoletaMensualRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class BoletaService {

    private final BoletaMensualRepository boletaRepository;
    private final PeriodoService periodoService;
    private final PdfProcessingService pdfProcessingService;
    private final GeminiExtractorService geminiExtractorService;

    public BoletaService(
            BoletaMensualRepository boletaRepository,
            PeriodoService periodoService,
            PdfProcessingService pdfProcessingService,
            GeminiExtractorService geminiExtractorService
    ) {
        this.boletaRepository = boletaRepository;
        this.periodoService = periodoService;
        this.pdfProcessingService = pdfProcessingService;
        this.geminiExtractorService = geminiExtractorService;
    }

    @Transactional
    public List<BoletaResponse> listarPorPeriodo(int anio, int mes) {
        validarPeriodo(anio, mes);
        periodoService.asegurarPeriodoSiCorresponde(anio, mes);

        return boletaRepository.findByAnioAndMes(anio, mes)
                .stream()
                .sorted(ordenadorBoletas())
                .map(BoletaResponse::fromEntity)
                .toList();
    }

    @Transactional
    public UploadFacturaResponse subirFactura(Long id, MultipartFile archivo) {
        BoletaMensual boleta = obtenerBoleta(id);

        String rutaFactura = pdfProcessingService.guardarComoPdf(
                archivo,
                boleta.getAnio(),
                boleta.getMes(),
                boleta.getServicio().getNombre(),
                "Factura"
        );
        boleta.setArchivoFactura(rutaFactura);

        if (boleta.getEstado() == EstadoBoleta.NO_APLICA) {
            boleta.setEstado(EstadoBoleta.PENDIENTE);
        }

        String rutaUnificado = pdfProcessingService.generarUnificadoSiCorresponde(
                boleta.getAnio(),
                boleta.getMes(),
                boleta.getServicio().getNombre(),
                boleta.getArchivoFactura(),
                boleta.getArchivoComprobante()
        );
        boleta.setArchivoUnificado(rutaUnificado);

        Path pdfGuardado = pdfProcessingService.resolverRutaSegura(rutaFactura);
        Optional<DatosFacturaDto> datosExtraidosOpt = geminiExtractorService.extraerDatosFactura(pdfGuardado);

        boolean iaAplicada = false;
        String mensajeIa = null;
        DatosFacturaDto datosExtraidos = null;

        if (datosExtraidosOpt.isPresent()) {
            datosExtraidos = datosExtraidosOpt.get();
            if (boleta.getMonto() == null && datosExtraidos.monto() != null) {
                boleta.setMonto(datosExtraidos.monto());
                iaAplicada = true;
            }
            if (boleta.getFechaVencimiento() == null && datosExtraidos.fechaVencimiento() != null) {
                boleta.setFechaVencimiento(datosExtraidos.fechaVencimiento());
                iaAplicada = true;
            }
            if ((boleta.getConsumoDetalle() == null || boleta.getConsumoDetalle().isBlank())
                    && datosExtraidos.consumoDetalle() != null && !datosExtraidos.consumoDetalle().isBlank()) {
                boleta.setConsumoDetalle(datosExtraidos.consumoDetalle().trim());
                iaAplicada = true;
            }
            mensajeIa = iaAplicada
                    ? "Datos completados automáticamente con IA."
                    : "Factura guardada (los campos ya tenían valores o no se detectaron datos nuevos).";
        } else if (geminiExtractorService.estaHabilitado()) {
            mensajeIa = "Factura guardada. No fue posible leer datos automáticamente con IA.";
        }

        BoletaMensual guardada = boletaRepository.save(boleta);
        return new UploadFacturaResponse(BoletaResponse.fromEntity(guardada), iaAplicada, datosExtraidos, mensajeIa);
    }

    @Transactional
    public BoletaResponse subirComprobante(Long id, MultipartFile archivo) {
        BoletaMensual boleta = obtenerBoleta(id);

        String rutaComprobante = pdfProcessingService.guardarComoPdf(
                archivo,
                boleta.getAnio(),
                boleta.getMes(),
                boleta.getServicio().getNombre(),
                "Comprobante"
        );
        boleta.setArchivoComprobante(rutaComprobante);
        boleta.setEstado(EstadoBoleta.PAGADO);
        if (boleta.getFechaPago() == null) {
            boleta.setFechaPago(LocalDate.now());
        }

        String rutaUnificado = pdfProcessingService.generarUnificadoSiCorresponde(
                boleta.getAnio(),
                boleta.getMes(),
                boleta.getServicio().getNombre(),
                boleta.getArchivoFactura(),
                boleta.getArchivoComprobante()
        );
        boleta.setArchivoUnificado(rutaUnificado);

        return BoletaResponse.fromEntity(boletaRepository.save(boleta));
    }

    @Transactional
    public BoletaResponse actualizarManualmente(Long id, BoletaUpdateRequest req) {
        BoletaMensual boleta = obtenerBoleta(id);

        boleta.setMonto(req.monto());
        boleta.setFechaVencimiento(req.fechaVencimiento());
        if (req.estado() != null) {
            boleta.setEstado(req.estado());
            if (req.estado() == EstadoBoleta.PAGADO && req.fechaPago() == null && boleta.getFechaPago() == null) {
                boleta.setFechaPago(LocalDate.now());
            } else {
                boleta.setFechaPago(req.fechaPago());
            }
        } else {
            boleta.setFechaPago(req.fechaPago());
        }
        boleta.setMetodoPago(limpiarOpcional(req.metodoPago()));
        boleta.setConsumoDetalle(limpiarOpcional(req.consumoDetalle()));
        boleta.setObservaciones(limpiarOpcional(req.observaciones()));

        return BoletaResponse.fromEntity(boletaRepository.save(boleta));
    }

    @Transactional
    public BoletaResponse eliminarArchivo(Long id, String tipoStr) {
        TipoArchivo tipo = parsearTipo(tipoStr);
        if (tipo == TipoArchivo.UNIFICADO) {
            throw new BadRequestException("Solo se puede eliminar 'factura' o 'comprobante'. El archivo unificado se borra automáticamente.");
        }

        BoletaMensual boleta = obtenerBoleta(id);
        if (tipo == TipoArchivo.FACTURA) {
            pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoFactura());
            boleta.setArchivoFactura(null);
        } else if (tipo == TipoArchivo.COMPROBANTE) {
            pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoComprobante());
            boleta.setArchivoComprobante(null);
        }

        pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoUnificado());
        boleta.setArchivoUnificado(null);

        return BoletaResponse.fromEntity(boletaRepository.save(boleta));
    }

    @Transactional(readOnly = true)
    public ArchivoDescarga obtenerArchivo(Long id, String tipoStr) {
        TipoArchivo tipo = parsearTipo(tipoStr);
        BoletaMensual boleta = obtenerBoleta(id);

        String rutaRelativa = switch (tipo) {
            case FACTURA -> boleta.getArchivoFactura();
            case COMPROBANTE -> boleta.getArchivoComprobante();
            case UNIFICADO -> boleta.getArchivoUnificado();
        };

        Resource resource = pdfProcessingService.cargarComoRecurso(rutaRelativa);
        String filename = rutaRelativa.substring(rutaRelativa.lastIndexOf('/') + 1);
        return new ArchivoDescarga(resource, filename);
    }

    public record ArchivoDescarga(Resource resource, String filename) {}

    private BoletaMensual obtenerBoleta(Long id) {
        return boletaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Boleta no encontrada con ID " + id));
    }

    private TipoArchivo parsearTipo(String tipoStr) {
        try {
            return TipoArchivo.fromPath(tipoStr);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(ex.getMessage());
        }
    }

    private void validarPeriodo(int anio, int mes) {
        if (anio < 2000 || anio > 2100 || mes < 1 || mes > 12) {
            throw new BadRequestException("Período inválido. Verifique el año y mes (1 a 12).");
        }
    }

    private Comparator<BoletaMensual> ordenadorBoletas() {
        return Comparator
                .comparingInt((BoletaMensual b) -> prioridadEstado(b.getEstado()))
                .thenComparing(
                        b -> b.getEstado() == EstadoBoleta.PENDIENTE ? b.getFechaVencimiento() : null,
                        Comparator.nullsLast(Comparator.naturalOrder())
                )
                .thenComparing(b -> b.getServicio().getNombre(), String.CASE_INSENSITIVE_ORDER);
    }

    private int prioridadEstado(EstadoBoleta estado) {
        return switch (estado) {
            case PENDIENTE -> 1;
            case PAGADO -> 2;
            case NO_APLICA -> 3;
        };
    }

    private String limpiarOpcional(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
