package com.hisab.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;
import java.util.UUID;

/**
 * Represents a sub-category aggregated under a parent {@link Source} category
 * (for example, "Groceries" or "Snacks &amp; Tea" under "Groceries &amp; Dining").
 * <p>
 * Implements {@link Reportable} so sub-categories can participate polymorphically in
 * reporting alongside {@link Source} and {@link Transaction}.
 */
public class SubCategory implements Reportable {

    public static final String DEFAULT_NAME = "General";

    private String id;
    private String name;
    private String sourceId;
    private String description;

    /**
     * Constructs a validated {@code SubCategory}.
     *
     * @param id          unique identifier; generated when {@code null} or blank
     * @param name        sub-category display name (required)
     * @param sourceId    owning {@link Source} identifier (required)
     * @param description optional descriptive notes
     */
    public SubCategory(String id, String name, String sourceId, String description) {
        this.id = (id == null || id.isBlank()) ? UUID.randomUUID().toString() : id.trim();
        setName(name);
        setSourceId(sourceId);
        setDescription(description);
    }

    /**
     * Constructs a new {@code SubCategory} with a generated UUID.
     *
     * @param name        sub-category display name (required)
     * @param sourceId    owning {@link Source} identifier (required)
     * @param description optional descriptive notes
     */
    public SubCategory(String name, String sourceId, String description) {
        this(null, name, sourceId, description);
    }

    /**
     * Builds the deterministic fallback sub-category ID used when migrating legacy
     * sources or entries that do not yet carry an explicit sub-category.
     *
     * @param sourceId parent source ID
     * @return deterministic fallback sub-category ID
     */
    public static String defaultIdForSource(String sourceId) {
        if (sourceId == null || sourceId.isBlank()) {
            throw new IllegalArgumentException("Source ID is required");
        }
        return "sub-default-" + sourceId.trim();
    }

    @Override
    public BigDecimal getReportTotal() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    @Override
    public String getReportLabel() {
        return name;
    }

    @Override
    public String getReportSummary() {
        return description.isEmpty() ? name : name + " — " + description;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("SubCategory ID must not be blank");
        }
        this.id = id.trim();
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("SubCategory name is required");
        }
        this.name = name.trim();
    }

    public String getSourceId() {
        return sourceId;
    }

    public void setSourceId(String sourceId) {
        if (sourceId == null || sourceId.isBlank()) {
            throw new IllegalArgumentException("Parent source ID is required");
        }
        this.sourceId = sourceId.trim();
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = (description == null) ? "" : description.trim();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof SubCategory other)) {
            return false;
        }
        return Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
