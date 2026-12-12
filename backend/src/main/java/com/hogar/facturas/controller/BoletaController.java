package com.hogar.facturas.controller;

import com.hogar.facturas.dto.BoletaResponse;
import com.hogar.facturas.dto.BoletaUpdateRequest;
import com.hogar.facturas.dto.UploadFacturaResponse;
import com.hogar.facturas.service.BoletaService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/boletas")
public class BoletaController {

    private final BoletaService boletaService;

    public BoletaController(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @GetMapping
    public List<BoletaResponse> listarPorPeriodo(
            @RequestParam(required = false) Integer anio,
            @RequestParam(required = false) Integer mes
    ) {
        YearMonth actual = YearMonth.now();
        int targetAnio = anio != null ? anio : actual.getYear();
        int targetMes = mes != null ? mes : actual.getMonthValue();
        return boletaService.listarPorPeriodo(targetAnio, targetMes);
    }

    @GetMapping("/{id}/archivo/{tipo}")
    public ResponseEntity<Resource> verArchivo(@PathVariable Long id, @PathVariable String tipo) {
        BoletaService.ArchivoDescarga descarga = boletaService.obtenerArchivo(id, tipo);
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(descarga.filename())
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(descarga.resource());
    }

    @PostMapping(value = "/{id}/factura", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UploadFacturaResponse subirFactura(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "slot", defaultValue = "1") int slot
    ) {
        return boletaService.subirFactura(id, file, slot);
    }

    @PostMapping(value = "/{id}/comprobante", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public BoletaResponse subirComprobante(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "slot", defaultValue = "1") int slot
    ) {
        return boletaService.subirComprobante(id, file, slot);
    }

    @PatchMapping("/{id}")
    public BoletaResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody BoletaUpdateRequest request
    ) {
        return boletaService.actualizarManualmente(id, request);
    }

    @DeleteMapping("/{id}/archivo/{tipo}")
    public BoletaResponse eliminarArchivo(@PathVariable Long id, @PathVariable String tipo) {
        return boletaService.eliminarArchivo(id, tipo);
    }
}
