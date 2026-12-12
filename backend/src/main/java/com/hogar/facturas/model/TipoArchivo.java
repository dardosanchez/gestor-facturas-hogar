package com.hogar.facturas.model;

public enum TipoArchivo {
    FACTURA,
    COMPROBANTE,
    UNIFICADO,
    FACTURA_2,
    COMPROBANTE_2,
    UNIFICADO_2;

    public static TipoArchivo fromPath(String valor) {
        if (valor == null) {
            throw new IllegalArgumentException("Tipo de archivo requerido");
        }
        return switch (valor.trim().toLowerCase()) {
            case "factura" -> FACTURA;
            case "comprobante" -> COMPROBANTE;
            case "unificado" -> UNIFICADO;
            case "factura2" -> FACTURA_2;
            case "comprobante2" -> COMPROBANTE_2;
            case "unificado2" -> UNIFICADO_2;
            default -> throw new IllegalArgumentException(
                    "Tipo de archivo no válido: " + valor
            );
        };
    }
}
