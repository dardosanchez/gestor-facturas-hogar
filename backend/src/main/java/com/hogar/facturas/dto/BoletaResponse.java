package com.hogar.facturas.dto;

import com.hogar.facturas.model.BoletaMensual;
import com.hogar.facturas.model.EstadoBoleta;
import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.Servicio;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BoletaResponse(
        Long id,
        Integer anio,
        Integer mes,
        BigDecimal monto,
        BigDecimal montoItem1,
        BigDecimal montoItem2,
        LocalDate fechaVencimiento,
        String consumoDetalle,
        EstadoBoleta estado,
        String metodoPago,
        LocalDate fechaPago,
        String archivoFactura,
        String archivoComprobante,
        String archivoUnificado,
        String archivoFactura2,
        String archivoComprobante2,
        String archivoUnificado2,
        String observaciones,
        ServicioEmbebido servicio
) {
    public record ServicioEmbebido(
            Long id,
            String nombre,
            String categoria,
            FrecuenciaServicio frecuencia,
            String urlPortal,
            String codigoPago,
            String codigoPago2,
            Boolean sinComprobantes,
            String tipoPagoHabitual,
            Integer cantidadBoletas,
            String etiquetaBoleta1,
            String etiquetaBoleta2,
            Boolean activo
    ) {
        public static ServicioEmbebido fromEntity(Servicio s) {
            return new ServicioEmbebido(
                    s.getId(),
                    s.getNombre(),
                    s.getCategoria(),
                    s.getFrecuencia(),
                    s.getUrlPortal(),
                    s.getCodigoPago(),
                    s.getCodigoPago2(),
                    Boolean.TRUE.equals(s.getSinComprobantes()),
                    s.getTipoPagoHabitual(),
                    s.getCantidadBoletas() != null ? s.getCantidadBoletas() : 1,
                    s.getEtiquetaBoleta1(),
                    s.getEtiquetaBoleta2(),
                    s.getActivo()
            );
        }
    }

    public static BoletaResponse fromEntity(BoletaMensual b) {
        return new BoletaResponse(
                b.getId(),
                b.getAnio(),
                b.getMes(),
                b.getMonto(),
                b.getMontoItem1(),
                b.getMontoItem2(),
                b.getFechaVencimiento(),
                b.getConsumoDetalle(),
                b.getEstado(),
                b.getMetodoPago(),
                b.getFechaPago(),
                b.getArchivoFactura(),
                b.getArchivoComprobante(),
                b.getArchivoUnificado(),
                b.getArchivoFactura2(),
                b.getArchivoComprobante2(),
                b.getArchivoUnificado2(),
                b.getObservaciones(),
                ServicioEmbebido.fromEntity(b.getServicio())
        );
    }
}
