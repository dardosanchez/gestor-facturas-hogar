package com.hogar.facturas.dto;

import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.ReglaBimestral;
import jakarta.validation.constraints.*;

public record ServicioRequest(
        @NotBlank(message = "El nombre del servicio es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
        String nombre,

        @NotBlank(message = "La categoría es obligatoria")
        @Size(max = 50, message = "La categoría no puede superar los 50 caracteres")
        String categoria,

        @NotNull(message = "La frecuencia es obligatoria")
        FrecuenciaServicio frecuencia,

        ReglaBimestral reglaBimestral,

        @Min(value = 1, message = "El mes anual debe estar entre 1 y 12")
        @Max(value = 12, message = "El mes anual debe estar entre 1 y 12")
        Integer mesAnual,

        @Size(max = 255, message = "La URL del portal no puede superar los 255 caracteres")
        String urlPortal,

        @Size(max = 100, message = "El código de pago no puede superar los 100 caracteres")
        String codigoPago
) {}
