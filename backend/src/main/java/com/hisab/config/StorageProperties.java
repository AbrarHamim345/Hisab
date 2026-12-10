package com.hisab.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Configuration properties controlling JSON ledger persistence and demo seeding.
 */
@Component
@ConfigurationProperties(prefix = "hisab.storage")
public class StorageProperties {

    private String file = "data/hisab-ledger.json";
    private boolean seedOnEmpty = false;

    public String getFile() {
        return file;
    }

    public void setFile(String file) {
        this.file = file;
    }

    public boolean isSeedOnEmpty() {
        return seedOnEmpty;
    }

    public void setSeedOnEmpty(boolean seedOnEmpty) {
        this.seedOnEmpty = seedOnEmpty;
    }
}
