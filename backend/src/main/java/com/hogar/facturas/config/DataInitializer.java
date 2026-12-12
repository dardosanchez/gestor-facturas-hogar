package com.hogar.facturas.config;

import com.hogar.facturas.model.FrecuenciaServicio;
import com.hogar.facturas.model.ReglaBimestral;
import com.hogar.facturas.model.Servicio;
import com.hogar.facturas.repository.ServicioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final ServicioRepository servicioRepository;
    private final boolean seedEnabled;

    public DataInitializer(
            ServicioRepository servicioRepository,
            @Value("${app.seed.enabled:true}") boolean seedEnabled
    ) {
        this.servicioRepository = servicioRepository;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled || servicioRepository.count() > 0) {
            return;
        }

        LocalDate hoy = LocalDate.now();
        List<Servicio> iniciales = List.of(
                crearServicio("Luz (EPE)", "Servicios", FrecuenciaServicio.BIMESTRAL, ReglaBimestral.PARES, null, hoy),
                crearServicio("Gas Natural", "Servicios", FrecuenciaServicio.MENSUAL, null, null, hoy),
                crearServicio("Agua", "Servicios", FrecuenciaServicio.BIMESTRAL, ReglaBimestral.IMPARES, null, hoy),
                crearServicio("Internet Hogar", "Servicios", FrecuenciaServicio.MENSUAL, null, null, hoy),
                crearServicio("Seguro Auto", "Seguros", FrecuenciaServicio.MENSUAL, null, null, hoy)
        );

        servicioRepository.saveAll(iniciales);
        log.info("Se crearon {} servicios iniciales de ejemplo.", iniciales.size());
    }

    private Servicio crearServicio(
            String nombre,
            String categoria,
            FrecuenciaServicio frecuencia,
            ReglaBimestral reglaBimestral,
            Integer mesAnual,
            LocalDate fechaAlta
    ) {
        Servicio s = new Servicio();
        s.setNombre(nombre);
        s.setCategoria(categoria);
        s.setFrecuencia(frecuencia);
        s.setReglaBimestral(reglaBimestral);
        s.setMesAnual(mesAnual);
        s.setActivo(true);
        s.setFechaAlta(fechaAlta);
        return s;
    }
}
