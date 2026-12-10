package com.hisab.controller;

import com.hisab.dto.SourceDto;
import com.hisab.dto.SourceRequest;
import com.hisab.dto.SubCategoryDto;
import com.hisab.dto.SubCategoryRequest;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for managing {@link com.hisab.domain.Source} categories
 * and their nested {@link com.hisab.domain.SubCategory} definitions.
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
    public ResponseEntity<Void> deleteSource(
            @PathVariable String id,
            @RequestParam(defaultValue = "false") boolean cascade) {
        ledgerService.deleteSource(id, cascade);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{sourceId}/subcategories")
    public List<SubCategoryDto> listSubCategories(@PathVariable String sourceId) {
        return ledgerService.listSubCategories(sourceId);
    }

    @PostMapping("/{sourceId}/subcategories")
    public ResponseEntity<SubCategoryDto> createSubCategory(
            @PathVariable String sourceId,
            @RequestBody SubCategoryRequest request) {
        SubCategoryDto created = ledgerService.createSubCategory(sourceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{sourceId}/subcategories/{subCategoryId}")
    public SubCategoryDto updateSubCategory(
            @PathVariable String sourceId,
            @PathVariable String subCategoryId,
            @RequestBody SubCategoryRequest request) {
        return ledgerService.updateSubCategory(sourceId, subCategoryId, request);
    }

    @DeleteMapping("/{sourceId}/subcategories/{subCategoryId}")
    public ResponseEntity<Void> deleteSubCategory(
            @PathVariable String sourceId,
            @PathVariable String subCategoryId) {
        ledgerService.deleteSubCategory(sourceId, subCategoryId);
        return ResponseEntity.noContent().build();
    }
}
