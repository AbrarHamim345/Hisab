package com.hisab.controller;

import com.hisab.dto.SourceDto;
import com.hisab.dto.SourceRequest;
import com.hisab.service.LedgerService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for managing income and expense {@link com.hisab.domain.Source} categories.
 */
@RestController
@RequestMapping("/api/sources")
public class SourceController {

    private final LedgerService ledgerService;

    public SourceController(LedgerService ledgerService) {
        this.ledgerService = ledgerService;
    }

    @GetMapping
    public List<SourceDto> listSources() {
        return ledgerService.listSources();
    }

    @PostMapping
    public ResponseEntity<SourceDto> createSource(@RequestBody SourceRequest request) {
        SourceDto created = ledgerService.createSource(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public SourceDto updateSource(@PathVariable String id, @RequestBody SourceRequest request) {
        return ledgerService.updateSource(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSource(@PathVariable String id) {
        ledgerService.deleteSource(id);
        return ResponseEntity.noContent().build();
    }
}
