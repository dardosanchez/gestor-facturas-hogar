package com.hogar.facturas.service;

import com.hogar.facturas.dto.ServicioRequest;
import com.hogar.facturas.dto.ServicioResponse;
import com.hogar.facturas.exception.BadRequestException;
import com.hogar.facturas.exception.ResourceNotFoundException;
import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.Servicio;
import com.hogar.facturas.repository.ServicioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ServicioService {

    private final ServicioRepository servicioRepository;
    private final PeriodoService periodoService;

    public ServicioService(ServicioRepository servicioRepository, PeriodoService periodoService) {
        this.servicioRepository = servicioRepository;
        this.periodoService = periodoService;
    }

    @Transactional(readOnly = true)
    public List<ServicioResponse> listarTodos() {
        return servicioRepository.findAllByOrderByActivoDescNombreAsc()
                .stream()
                .map(ServicioResponse::fromEntity)
                .toList();
    }

    @Transactional
    public ServicioResponse crear(ServicioRequest req) {
        validarReglasFrecuencia(req);

        Servicio servicio = new Servicio();
        aplicarDatos(servicio, req);
        servicio.setActivo(true);
        servicio.setFechaAlta(LocalDate.now());
        servicio.setFechaBaja(null);

        Servicio guardado = servicioRepository.save(servicio);
        periodoService.asegurarBoletaParaServicioEnMesActual(guardado);

        return ServicioResponse.fromEntity(guardado);
    }

    @Transactional
    public ServicioResponse actualizar(Long id, ServicioRequest req) {
        validarReglasFrecuencia(req);

        Servicio servicio = servicioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Servicio no encontrado con ID " + id));

        aplicarDatos(servicio, req);
        Servicio guardado = servicioRepository.save(servicio);
        return ServicioResponse.fromEntity(guardado);
    }

    @Transactional
    public ServicioResponse cambiarEstado(Long id, boolean activo) {
        Servicio servicio = servicioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Servicio no encontrado con ID " + id));

        servicio.setActivo(activo);
        servicio.setFechaBaja(activo ? null : LocalDate.now());
        Servicio guardado = servicioRepository.save(servicio);

        if (activo) {
            periodoService.asegurarBoletaParaServicioEnMesActual(guardado);
        }

        return ServicioResponse.fromEntity(guardado);
    }

    private void aplicarDatos(Servicio servicio, ServicioRequest req) {
        servicio.setNombre(req.nombre().trim());
        servicio.setCategoria(req.categoria().trim());
        servicio.setFrecuencia(req.frecuencia());
        servicio.setReglaBimestral(req.frecuencia() == FrecuenciaServicio.BIMESTRAL ? req.reglaBimestral() : null);
        servicio.setMesAnual(req.frecuencia() == FrecuenciaServicio.ANUAL ? req.mesAnual() : null);
        servicio.setMesesAplicables(
                req.frecuencia() == FrecuenciaServicio.PERSONALIZADA
                        ? normalizarMeses(req.mesesAplicables())
                        : null
        );
        servicio.setUrlPortal(limpiarOpcional(req.urlPortal()));
        servicio.setCodigoPago(limpiarOpcional(req.codigoPago()));

        boolean sinComprobantes = Boolean.TRUE.equals(req.sinComprobantes());
        servicio.setSinComprobantes(sinComprobantes);
        servicio.setTipoPagoHabitual(limpiarOpcional(req.tipoPagoHabitual()));

        int cantidad = sinComprobantes
                ? 1
                : (req.cantidadBoletas() != null && req.cantidadBoletas() == 2 ? 2 : 1);
        servicio.setCantidadBoletas(cantidad);
        servicio.setCodigoPago2(cantidad == 2 ? limpiarOpcional(req.codigoPago2()) : null);
        servicio.setEtiquetaBoleta1(cantidad == 2 ? limpiarOpcional(req.etiquetaBoleta1()) : null);
        servicio.setEtiquetaBoleta2(cantidad == 2 ? limpiarOpcional(req.etiquetaBoleta2()) : null);
    }

    private void validarReglasFrecuencia(ServicioRequest req) {
        if (req.frecuencia() == FrecuenciaServicio.BIMESTRAL && req.reglaBimestral() == null) {
            throw new BadRequestException("Para servicios bimestrales debe indicar si corresponde en meses PARES o IMPARES.");
        }
        if (req.frecuencia() == FrecuenciaServicio.ANUAL && (req.mesAnual() == null || req.mesAnual() < 1 || req.mesAnual() > 12)) {
            throw new BadRequestException("Para servicios anuales debe indicar el mes correspondiente (1 a 12).");
        }
        if (req.frecuencia() == FrecuenciaServicio.PERSONALIZADA) {
            try {
                Set<Integer> meses = PeriodoService.parsearMeses(req.mesesAplicables());
                if (meses.isEmpty()) {
                    throw new BadRequestException("Debe seleccionar al menos un mes para la frecuencia personalizada.");
                }
            } catch (NumberFormatException ex) {
                throw new BadRequestException("Formato de meses aplicables inválido (use números del 1 al 12 separados por coma).");
            }
        }
    }

    private String normalizarMeses(String mesesAplicables) {
        return PeriodoService.parsearMeses(mesesAplicables).stream()
                .sorted()
                .map(String::valueOf)
                .collect(Collectors.joining(","));
    }

    private String limpiarOpcional(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }
}
