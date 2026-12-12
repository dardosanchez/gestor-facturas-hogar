package com.hogar.facturas.model;

public enum TipoArchivo {
    FACTURA,
    COMPROBANTE,
    UNIFICADO;

    public static TipoArchivo fromPath(String valor) {
        if (valor == null) {
            throw new IllegalArgumentException("Tipo de archivo requerido");
        }
        return switch (valor.trim().toLowerCase()) {
            case "factura" -> FACTURA;
            case "comprobante" -> COMPROBANTE;
            case "unificado" -> UNIFICADO;
            default -> throw new IllegalArgumentException(
                    "Tipo de archivo no válido: " + valor + ". Valores admitidos: factura, comprobante, unificado"
            );
        };
    }
}
