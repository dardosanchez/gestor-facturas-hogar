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
    @Column(nullable = false, length = 20)
    private FrecuenciaServicio frecuencia;

    @Enumerated(EnumType.STRING)
    @Column(name = "regla_bimestral", length = 20)
    private ReglaBimestral reglaBimestral;

    @Column(name = "mes_anual")
    private Integer mesAnual;

    @Column(name = "url_portal", length = 255)
    private String urlPortal;

    @Column(name = "codigo_pago", length = 100)
    private String codigoPago;

    @Column(nullable = false)
    private Boolean activo = true;

    @Column(name = "fecha_alta", nullable = false)
    private LocalDate fechaAlta;

    @Column(name = "fecha_baja")
    private LocalDate fechaBaja;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getCategoria() {
        return categoria;
    }

    public void setCategoria(String categoria) {
        this.categoria = categoria;
    }

    public FrecuenciaServicio getFrecuencia() {
        return frecuencia;
    }

    public void setFrecuencia(FrecuenciaServicio frecuencia) {
        this.frecuencia = frecuencia;
    }

    public ReglaBimestral getReglaBimestral() {
        return reglaBimestral;
    }

    public void setReglaBimestral(ReglaBimestral reglaBimestral) {
        this.reglaBimestral = reglaBimestral;
    }

    public Integer getMesAnual() {
        return mesAnual;
    }

    public void setMesAnual(Integer mesAnual) {
        this.mesAnual = mesAnual;
    }

    public String getUrlPortal() {
        return urlPortal;
    }

    public void setUrlPortal(String urlPortal) {
        this.urlPortal = urlPortal;
    }

    public String getCodigoPago() {
        return codigoPago;
    }

    public void setCodigoPago(String codigoPago) {
        this.codigoPago = codigoPago;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo;
    }

    public LocalDate getFechaAlta() {
        return fechaAlta;
    }

    public void setFechaAlta(LocalDate fechaAlta) {
        this.fechaAlta = fechaAlta;
    }

    public LocalDate getFechaBaja() {
        return fechaBaja;
    }

    public void setFechaBaja(LocalDate fechaBaja) {
        this.fechaBaja = fechaBaja;
    }
}
