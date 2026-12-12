package com.hogar.facturas.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "servicios")
public class Servicio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, length = 50)
    private String categoria;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private FrecuenciaServicio frecuencia;

    @Enumerated(EnumType.STRING)
    @Column(name = "regla_bimestral", length = 20)
    private ReglaBimestral reglaBimestral;

    @Column(name = "mes_anual")
    private Integer mesAnual;

    @Column(name = "meses_aplicables", length = 40)
    private String mesesAplicables;

    @Column(name = "url_portal", length = 255)
    private String urlPortal;

    @Column(name = "codigo_pago", length = 100)
    private String codigoPago;

    @Column(name = "codigo_pago_2", length = 100)
    private String codigoPago2;

    @Column(name = "sin_comprobantes", nullable = false)
    private Boolean sinComprobantes = false;

    @Column(name = "tipo_pago_habitual", length = 50)
    private String tipoPagoHabitual;

    @Column(name = "cantidad_boletas", nullable = false)
    private Integer cantidadBoletas = 1;

    @Column(name = "etiqueta_boleta_1", length = 60)
    private String etiquetaBoleta1;

    @Column(name = "etiqueta_boleta_2", length = 60)
    private String etiquetaBoleta2;

    @Column(nullable = false)
    private Boolean activo = true;

    @Column(name = "fecha_alta", nullable = false)
    private LocalDate fechaAlta;

    @Column(name = "fecha_baja")
    private LocalDate fechaBaja;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }

    public FrecuenciaServicio getFrecuencia() { return frecuencia; }
    public void setFrecuencia(FrecuenciaServicio frecuencia) { this.frecuencia = frecuencia; }

    public ReglaBimestral getReglaBimestral() { return reglaBimestral; }
    public void setReglaBimestral(ReglaBimestral reglaBimestral) { this.reglaBimestral = reglaBimestral; }

    public Integer getMesAnual() { return mesAnual; }
    public void setMesAnual(Integer mesAnual) { this.mesAnual = mesAnual; }

    public String getMesesAplicables() { return mesesAplicables; }
    public void setMesesAplicables(String mesesAplicables) { this.mesesAplicables = mesesAplicables; }

    public String getUrlPortal() { return urlPortal; }
    public void setUrlPortal(String urlPortal) { this.urlPortal = urlPortal; }

    public String getCodigoPago() { return codigoPago; }
    public void setCodigoPago(String codigoPago) { this.codigoPago = codigoPago; }

    public String getCodigoPago2() { return codigoPago2; }
    public void setCodigoPago2(String codigoPago2) { this.codigoPago2 = codigoPago2; }

    public Boolean getSinComprobantes() { return sinComprobantes; }
    public void setSinComprobantes(Boolean sinComprobantes) { this.sinComprobantes = sinComprobantes; }

    public String getTipoPagoHabitual() { return tipoPagoHabitual; }
    public void setTipoPagoHabitual(String tipoPagoHabitual) { this.tipoPagoHabitual = tipoPagoHabitual; }

    public Integer getCantidadBoletas() { return cantidadBoletas; }
    public void setCantidadBoletas(Integer cantidadBoletas) { this.cantidadBoletas = cantidadBoletas; }

    public String getEtiquetaBoleta1() { return etiquetaBoleta1; }
    public void setEtiquetaBoleta1(String etiquetaBoleta1) { this.etiquetaBoleta1 = etiquetaBoleta1; }

    public String getEtiquetaBoleta2() { return etiquetaBoleta2; }
    public void setEtiquetaBoleta2(String etiquetaBoleta2) { this.etiquetaBoleta2 = etiquetaBoleta2; }

    public Boolean getActivo() { return activo; }
    public void setActivo(Boolean activo) { this.activo = activo; }

    public LocalDate getFechaAlta() { return fechaAlta; }
    public void setFechaAlta(LocalDate fechaAlta) { this.fechaAlta = fechaAlta; }

    public LocalDate getFechaBaja() { return fechaBaja; }
    public void setFechaBaja(LocalDate fechaBaja) { this.fechaBaja = fechaBaja; }
}
