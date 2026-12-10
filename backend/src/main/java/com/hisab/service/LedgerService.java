package com.hisab.service;

import com.hisab.config.DataSeeder;
import com.hisab.domain.ExpenseEntry;
import com.hisab.domain.IncomeEntry;
import com.hisab.domain.Source;
import com.hisab.domain.SubCategory;
import com.hisab.domain.Transaction;
import com.hisab.domain.TransactionType;
import com.hisab.dto.SourceDto;
import com.hisab.dto.SourceRequest;
import com.hisab.dto.SubCategoryDto;
import com.hisab.dto.SubCategoryRequest;
import com.hisab.dto.TransactionDto;
import com.hisab.dto.TransactionRequest;
import com.hisab.repository.LedgerRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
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
 * Application service managing {@link Source}, {@link SubCategory}, and {@link Transaction} operations.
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
        source.ensureDefaultSubCategory();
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
        deleteSource(id, false);
    }

    public void deleteSource(String id, boolean cascade) {
        ledgerRepository.deleteSource(id, cascade);
    }

    public List<SubCategoryDto> listSubCategories(String sourceId) {
        Source source = ledgerRepository.findSourceById(sourceId)
                .orElseThrow(() -> new NoSuchElementException("Source not found: " + sourceId));
        return toSubCategoryDtos(source);
    }

    public SubCategoryDto createSubCategory(String sourceId, SubCategoryRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("SubCategory request body is required");
        }
        SubCategory sub = new SubCategory(request.getName(), sourceId, request.getDescription());
        SubCategory saved = ledgerRepository.saveSubCategory(sourceId, sub);
        Source parent = ledgerRepository.findSourceById(sourceId)
                .orElseThrow(() -> new NoSuchElementException("Source not found: " + sourceId));
        return toSubCategoryDto(saved, parent.getTransactions());
    }

    public SubCategoryDto updateSubCategory(String sourceId, String subCategoryId, SubCategoryRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("SubCategory request body is required");
        }
        if (subCategoryId == null || subCategoryId.isBlank()) {
            throw new IllegalArgumentException("SubCategory ID is required");
        }
        SubCategory sub = new SubCategory(subCategoryId, request.getName(), sourceId, request.getDescription());
        SubCategory saved = ledgerRepository.saveSubCategory(sourceId, sub);
        Source parent = ledgerRepository.findSourceById(sourceId)
                .orElseThrow(() -> new NoSuchElementException("Source not found: " + sourceId));
        return toSubCategoryDto(saved, parent.getTransactions());
    }

    public void deleteSubCategory(String sourceId, String subCategoryId) {
        ledgerRepository.deleteSubCategory(sourceId, subCategoryId);
    }

    public List<TransactionDto> listTransactions(
            String sourceId,
            TransactionType type,
            LocalDate from,
            LocalDate to,
            String search) {
        return listTransactions(sourceId, null, type, from, to, search);
    }

    public List<TransactionDto> listTransactions(
            String sourceId,
            String subCategoryId,
            TransactionType type,
            LocalDate from,
            LocalDate to,
            String search) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("'from' date cannot be after 'to' date");
        }

        List<Source> sources = ledgerRepository.findAllSources();
        Map<String, String> sourceNamesById = new HashMap<>();
        Map<String, String> subNamesById = new HashMap<>();
        for (Source source : sources) {
            sourceNamesById.put(source.getId(), source.getName());
            for (SubCategory sub : source.getSubCategories()) {
                subNamesById.put(sub.getId(), sub.getName());
            }
        }

        String sourceFilter = (sourceId == null || sourceId.isBlank()) ? null : sourceId.trim();
        String subFilter = (subCategoryId == null || subCategoryId.isBlank()) ? null : subCategoryId.trim();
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
            if (subFilter != null && !subFilter.equals(tx.getSubCategoryId())) {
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
            String subName = subNamesById.getOrDefault(tx.getSubCategoryId(), tx.getSubCategoryName());
            if (searchLower != null && !matchesSearch(tx, sourceName, subName, searchLower)) {
                continue;
            }

            result.add(toTransactionDto(tx, sourceName, subName));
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
        return toTransactionDto(saved, sourceName, saved.getSubCategoryName());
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
        return toTransactionDto(saved, sourceName, saved.getSubCategoryName());
    }

    public void deleteTransaction(String id) {
        ledgerRepository.deleteTransaction(id);
    }

    public void resetDemoData() {
        dataSeeder.seedRepository();
    }

    public void clearAllData() {
        ledgerRepository.replaceAll(List.of(), List.of());
    }

    private Transaction instantiateTransaction(String id, TransactionRequest request) {
        Source owner = ledgerRepository.findSourceById(request.getSourceId())
                .orElseThrow(() -> new NoSuchElementException("Source not found: " + request.getSourceId()));

        TransactionType effectiveType = (request.getType() != null)
                ? request.getType()
                : TransactionType.valueOf(owner.getKind().name());

        final String requestedSubId = request.getSubCategoryId();
        String resolvedSubId = requestedSubId;
        String resolvedSubName = null;
        if (requestedSubId != null && !requestedSubId.isBlank()) {
            SubCategory sub = owner.findSubCategoryById(requestedSubId)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "SubCategory '" + requestedSubId + "' does not belong to Source '" + owner.getName() + "'"));
            resolvedSubId = sub.getId();
            resolvedSubName = sub.getName();
        } else {
            SubCategory fallback = owner.findSubCategoryById(SubCategory.defaultIdForSource(owner.getId()))
                    .orElse(owner.getSubCategories().isEmpty() ? null : owner.getSubCategories().get(0));
            if (fallback != null) {
                resolvedSubId = fallback.getId();
                resolvedSubName = fallback.getName();
            }
        }

        return effectiveType == TransactionType.INCOME
                ? new IncomeEntry(id, request.getAmount(), request.getDate(), request.getNote(),
                        request.getSourceId(), resolvedSubId, resolvedSubName)
                : new ExpenseEntry(id, request.getAmount(), request.getDate(), request.getNote(),
                        request.getSourceId(), resolvedSubId, resolvedSubName);
    }

    private String resolveSourceName(String sourceId) {
        return ledgerRepository.findSourceById(sourceId)
                .map(Source::getName)
                .orElse("Unknown Source");
    }

    private static boolean matchesSearch(
            Transaction tx,
            String sourceName,
            String subCategoryName,
            String searchLower) {
        return tx.getNote().toLowerCase(Locale.ENGLISH).contains(searchLower)
                || sourceName.toLowerCase(Locale.ENGLISH).contains(searchLower)
                || subCategoryName.toLowerCase(Locale.ENGLISH).contains(searchLower)
                || tx.getEntryCategory().toLowerCase(Locale.ENGLISH).contains(searchLower);
    }

    private static SourceDto toSourceDto(Source source) {
        return new SourceDto(
                source.getId(),
                source.getName(),
                source.getKind(),
                source.getDescription(),
                source.getEntryCount(),
                source.getTotalAmount(),
                toSubCategoryDtos(source));
    }

    private static List<SubCategoryDto> toSubCategoryDtos(Source source) {
        List<Transaction> txs = source.getTransactions();
        List<SubCategoryDto> subDtos = new ArrayList<>();
        for (SubCategory sub : source.getSubCategories()) {
            subDtos.add(toSubCategoryDto(sub, txs));
        }
        subDtos.sort(Comparator.comparing(SubCategoryDto::getName, String.CASE_INSENSITIVE_ORDER));
        return subDtos;
    }

    private static SubCategoryDto toSubCategoryDto(SubCategory sub, List<Transaction> sourceTransactions) {
        int count = 0;
        BigDecimal total = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (Transaction tx : sourceTransactions) {
            if (sub.getId().equals(tx.getSubCategoryId())) {
                count++;
                total = total.add(tx.getAmount());
            }
        }
        return new SubCategoryDto(
                sub.getId(),
                sub.getName(),
                sub.getSourceId(),
                sub.getDescription(),
                count,
                total.setScale(2, RoundingMode.HALF_UP));
    }

    private static TransactionDto toTransactionDto(Transaction tx, String sourceName, String subCategoryName) {
        return new TransactionDto(
                tx.getId(),
                tx.getAmount(),
                tx.getDate(),
                tx.getNote(),
                tx.getSourceId(),
                sourceName,
                tx.getSubCategoryId(),
                subCategoryName,
                tx.getType(),
                tx.getEntryCategory(),
                tx.getImpactAmount());
    }
}
