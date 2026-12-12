package com.hogar.facturas.service;

import com.hogar.facturas.dto.EstadisticasResponse;
import com.hogar.facturas.dto.EstadisticasResponse.EvolucionMesDto;
import com.hogar.facturas.dto.EstadisticasResponse.MayorAumentoDto;
import com.hogar.facturas.dto.EstadisticasResponse.MontoPorServicioDto;
import com.hogar.facturas.dto.EstadisticasResponse.ServicioMasCaroDto;
import com.hogar.facturas.exception.BadRequestException;
import com.hogar.facturas.model.BoletaMensual;
import com.hogar.facturas.model.EstadoBoleta;
import com.hogar.facturas.repository.BoletaMensualRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class EstadisticasService {

    private static final String[] MESES_CORTOS = {
            "", "Ene", "Feb", "Mar", "Abr", "May", "Jun",
            "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
    };

    private final BoletaMensualRepository boletaRepository;
    private final PeriodoService periodoService;

    public EstadisticasService(BoletaMensualRepository boletaRepository, PeriodoService periodoService) {
        this.boletaRepository = boletaRepository;
        this.periodoService = periodoService;
    }

    @Transactional
    public EstadisticasResponse obtenerEstadisticas(int anio, int mes) {
        if (anio < 2000 || anio > 2100 || mes < 1 || mes > 12) {
            throw new BadRequestException("Período inválido. Verifique el año y mes (1 a 12).");
        }

        periodoService.asegurarPeriodoSiCorresponde(anio, mes);
        List<BoletaMensual> boletasMes = boletaRepository.findByAnioAndMes(anio, mes);

        BigDecimal totalMes = BigDecimal.ZERO;
        BigDecimal totalPagado = BigDecimal.ZERO;
        BigDecimal totalPendiente = BigDecimal.ZERO;
        long cantidadTotal = 0;
        long cantidadPagadas = 0;

        for (BoletaMensual b : boletasMes) {
            BigDecimal monto = b.getMonto() != null ? b.getMonto() : BigDecimal.ZERO;
            if (b.getEstado() != EstadoBoleta.NO_APLICA) {
                cantidadTotal++;
                if (b.getEstado() != EstadoBoleta.BONIFICADO) {
                    totalMes = totalMes.add(monto);
                }
            }
            if (b.getEstado() == EstadoBoleta.PAGADO) {
                cantidadPagadas++;
                totalPagado = totalPagado.add(monto);
            } else if (b.getEstado() == EstadoBoleta.BONIFICADO) {
                cantidadPagadas++;
            } else if (b.getEstado() == EstadoBoleta.PENDIENTE) {
                totalPendiente = totalPendiente.add(monto);
            }
        }

        ServicioMasCaroDto servicioMasCaro = calcularServicioMasCaro(boletasMes, totalMes);
        MayorAumentoDto mayorAumento = calcularMayorAumento(boletasMes, anio, mes);
        List<EvolucionMesDto> evolucion = calcularEvolucion6Meses(anio, mes);

        return new EstadisticasResponse(
                totalMes,
                totalPagado,
                totalPendiente,
                cantidadTotal,
                cantidadPagadas,
                servicioMasCaro,
                mayorAumento,
                evolucion
        );
    }

    private ServicioMasCaroDto calcularServicioMasCaro(List<BoletaMensual> boletasMes, BigDecimal totalMes) {
        return boletasMes.stream()
                .filter(b -> b.getEstado() != EstadoBoleta.NO_APLICA
                        && b.getEstado() != EstadoBoleta.BONIFICADO
                        && b.getMonto() != null
                        && b.getMonto().compareTo(BigDecimal.ZERO) > 0)
                .max(Comparator.comparing(BoletaMensual::getMonto))
                .map(b -> {
                    BigDecimal porcentaje = totalMes.compareTo(BigDecimal.ZERO) > 0
                            ? b.getMonto().multiply(BigDecimal.valueOf(100))
                                    .divide(totalMes, 1, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO;
                    return new ServicioMasCaroDto(b.getServicio().getNombre(), b.getMonto(), porcentaje);
                })
                .orElse(null);
    }

    private MayorAumentoDto calcularMayorAumento(List<BoletaMensual> boletasMes, int anio, int mes) {
        MayorAumentoDto mayor = null;

        for (BoletaMensual actual : boletasMes) {
            if (actual.getEstado() == EstadoBoleta.NO_APLICA
                    || actual.getEstado() == EstadoBoleta.BONIFICADO
                    || actual.getMonto() == null
                    || actual.getMonto().compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            List<BoletaMensual> anteriores = boletaRepository.findBoletasAnterioresConMonto(
                    actual.getServicio().getId(),
                    anio,
                    mes,
                    EstadoBoleta.NO_APLICA
            );
            if (anteriores.isEmpty()) {
                continue;
            }

            BigDecimal montoAnterior = anteriores.getFirst().getMonto();
            BigDecimal diferencia = actual.getMonto().subtract(montoAnterior);
            if (diferencia.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            BigDecimal porcentaje = diferencia.multiply(BigDecimal.valueOf(100))
                    .divide(montoAnterior, 1, RoundingMode.HALF_UP);

            if (mayor == null || porcentaje.compareTo(mayor.porcentajeAumento()) > 0) {
                mayor = new MayorAumentoDto(
                        actual.getServicio().getNombre(),
                        actual.getMonto(),
                        montoAnterior,
                        diferencia,
                        porcentaje
                );
            }
        }

        return mayor;
    }

    private List<EvolucionMesDto> calcularEvolucion6Meses(int anio, int mes) {
        YearMonth fin = YearMonth.of(anio, mes);
        YearMonth inicio = fin.minusMonths(5);

        int inicioIndex = inicio.getYear() * 12 + inicio.getMonthValue();
        int finIndex = fin.getYear() * 12 + fin.getMonthValue();

        List<BoletaMensual> rango = boletaRepository.findEnRangoMeses(inicioIndex, finIndex);
        Map<YearMonth, List<BoletaMensual>> porPeriodo = rango.stream()
                .collect(Collectors.groupingBy(b -> YearMonth.of(b.getAnio(), b.getMes())));

        List<EvolucionMesDto> resultado = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            YearMonth ym = inicio.plusMonths(i);
            List<BoletaMensual> boletas = porPeriodo.getOrDefault(ym, List.of());

            List<MontoPorServicioDto> detalleServicios = boletas.stream()
                    .filter(b -> b.getEstado() != EstadoBoleta.NO_APLICA
                            && b.getEstado() != EstadoBoleta.BONIFICADO
                            && b.getMonto() != null
                            && b.getMonto().compareTo(BigDecimal.ZERO) > 0)
                    .map(b -> new MontoPorServicioDto(
                            b.getServicio().getId(),
                            b.getServicio().getNombre(),
                            b.getMonto()
                    ))
                    .toList();

            BigDecimal totalPeriodo = detalleServicios.stream()
                    .map(MontoPorServicioDto::monto)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            String etiqueta = MESES_CORTOS[ym.getMonthValue()] + " " + ym.getYear();
            resultado.add(new EvolucionMesDto(
                    ym.getYear(),
                    ym.getMonthValue(),
                    etiqueta,
                    totalPeriodo,
                    detalleServicios
            ));
        }

        return resultado;
    }
}
