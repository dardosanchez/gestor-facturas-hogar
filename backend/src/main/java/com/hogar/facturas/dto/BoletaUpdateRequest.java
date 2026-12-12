package com.hogar.facturas.dto;

import com.hogar.facturas.model.EstadoBoleta;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BoletaUpdateRequest(
        @DecimalMin(value = "0.00", message = "El monto no puede ser negativo")
        BigDecimal monto,
        LocalDate fechaVencimiento,
        EstadoBoleta estado,
        @Size(max = 50, message = "El método de pago no puede superar los 50 caracteres")
        String metodoPago,
        LocalDate fechaPago,
        @Size(max = 100, message = "El detalle de consumo no puede superar los 100 caracteres")
        String consumoDetalle,
        @Size(max = 255, message = "Las observaciones no pueden superar los 255 caracteres")
        String observaciones
) {}
