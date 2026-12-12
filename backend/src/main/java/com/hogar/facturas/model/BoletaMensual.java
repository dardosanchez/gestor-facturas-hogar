package com.hogar.facturas.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
        name = "boletas_mensuales",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_servicio_anio_mes",
                columnNames = {"servicio_id", "anio", "mes"}
        )
)
public class BoletaMensual {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "servicio_id", nullable = false, foreignKey = @ForeignKey(name = "fk_boleta_servicio"))
    private Servicio servicio;

    @Column(nullable = false)
    private Integer anio;

    @Column(nullable = false)
    private Integer mes;

    @Column(precision = 12, scale = 2)
    private BigDecimal monto;

    @Column(name = "monto_item_1", precision = 12, scale = 2)
    private BigDecimal montoItem1;

    @Column(name = "monto_item_2", precision = 12, scale = 2)
    private BigDecimal montoItem2;

    @Column(name = "fecha_vencimiento")
    private LocalDate fechaVencimiento;

    @Column(name = "consumo_detalle", length = 100)
    private String consumoDetalle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private EstadoBoleta estado = EstadoBoleta.PENDIENTE;

    @Column(name = "metodo_pago", length = 50)
    private String metodoPago;

    @Column(name = "fecha_pago")
    private LocalDate fechaPago;

    @Column(name = "archivo_factura", length = 255)
    private String archivoFactura;

    @Column(name = "archivo_comprobante", length = 255)
    private String archivoComprobante;

    @Column(name = "archivo_unificado", length = 255)
    private String archivoUnificado;

    @Column(name = "archivo_factura_2", length = 255)
    private String archivoFactura2;

    @Column(name = "archivo_comprobante_2", length = 255)
    private String archivoComprobante2;

    @Column(name = "archivo_unificado_2", length = 255)
    private String archivoUnificado2;

    @Column(length = 255)
    private String observaciones;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Servicio getServicio() { return servicio; }
    public void setServicio(Servicio servicio) { this.servicio = servicio; }

    public Integer getAnio() { return anio; }
    public void setAnio(Integer anio) { this.anio = anio; }

    public Integer getMes() { return mes; }
    public void setMes(Integer mes) { this.mes = mes; }

    public BigDecimal getMonto() { return monto; }
    public void setMonto(BigDecimal monto) { this.monto = monto; }

    public BigDecimal getMontoItem1() { return montoItem1; }
    public void setMontoItem1(BigDecimal montoItem1) { this.montoItem1 = montoItem1; }

    public BigDecimal getMontoItem2() { return montoItem2; }
    public void setMontoItem2(BigDecimal montoItem2) { this.montoItem2 = montoItem2; }

    public LocalDate getFechaVencimiento() { return fechaVencimiento; }
    public void setFechaVencimiento(LocalDate fechaVencimiento) { this.fechaVencimiento = fechaVencimiento; }

    public String getConsumoDetalle() { return consumoDetalle; }
    public void setConsumoDetalle(String consumoDetalle) { this.consumoDetalle = consumoDetalle; }

    public EstadoBoleta getEstado() { return estado; }
    public void setEstado(EstadoBoleta estado) { this.estado = estado; }

    public String getMetodoPago() { return metodoPago; }
    public void setMetodoPago(String metodoPago) { this.metodoPago = metodoPago; }

    public LocalDate getFechaPago() { return fechaPago; }
    public void setFechaPago(LocalDate fechaPago) { this.fechaPago = fechaPago; }

    public String getArchivoFactura() { return archivoFactura; }
    public void setArchivoFactura(String archivoFactura) { this.archivoFactura = archivoFactura; }

    public String getArchivoComprobante() { return archivoComprobante; }
    public void setArchivoComprobante(String archivoComprobante) { this.archivoComprobante = archivoComprobante; }

    public String getArchivoUnificado() { return archivoUnificado; }
    public void setArchivoUnificado(String archivoUnificado) { this.archivoUnificado = archivoUnificado; }

    public String getArchivoFactura2() { return archivoFactura2; }
    public void setArchivoFactura2(String archivoFactura2) { this.archivoFactura2 = archivoFactura2; }

    public String getArchivoComprobante2() { return archivoComprobante2; }
    public void setArchivoComprobante2(String archivoComprobante2) { this.archivoComprobante2 = archivoComprobante2; }

    public String getArchivoUnificado2() { return archivoUnificado2; }
    public void setArchivoUnificado2(String archivoUnificado2) { this.archivoUnificado2 = archivoUnificado2; }

    public String getObservaciones() { return observaciones; }
    public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
}
