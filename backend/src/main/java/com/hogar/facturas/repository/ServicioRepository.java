package com.hogar.facturas.repository;

import com.hogar.facturas.model.Servicio;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ServicioRepository extends JpaRepository<Servicio, Long> {

    List<Servicio> findByActivoTrueOrderByNombreAsc();

    List<Servicio> findAllByOrderByActivoDescNombreAsc();

    boolean existsByActivoTrueAndFechaAltaLessThanEqual(LocalDate fechaLimite);
}
