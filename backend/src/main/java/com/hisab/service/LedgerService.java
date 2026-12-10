package com.hisab.service;

import com.hisab.config.DataSeeder;
import com.hisab.domain.ExpenseEntry;
import com.hisab.domain.IncomeEntry;
import com.hisab.domain.Source;
import com.hisab.domain.Transaction;
import com.hisab.domain.TransactionType;
import com.hisab.dto.SourceDto;
import com.hisab.dto.SourceRequest;
import com.hisab.dto.TransactionDto;
import com.hisab.dto.TransactionRequest;
import com.hisab.repository.LedgerRepository;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import org.springframework.stereotype.Service;

/**
 * Application service managing {@link Source} and {@link Transaction} operations.
 */
@Service
public class LedgerService {

    private final LedgerRepository ledgerRepository;
    private final DataSeeder dataSeeder;

    public LedgerService(LedgerRepository ledgerRepository, DataSeeder dataSeeder) {
        this.ledgerRepository = ledgerRepository;
        this.dataSeeder = dataSeeder;
    }

    public List<SourceDto> listSources() {
        List<Source> sources = ledgerRepository.findAllSources();
        sources.sort(Comparator.comparing((Source s) -> s.getKind().name())
                .thenComparing(Source::getName, String.CASE_INSENSITIVE_ORDER));

        List<SourceDto> result = new ArrayList<>(sources.size());
        for (Source source : sources) {
            result.add(toSourceDto(source));
        }
        return result;
    }

    public SourceDto createSource(SourceRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Source request body is required");
        }
        Source source = new Source(request.getName(), request.getKind(), request.getDescription());
        Source saved = ledgerRepository.saveSource(source);
        return toSourceDto(saved);
    }

    public SourceDto updateSource(String id, SourceRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Source request body is required");
        }
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Source ID is required");
        }
        ledgerRepository.findSourceById(id)
                .orElseThrow(() -> new NoSuchElementException("Source not found: " + id));

        Source updated = new Source(id, request.getName(), request.getKind(), request.getDescription());
        Source saved = ledgerRepository.saveSource(updated);
        return toSourceDto(saved);
    }

    public void deleteSource(String id) {
        ledgerRepository.deleteSource(id);
    }

    public List<TransactionDto> listTransactions(
            String sourceId,
            TransactionType type,
            LocalDate from,
            LocalDate to,
            String search) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("'from' date cannot be after 'to' date");
        }

        List<Source> sources = ledgerRepository.findAllSources();
        Map<String, String> sourceNamesById = new HashMap<>();
        for (Source source : sources) {
            sourceNamesById.put(source.getId(), source.getName());
        }

        String sourceFilter = (sourceId == null || sourceId.isBlank()) ? null : sourceId.trim();
        String searchLower = (search == null || search.isBlank())
                ? null
                : search.trim().toLowerCase(Locale.ENGLISH);

        List<Transaction> allTransactions = ledgerRepository.findAllTransactions();
        allTransactions.sort(Comparator.comparing(Transaction::getDate).reversed()
                .thenComparing(Transaction::getId));

        List<TransactionDto> result = new ArrayList<>();
        for (Transaction tx : allTransactions) {
            if (sourceFilter != null && !sourceFilter.equals(tx.getSourceId())) {
                continue;
            }
            if (type != null && type != tx.getType()) {
                continue;
            }
            if (from != null && tx.getDate().isBefore(from)) {
                continue;
            }
            if (to != null && tx.getDate().isAfter(to)) {
                continue;
            }

            String sourceName = sourceNamesById.getOrDefault(tx.getSourceId(), "Unknown Source");
            if (searchLower != null && !matchesSearch(tx, sourceName, searchLower)) {
                continue;
            }

            result.add(toTransactionDto(tx, sourceName));
        }
        return result;
    }

    public TransactionDto createTransaction(TransactionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Transaction request body is required");
        }
        Transaction entry = instantiateTransaction(null, request);
        Transaction saved = ledgerRepository.saveTransaction(entry);
        String sourceName = resolveSourceName(saved.getSourceId());
        return toTransactionDto(saved, sourceName);
    }

    public TransactionDto updateTransaction(String id, TransactionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Transaction request body is required");
        }
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Transaction ID is required");
        }
        ledgerRepository.findTransactionById(id)
                .orElseThrow(() -> new NoSuchElementException("Transaction not found: " + id));

        Transaction updated = instantiateTransaction(id, request);
        Transaction saved = ledgerRepository.saveTransaction(updated);
        String sourceName = resolveSourceName(saved.getSourceId());
        return toTransactionDto(saved, sourceName);
    }

    public void deleteTransaction(String id) {
        ledgerRepository.deleteTransaction(id);
    }

    public void resetDemoData() {
        dataSeeder.seedRepository();
    }

    private Transaction instantiateTransaction(String id, TransactionRequest request) {
        if (request.getType() == null) {
            throw new IllegalArgumentException("Transaction type is required");
        }
        return request.getType() == TransactionType.INCOME
                ? new IncomeEntry(id, request.getAmount(), request.getDate(), request.getNote(), request.getSourceId())
                : new ExpenseEntry(id, request.getAmount(), request.getDate(), request.getNote(), request.getSourceId());
    }

    private String resolveSourceName(String sourceId) {
        return ledgerRepository.findSourceById(sourceId)
                .map(Source::getName)
                .orElse("Unknown Source");
    }

    private static boolean matchesSearch(Transaction tx, String sourceName, String searchLower) {
        return tx.getNote().toLowerCase(Locale.ENGLISH).contains(searchLower)
                || sourceName.toLowerCase(Locale.ENGLISH).contains(searchLower)
                || tx.getEntryCategory().toLowerCase(Locale.ENGLISH).contains(searchLower);
    }

    private static SourceDto toSourceDto(Source source) {
        return new SourceDto(
                source.getId(),
                source.getName(),
                source.getKind(),
                source.getDescription(),
                source.getEntryCount(),
                source.getTotalAmount());
    }

    private static TransactionDto toTransactionDto(Transaction tx, String sourceName) {
        return new TransactionDto(
                tx.getId(),
                tx.getAmount(),
                tx.getDate(),
                tx.getNote(),
                tx.getSourceId(),
                sourceName,
                tx.getType(),
                tx.getEntryCategory(),
                tx.getImpactAmount());
    }
}
