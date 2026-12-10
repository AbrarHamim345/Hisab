package com.hisab.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Verifies default application startup begins completely empty with zero dummy sources or entries.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "hisab.storage.file=none"
})
class EmptyStartupIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void applicationStartsCleanAndEmptyByDefault() throws Exception {
        mockMvc.perform(get("/api/sources"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/reports/summary")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openingCarryForward", is(0.0)))
                .andExpect(jsonPath("$.totalIncome", is(0.0)))
                .andExpect(jsonPath("$.totalExpense", is(0.0)))
                .andExpect(jsonPath("$.closingBalance", is(0.0)));
    }
}
