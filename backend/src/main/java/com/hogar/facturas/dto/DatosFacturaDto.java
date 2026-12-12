package com.hogar.facturas.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record DatosFacturaDto(
        BigDecimal monto,
        LocalDate fechaVencimiento,
        String consumoDetalle
) {}
