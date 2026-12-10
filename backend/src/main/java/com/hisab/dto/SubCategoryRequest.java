package com.hisab.dto;

/**
 * Request body for creating or renaming a {@link com.hisab.domain.SubCategory}.
 */
public class SubCategoryRequest {

    private String name;
    private String description;

    public SubCategoryRequest() {
    }

    public SubCategoryRequest(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
