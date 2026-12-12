package com.hogar.facturas.controller;

import com.hogar.facturas.dto.ServicioEstadoRequest;
import com.hogar.facturas.dto.ServicioRequest;
import com.hogar.facturas.dto.ServicioResponse;
import com.hogar.facturas.service.ServicioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/servicios")
public class ServicioController {

    private final ServicioService servicioService;

    public ServicioController(ServicioService servicioService) {
        this.servicioService = servicioService;
    }

    @GetMapping
    public List<ServicioResponse> listar() {
        return servicioService.listarTodos();
    }

    @PostMapping
    public ResponseEntity<ServicioResponse> crear(@Valid @RequestBody ServicioRequest request) {
        ServicioResponse creado = servicioService.crear(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PutMapping("/{id}")
    public ServicioResponse actualizar(@PathVariable Long id, @Valid @RequestBody ServicioRequest request) {
        return servicioService.actualizar(id, request);
    }

    @PatchMapping("/{id}/estado")
    public ServicioResponse cambiarEstado(
            @PathVariable Long id,
            @Valid @RequestBody ServicioEstadoRequest request
    ) {
        return servicioService.cambiarEstado(id, request.activo());
    }
}
