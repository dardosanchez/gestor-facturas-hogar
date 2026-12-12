package com.hogar.facturas.controller;

import com.hogar.facturas.dto.EstadisticasResponse;
import com.hogar.facturas.service.EstadisticasService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;

@RestController
@RequestMapping("/api/estadisticas")
public class EstadisticasController {

    private final EstadisticasService estadisticasService;

    public EstadisticasController(EstadisticasService estadisticasService) {
        this.estadisticasService = estadisticasService;
    }

    @GetMapping
    public EstadisticasResponse obtenerEstadisticas(
            @RequestParam(required = false) Integer anio,
            @RequestParam(required = false) Integer mes
    ) {
        YearMonth actual = YearMonth.now();
        int targetAnio = anio != null ? anio : actual.getYear();
        int targetMes = mes != null ? mes : actual.getMonthValue();
        return estadisticasService.obtenerEstadisticas(targetAnio, targetMes);
    }
}
