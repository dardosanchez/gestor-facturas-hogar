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
        LocalDate fechaVencimiento,
        String consumoDetalle,
        EstadoBoleta estado,
        String metodoPago,
        LocalDate fechaPago,
        String archivoFactura,
        String archivoComprobante,
        String archivoUnificado,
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
                b.getFechaVencimiento(),
                b.getConsumoDetalle(),
                b.getEstado(),
                b.getMetodoPago(),
                b.getFechaPago(),
                b.getArchivoFactura(),
                b.getArchivoComprobante(),
                b.getArchivoUnificado(),
                b.getObservaciones(),
                ServicioEmbebido.fromEntity(b.getServicio())
        );
    }
}
