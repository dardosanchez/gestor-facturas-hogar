package com.hogar.facturas.dto;

import java.math.BigDecimal;
import java.util.List;

public record EstadisticasResponse(
        BigDecimal totalMes,
        BigDecimal totalPagado,
        BigDecimal totalPendiente,
        long cantidadTotal,
        long cantidadPagadas,
        ServicioMasCaroDto servicioMasCaro,
        MayorAumentoDto mayorAumento,
        List<EvolucionMesDto> evolucionUltimos6Meses
) {
    public record ServicioMasCaroDto(
            String nombre,
            BigDecimal monto,
            BigDecimal porcentajeDelTotal
    ) {}

    public record MayorAumentoDto(
            String nombre,
            BigDecimal montoActual,
            BigDecimal montoAnterior,
            BigDecimal diferenciaPesos,
            BigDecimal porcentajeAumento
    ) {}

    public record EvolucionMesDto(
            int anio,
            int mes,
            String etiquetaMes,
            BigDecimal totalMes,
            List<MontoPorServicioDto> porServicio
    ) {}

    public record MontoPorServicioDto(
            Long servicioId,
            String nombre,
            BigDecimal monto
    ) {}
}
