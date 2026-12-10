package com.hisab.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hisab.service.LedgerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "hisab.storage.file=none",
        "hisab.storage.seed-on-empty=true"
})
class HisabApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private LedgerService ledgerService;

    @BeforeEach
    void resetSeedData() {
        ledgerService.resetDemoData();
    }

    @Test
    void healthEndpointReturnsUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")))
                .andExpect(jsonPath("$.service", is("hisab-backend")));
    }

    @Test
    void sourcesCrudAndValidationErrorsWork() throws Exception {
        mockMvc.perform(get("/api/sources"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        String createPayload = """
                {
                  "name": "Investments",
                  "kind": "INCOME",
                  "description": "Dividends and savings profit"
                }
                """;
        MvcResult createdResult = mockMvc.perform(post("/api/sources")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name", is("Investments")))
                .andExpect(jsonPath("$.kind", is("INCOME")))
                .andReturn();

        JsonNode createdJson = objectMapper.readTree(createdResult.getResponse().getContentAsString());
        String newSourceId = createdJson.get("id").asText();

        String updatePayload = """
                {
                  "name": "Investments & Profit",
                  "kind": "INCOME",
                  "description": "Updated description"
                }
                """;
        mockMvc.perform(put("/api/sources/" + newSourceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Investments & Profit")));

        mockMvc.perform(delete("/api/sources/" + newSourceId))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/sources/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)));

        mockMvc.perform(post("/api/sources")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"kind\":\"INCOME\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));
    }

    @Test
    void transactionsCrudFilteringAndValidationWork() throws Exception {
        mockMvc.perform(get("/api/transactions")
                        .param("sourceId", "src-inc-salary")
                        .param("type", "INCOME")
                        .param("from", "2026-12-01")
                        .param("to", "2026-12-31")
                        .param("search", "December"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id", is("tx-202612-01")));

        String createTx = """
                {
                  "amount": 2500.50,
                  "date": "2026-12-28",
                  "note": "=SUM(A1) Reimbursement",
                  "sourceId": "src-inc-freelance",
                  "type": "INCOME"
                }
                """;
        MvcResult txResult = mockMvc.perform(post("/api/transactions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createTx))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.impactAmount", is(2500.5)))
                .andReturn();

        String txId = objectMapper.readTree(txResult.getResponse().getContentAsString())
                .get("id").asText();

        String updateTx = """
                {
                  "amount": 3000.00,
                  "date": "2026-12-28",
                  "note": "Updated note",
                  "sourceId": "src-inc-freelance",
                  "type": "INCOME"
                }
                """;
        mockMvc.perform(put("/api/transactions/" + txId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateTx))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount", is(3000.0)));

        mockMvc.perform(delete("/api/transactions/" + txId))
                .andExpect(status().isNoContent());

        mockMvc.perform(put("/api/transactions/missing-id")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateTx))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)));

        mockMvc.perform(post("/api/transactions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amount": -50,
                                  "date": "2026-12-28",
                                  "note": "Invalid",
                                  "sourceId": "src-inc-freelance",
                                  "type": "INCOME"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));

        mockMvc.perform(get("/api/transactions")
                        .param("from", "2026-12-31")
                        .param("to", "2026-12-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void reportsAndCsvExportEndpointsWorkEndToEnd() throws Exception {
        mockMvc.perform(get("/api/reports/summary")
                        .param("period", "HALF_YEARLY")
                        .param("anchor", "2026-12")
                        .param("includeRollover", "true")
                        .param("halfYearMode", "CALENDAR_HALF"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.closingBalance", is(46000.0)))
                .andExpect(jsonPath("$.status", is("SURPLUS")))
                .andExpect(jsonPath("$.periodBuckets", hasSize(6)));

        mockMvc.perform(get("/api/reports/sources")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.incomeSources", hasSize(2)))
                .andExpect(jsonPath("$.expenseSources", hasSize(3)));

        mockMvc.perform(get("/api/reports/entries")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount", is(5)))
                .andExpect(jsonPath("$.netAmount", is(22000.0)));

        mockMvc.perform(get("/api/reports/entries/csv")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("text/csv")))
                .andExpect(header().string("Content-Disposition",
                        containsString("hisab-entries-monthly-2026-12.csv")))
                .andExpect(content().string(containsString("Date,Type,Category,Source,Sub Category,Note,Amount (BDT),Impact (BDT),Transaction ID")))
                .andExpect(content().string(containsString("tx-202612-01")));

        mockMvc.perform(get("/api/reports/summary")
                        .param("anchor", "invalid-month"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));
    }

    @Test
    void subCategoriesCrudAndReportFilteringWorkEndToEnd() throws Exception {
        MvcResult createSub = mockMvc.perform(post("/api/sources/src-exp-groceries/subcategories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Coffee & Bakery",
                                  "description": "Cafe and pastries"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name", is("Coffee & Bakery")))
                .andReturn();

        String subId = objectMapper.readTree(createSub.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(put("/api/sources/src-exp-groceries/subcategories/" + subId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Bakery & Tea",
                                  "description": "Updated"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Bakery & Tea")));

        MvcResult createEntry = mockMvc.perform(post("/api/transactions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("""
                                {
                                  "amount": 450.00,
                                  "date": "2026-12-21",
                                  "note": "Evening tea",
                                  "sourceId": "src-exp-groceries",
                                  "subCategoryId": "%s",
                                  "type": "EXPENSE"
                                }
                                """, subId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subCategoryId", is(subId)))
                .andExpect(jsonPath("$.subCategoryName", is("Bakery & Tea")))
                .andReturn();

        String txId = objectMapper.readTree(createEntry.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/reports/entries")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12")
                        .param("sourceId", "src-exp-groceries")
                        .param("subCategoryId", subId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount", is(1)))
                .andExpect(jsonPath("$.entries[0].id", is(txId)));

        mockMvc.perform(get("/api/reports/sources")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expenseSources[0].subCategories").isArray());

        // Deleting a sub-category with entries cleanly reassigns entries to General
        mockMvc.perform(delete("/api/sources/src-exp-groceries/subcategories/" + subId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/transactions").param("sourceId", "src-exp-groceries").param("search", "Evening tea"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].subCategoryName", is("General")));
    }

    @Test
    void editAndDeleteEntryRecalculatesRolloverAndClearEmptiesLedger() throws Exception {
        // Before edit: Dec 2026 opening carry-forward is 24,000 and closing is 46,000
        mockMvc.perform(get("/api/reports/summary")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12")
                        .param("includeRollover", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openingCarryForward", is(24000.0)))
                .andExpect(jsonPath("$.closingBalance", is(46000.0)));

        // Update tx-202611-02 (Nov freelance income 20,000 -> 25,000) and switch sub-category
        mockMvc.perform(put("/api/transactions/tx-202611-02")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amount": 25000.00,
                                  "date": "2026-11-17",
                                  "note": "Updated sprint payout",
                                  "sourceId": "src-inc-freelance",
                                  "subCategoryId": "sub-fre-tuition",
                                  "type": "INCOME"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount", is(25000.0)))
                .andExpect(jsonPath("$.subCategoryName", is("Home Tuition")));

        // Dec 2026 opening & closing balances immediately increase by +5,000
        mockMvc.perform(get("/api/reports/summary")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12")
                        .param("includeRollover", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openingCarryForward", is(29000.0)))
                .andExpect(jsonPath("$.closingBalance", is(51000.0)));

        // Delete tx-202612-02 (Dec freelance 15,000) -> Dec closing becomes 36,000
        mockMvc.perform(delete("/api/transactions/tx-202612-02"))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/reports/summary")
                        .param("period", "MONTHLY")
                        .param("anchor", "2026-12")
                        .param("includeRollover", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.closingBalance", is(36000.0)));

        // Clear all data endpoint empties everything
        mockMvc.perform(post("/api/demo/clear").param("anchor", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.closingBalance", is(0.0)));

        mockMvc.perform(get("/api/sources"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/api/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }
}
