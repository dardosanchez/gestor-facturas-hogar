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
        String urlPortal,
        String codigoPago,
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
                s.getUrlPortal(),
                s.getCodigoPago(),
                s.getActivo(),
                s.getFechaAlta(),
                s.getFechaBaja()
        );
    }
}
