package com.hogar.facturas.service;

import com.hogar.facturas.model.BoletaMensual;
import com.hogar.facturas.model.EstadoBoleta;
import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.ReglaBimestral;
import com.hogar.facturas.model.Servicio;
import com.hogar.facturas.repository.BoletaMensualRepository;
import com.hogar.facturas.repository.ServicioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PeriodoService {

    private static final Logger log = LoggerFactory.getLogger(PeriodoService.class);

    private final ServicioRepository servicioRepository;
    private final BoletaMensualRepository boletaRepository;

    public PeriodoService(ServicioRepository servicioRepository, BoletaMensualRepository boletaRepository) {
        this.servicioRepository = servicioRepository;
        this.boletaRepository = boletaRepository;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void inicializarPeriodoActualAlArrancar() {
        YearMonth actual = YearMonth.now();
        log.info("Asegurando período actual al iniciar la aplicación: {}/{}", actual.getYear(), actual.getMonthValue());
        asegurarPeriodo(actual.getYear(), actual.getMonthValue());
    }

    @Transactional
    public void asegurarPeriodoSiCorresponde(int anio, int mes) {
        YearMonth solicitado = YearMonth.of(anio, mes);
        YearMonth actual = YearMonth.now();

        if (!solicitado.isBefore(actual)) {
            asegurarPeriodo(anio, mes);
            return;
        }

        boolean yaExistenRegistros = boletaRepository.existsByAnioAndMes(anio, mes);
        if (!yaExistenRegistros) {
            LocalDate finDeMes = solicitado.atEndOfMonth();
            if (servicioRepository.existsByActivoTrueAndFechaAltaLessThanEqual(finDeMes)) {
                asegurarPeriodo(anio, mes);
            }
        }
    }

    @Transactional
    public void asegurarPeriodo(int anio, int mes) {
        List<Servicio> serviciosActivos = servicioRepository.findByActivoTrueOrderByNombreAsc();
        YearMonth periodo = YearMonth.of(anio, mes);
        LocalDate finDeMes = periodo.atEndOfMonth();

        for (Servicio servicio : serviciosActivos) {
            if (servicio.getFechaAlta() != null && servicio.getFechaAlta().isAfter(finDeMes)) {
                continue;
            }
            asegurarBoletaParaServicio(servicio, anio, mes);
        }
    }

    @Transactional
    public void asegurarBoletaParaServicioEnMesActual(Servicio servicio) {
        if (!Boolean.TRUE.equals(servicio.getActivo())) {
            return;
        }
        YearMonth actual = YearMonth.now();
        asegurarBoletaParaServicio(servicio, actual.getYear(), actual.getMonthValue());
    }

    private void asegurarBoletaParaServicio(Servicio servicio, int anio, int mes) {
        if (boletaRepository.existsByServicioIdAndAnioAndMes(servicio.getId(), anio, mes)) {
            return;
        }

        Optional<EstadoBoleta> estadoInicial = determinarEstadoInicial(servicio, anio, mes);
        if (estadoInicial.isEmpty()) {
            return;
        }

        BoletaMensual boleta = new BoletaMensual();
        boleta.setServicio(servicio);
        boleta.setAnio(anio);
        boleta.setMes(mes);
        boleta.setEstado(estadoInicial.get());

        try {
            boletaRepository.save(boleta);
        } catch (DataIntegrityViolationException ex) {
            log.debug("Boleta ya existente para servicio {} en {}/{}", servicio.getId(), anio, mes);
        }
    }

    public Optional<EstadoBoleta> determinarEstadoInicial(Servicio servicio, int anio, int mes) {
        FrecuenciaServicio frecuencia = servicio.getFrecuencia();
        return switch (frecuencia) {
            case MENSUAL -> Optional.of(EstadoBoleta.PENDIENTE);
            case BIMESTRAL -> {
                ReglaBimestral regla = servicio.getReglaBimestral();
                boolean corresponde = (regla == ReglaBimestral.PARES && mes % 2 == 0)
                        || (regla == ReglaBimestral.IMPARES && mes % 2 != 0);
                yield Optional.of(corresponde ? EstadoBoleta.PENDIENTE : EstadoBoleta.NO_APLICA);
            }
            case ANUAL -> {
                boolean corresponde = servicio.getMesAnual() != null && servicio.getMesAnual() == mes;
                yield Optional.of(corresponde ? EstadoBoleta.PENDIENTE : EstadoBoleta.NO_APLICA);
            }
            case PERSONALIZADA -> {
                Set<Integer> meses = parsearMeses(servicio.getMesesAplicables());
                yield Optional.of(meses.contains(mes) ? EstadoBoleta.PENDIENTE : EstadoBoleta.NO_APLICA);
            }
            case UNICA -> {
                LocalDate fechaAlta = servicio.getFechaAlta();
                boolean corresponde = fechaAlta != null
                        && fechaAlta.getYear() == anio
                        && fechaAlta.getMonthValue() == mes;
                yield corresponde ? Optional.of(EstadoBoleta.PENDIENTE) : Optional.empty();
            }
        };
    }

    public static Set<Integer> parsearMeses(String mesesAplicables) {
        if (mesesAplicables == null || mesesAplicables.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(mesesAplicables.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(Integer::parseInt)
                .filter(m -> m >= 1 && m <= 12)
                .collect(Collectors.toSet());
    }
}
