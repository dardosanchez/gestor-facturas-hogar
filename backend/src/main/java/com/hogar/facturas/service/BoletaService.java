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

import java.math.BigDecimal;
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
    public UploadFacturaResponse subirFactura(Long id, MultipartFile archivo, int slot) {
        validarSlot(slot);
        BoletaMensual boleta = obtenerBoleta(id);
        boolean esDoble = esDobleBoleta(boleta);

        String sufijo = esDoble ? (slot + "_Factura") : "Factura";
        String rutaFactura = pdfProcessingService.guardarComoPdf(
                archivo,
                boleta.getAnio(),
                boleta.getMes(),
                boleta.getServicio().getNombre(),
                sufijo
        );

        if (slot == 2) {
            boleta.setArchivoFactura2(rutaFactura);
        } else {
            boleta.setArchivoFactura(rutaFactura);
        }

        if (boleta.getEstado() == EstadoBoleta.NO_APLICA) {
            boleta.setEstado(EstadoBoleta.PENDIENTE);
        }

        regenerarUnificados(boleta);

        Path pdfGuardado = pdfProcessingService.resolverRutaSegura(rutaFactura);
        Optional<DatosFacturaDto> datosExtraidosOpt = geminiExtractorService.extraerDatosFactura(pdfGuardado);

        boolean iaAplicada = false;
        String mensajeIa = null;
        DatosFacturaDto datosExtraidos = null;

        if (datosExtraidosOpt.isPresent()) {
            datosExtraidos = datosExtraidosOpt.get();
            if (datosExtraidos.monto() != null) {
                if (esDoble) {
                    if (slot == 1 && boleta.getMontoItem1() == null) {
                        boleta.setMontoItem1(datosExtraidos.monto());
                        recalcularMontoTotalDoble(boleta);
                        iaAplicada = true;
                    } else if (slot == 2 && boleta.getMontoItem2() == null) {
                        boleta.setMontoItem2(datosExtraidos.monto());
                        recalcularMontoTotalDoble(boleta);
                        iaAplicada = true;
                    }
                } else if (boleta.getMonto() == null) {
                    boleta.setMonto(datosExtraidos.monto());
                    iaAplicada = true;
                }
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
    public BoletaResponse subirComprobante(Long id, MultipartFile archivo, int slot) {
        validarSlot(slot);
        BoletaMensual boleta = obtenerBoleta(id);
        boolean esDoble = esDobleBoleta(boleta);

        String sufijo = esDoble ? (slot + "_Comprobante") : "Comprobante";
        String rutaComprobante = pdfProcessingService.guardarComoPdf(
                archivo,
                boleta.getAnio(),
                boleta.getMes(),
                boleta.getServicio().getNombre(),
                sufijo
        );

        if (slot == 2) {
            boleta.setArchivoComprobante2(rutaComprobante);
        } else {
            boleta.setArchivoComprobante(rutaComprobante);
        }

        boolean pagosCompletos = !esDoble
                || (boleta.getArchivoComprobante() != null && boleta.getArchivoComprobante2() != null);

        if (pagosCompletos) {
            boleta.setEstado(EstadoBoleta.PAGADO);
            if (boleta.getFechaPago() == null) {
                boleta.setFechaPago(LocalDate.now());
            }
        } else if (boleta.getEstado() == EstadoBoleta.NO_APLICA) {
            boleta.setEstado(EstadoBoleta.PENDIENTE);
        }

        regenerarUnificados(boleta);

        return BoletaResponse.fromEntity(boletaRepository.save(boleta));
    }

    @Transactional
    public BoletaResponse actualizarManualmente(Long id, BoletaUpdateRequest req) {
        BoletaMensual boleta = obtenerBoleta(id);

        boleta.setMonto(req.monto());
        boleta.setFechaVencimiento(req.fechaVencimiento());
        if (req.estado() != null) {
            boleta.setEstado(req.estado());
            if (req.estado() == EstadoBoleta.PAGADO) {
                boleta.setFechaPago(req.fechaPago() != null ? req.fechaPago() :
                        (boleta.getFechaPago() != null ? boleta.getFechaPago() : LocalDate.now()));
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
        if (tipo == TipoArchivo.UNIFICADO || tipo == TipoArchivo.UNIFICADO_2) {
            throw new BadRequestException("Solo se puede eliminar factura o comprobante. El archivo unificado se actualiza automáticamente.");
        }

        BoletaMensual boleta = obtenerBoleta(id);
        switch (tipo) {
            case FACTURA -> {
                pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoFactura());
                boleta.setArchivoFactura(null);
            }
            case COMPROBANTE -> {
                pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoComprobante());
                boleta.setArchivoComprobante(null);
            }
            case FACTURA_2 -> {
                pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoFactura2());
                boleta.setArchivoFactura2(null);
            }
            case COMPROBANTE_2 -> {
                pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoComprobante2());
                boleta.setArchivoComprobante2(null);
            }
            default -> { }
        }

        pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoUnificado());
        pdfProcessingService.eliminarArchivoSiExiste(boleta.getArchivoUnificado2());
        boleta.setArchivoUnificado(null);
        boleta.setArchivoUnificado2(null);

        regenerarUnificados(boleta);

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
            case FACTURA_2 -> boleta.getArchivoFactura2();
            case COMPROBANTE_2 -> boleta.getArchivoComprobante2();
            case UNIFICADO_2 -> boleta.getArchivoUnificado2();
        };

        Resource resource = pdfProcessingService.cargarComoRecurso(rutaRelativa);
        String filename = rutaRelativa.substring(rutaRelativa.lastIndexOf('/') + 1);
        return new ArchivoDescarga(resource, filename);
    }

    public record ArchivoDescarga(Resource resource, String filename) {}

    private void regenerarUnificados(BoletaMensual boleta) {
        boolean esDoble = esDobleBoleta(boleta);
        String nombreServicio = boleta.getServicio().getNombre();

        if (!esDoble) {
            String unificado = pdfProcessingService.generarUnificadoSiCorresponde(
                    boleta.getAnio(),
                    boleta.getMes(),
                    nombreServicio,
                    boleta.getArchivoFactura(),
                    boleta.getArchivoComprobante()
            );
            boleta.setArchivoUnificado(unificado);
            boleta.setArchivoUnificado2(null);
            return;
        }

        boolean slot1Completo = boleta.getArchivoFactura() != null && boleta.getArchivoComprobante() != null;
        boolean slot2Completo = boleta.getArchivoFactura2() != null && boleta.getArchivoComprobante2() != null;

        if (slot1Completo && slot2Completo) {
            String completo = pdfProcessingService.unificarListaPdfs(
                    boleta.getAnio(),
                    boleta.getMes(),
                    nombreServicio,
                    "FrenteYDorso",
                    List.of(
                            boleta.getArchivoFactura(),
                            boleta.getArchivoComprobante(),
                            boleta.getArchivoFactura2(),
                            boleta.getArchivoComprobante2()
                    )
            );
            String unif2 = pdfProcessingService.unificarListaPdfs(
                    boleta.getAnio(),
                    boleta.getMes(),
                    nombreServicio,
                    "2_FrenteYDorso",
                    List.of(boleta.getArchivoFactura2(), boleta.getArchivoComprobante2())
            );
            boleta.setArchivoUnificado(completo);
            boleta.setArchivoUnificado2(unif2);
        } else {
            String unif1 = slot1Completo
                    ? pdfProcessingService.unificarListaPdfs(
                            boleta.getAnio(),
                            boleta.getMes(),
                            nombreServicio,
                            "1_FrenteYDorso",
                            List.of(boleta.getArchivoFactura(), boleta.getArchivoComprobante())
                    )
                    : null;
            String unif2 = slot2Completo
                    ? pdfProcessingService.unificarListaPdfs(
                            boleta.getAnio(),
                            boleta.getMes(),
                            nombreServicio,
                            "2_FrenteYDorso",
                            List.of(boleta.getArchivoFactura2(), boleta.getArchivoComprobante2())
                    )
                    : null;
            boleta.setArchivoUnificado(unif1);
            boleta.setArchivoUnificado2(unif2);
        }
    }

    private void recalcularMontoTotalDoble(BoletaMensual boleta) {
        BigDecimal m1 = boleta.getMontoItem1() != null ? boleta.getMontoItem1() : BigDecimal.ZERO;
        BigDecimal m2 = boleta.getMontoItem2() != null ? boleta.getMontoItem2() : BigDecimal.ZERO;
        if (boleta.getMontoItem1() != null || boleta.getMontoItem2() != null) {
            boleta.setMonto(m1.add(m2));
        }
    }

    private boolean esDobleBoleta(BoletaMensual boleta) {
        Integer cantidad = boleta.getServicio().getCantidadBoletas();
        return cantidad != null && cantidad == 2;
    }

    private void validarSlot(int slot) {
        if (slot != 1 && slot != 2) {
            throw new BadRequestException("El parámetro slot debe ser 1 o 2.");
        }
    }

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
            case BONIFICADO -> 3;
            case NO_APLICA -> 4;
        };
    }

    private String limpiarOpcional(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
