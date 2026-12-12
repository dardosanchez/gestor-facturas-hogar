package com.hogar.facturas.dto;

public record UploadFacturaResponse(
        BoletaResponse boleta,
        boolean iaAplicada,
        DatosFacturaDto datosExtraidos,
        String mensajeIa
) {}
