package com.hogar.facturas.repository;

import com.hogar.facturas.model.BoletaMensual;
import com.hogar.facturas.model.EstadoBoleta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BoletaMensualRepository extends JpaRepository<BoletaMensual, Long> {

    List<BoletaMensual> findByAnioAndMes(Integer anio, Integer mes);

    boolean existsByAnioAndMes(Integer anio, Integer mes);

    boolean existsByServicioIdAndAnioAndMes(Long servicioId, Integer anio, Integer mes);

    Optional<BoletaMensual> findByServicioIdAndAnioAndMes(Long servicioId, Integer anio, Integer mes);

    @Query("""
            SELECT b FROM BoletaMensual b
            WHERE b.servicio.id = :servicioId
              AND b.estado <> :estadoExcluido
              AND b.monto IS NOT NULL
              AND b.monto > 0
              AND (b.anio < :anio OR (b.anio = :anio AND b.mes < :mes))
            ORDER BY b.anio DESC, b.mes DESC
            """)
    List<BoletaMensual> findBoletasAnterioresConMonto(
            @Param("servicioId") Long servicioId,
            @Param("anio") Integer anio,
            @Param("mes") Integer mes,
            @Param("estadoExcluido") EstadoBoleta estadoExcluido
    );

    @Query("""
            SELECT b FROM BoletaMensual b
            WHERE (b.anio * 12 + b.mes) BETWEEN :inicioIndex AND :finIndex
            ORDER BY b.anio ASC, b.mes ASC, b.servicio.nombre ASC
            """)
    List<BoletaMensual> findEnRangoMeses(
            @Param("inicioIndex") int inicioIndex,
            @Param("finIndex") int finIndex
    );
}
