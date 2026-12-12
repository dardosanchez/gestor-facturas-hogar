package com.hogar.facturas.dto;

import jakarta.validation.constraints.NotNull;

public record ServicioEstadoRequest(
        @NotNull(message = "El campo activo es obligatorio") Boolean activo
) {}
