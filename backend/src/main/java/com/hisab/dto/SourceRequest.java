package com.hisab.dto;

import com.hisab.domain.SourceKind;

/**
 * Request body for creating or updating a {@code Source}.
 */
public class SourceRequest {

    private String name;
    private SourceKind kind;
    private String description;

    public SourceRequest() {
    }

    public SourceRequest(String name, SourceKind kind, String description) {
        this.name = name;
        this.kind = kind;
        this.description = description;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public SourceKind getKind() {
        return kind;
    }

    public void setKind(SourceKind kind) {
        this.kind = kind;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
