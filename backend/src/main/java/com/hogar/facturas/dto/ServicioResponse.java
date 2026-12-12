package com.hogar.facturas.dto;

import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.ReglaBimestral;
import com.hogar.facturas.model.Servicio;

import java.time.LocalDate;

public record ServicioResponse(
        Long id,
        String nombre,
        String categoria,
        FrecuenciaServicio frecuencia,
        ReglaBimestral reglaBimestral,
        Integer mesAnual,
        String mesesAplicables,
        String urlPortal,
        String codigoPago,
        String codigoPago2,
        Boolean sinComprobantes,
        String tipoPagoHabitual,
        Integer cantidadBoletas,
        String etiquetaBoleta1,
        String etiquetaBoleta2,
        Boolean activo,
        LocalDate fechaAlta,
        LocalDate fechaBaja
) {
    public static ServicioResponse fromEntity(Servicio s) {
        return new ServicioResponse(
                s.getId(),
                s.getNombre(),
                s.getCategoria(),
                s.getFrecuencia(),
                s.getReglaBimestral(),
                s.getMesAnual(),
                s.getMesesAplicables(),
                s.getUrlPortal(),
                s.getCodigoPago(),
                s.getCodigoPago2(),
                Boolean.TRUE.equals(s.getSinComprobantes()),
                s.getTipoPagoHabitual(),
                s.getCantidadBoletas() != null ? s.getCantidadBoletas() : 1,
                s.getEtiquetaBoleta1(),
                s.getEtiquetaBoleta2(),
                s.getActivo(),
                s.getFechaAlta(),
                s.getFechaBaja()
        );
    }
}
